import {describe,it,expect,jest,beforeEach} from '@jest/globals';
import {useSession} from '../src/connect/session-store';
import {connectApi} from '../src/connect/api';
import {loginSchema,feedSchema} from '../src/connect/response-schema';
import type {LoginResponse} from '../src/connect/types';
jest.mock('expo-secure-store',()=>({getItemAsync:jest.fn(async()=>null),setItemAsync:jest.fn(async()=>{}),deleteItemAsync:jest.fn(async()=>{})}));
jest.mock('@react-native-community/netinfo',()=>({fetch:jest.fn(async()=>({isConnected:true}))}));
jest.mock('../src/connect/api',()=>({API_BASE_URL:'http://localhost:5000/api/connect',connectApi:{refresh:jest.fn(),logout:jest.fn(async()=>{}),me:jest.fn()},configureAuthRecovery:jest.fn(),displayError:()=> 'Error',statusOf:()=>undefined}));
const make=(token:string):LoginResponse=>({token,refreshToken:'refresh-'+token,expiresAt:Date.now()+900000,user:{id:'1',email:'demo@example.invalid',username:'Demo'},memberships:[{id:'m',organization:{id:'o',name:'Demo',slug:'demo',description:''},role:'member',cohort:'2028',team:'Dev'}]});
beforeEach(async()=>{await useSession.getState().signOut();jest.clearAllMocks();});
describe('refresh token client lifecycle',()=>{
  it('coalesces concurrent stale requests and does not reuse another account token',async()=>{
    await useSession.getState().signIn(make('old'));jest.mocked(connectApi.refresh).mockResolvedValue(make('new'));
    const state=useSession.getState();expect(await Promise.all([state.refreshAccess('old'),state.refreshAccess('old')])).toEqual(['new','new']);
    expect(connectApi.refresh).toHaveBeenCalledTimes(1);expect(useSession.getState().refreshToken).toBe('refresh-new');
    await useSession.getState().signOut();await useSession.getState().signIn({...make('other'),user:{id:'2',email:'other@example.invalid',username:'Other'}});
    expect(await useSession.getState().refreshAccess('old')).toBeNull();
  });
  it('sign-out during refresh cannot restore the signed-out session',async()=>{
    await useSession.getState().signIn(make('old'));let finish:(r:LoginResponse)=>void=()=>{};
    jest.mocked(connectApi.refresh).mockReturnValue(new Promise(resolve=>{finish=resolve;}));
    const pending=useSession.getState().refreshAccess('old');await useSession.getState().signOut();finish(make('new'));
    expect(await pending).toBeNull();expect(useSession.getState().status).toBe('signed-out');expect(useSession.getState().token).toBeNull();
  });
  it('validates critical response fields before storing data',()=>{
    expect(loginSchema.safeParse(make('valid')).success).toBe(true);
    expect(loginSchema.safeParse({...make('valid'),memberships:'invalid'}).success).toBe(false);
    expect(feedSchema.safeParse({posts:[{caption:'malformed'}],nextPage:null}).success).toBe(false);
    expect(feedSchema.safeParse({posts:[],nextPage:null}).success).toBe(true);
  });
});
