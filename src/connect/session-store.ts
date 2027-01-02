import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import NetInfo from '@react-native-community/netinfo';
import { API_BASE_URL, connectApi, configureAuthRecovery, displayError, statusOf } from './api';
import { Account, LoginResponse, Membership, Session } from './types';

let restoreInFlight=false;
const STORAGE_KEY = 'meem_connect_session_v1';
interface StoredSession { token: string; refreshToken?:string; expiresAt?:number; endpoint: string; verifiedAt?:number; snapshot?:Session }
interface State {
  status: 'hydrating' | 'signed-out' | 'authenticated' | 'error';
  token: string | null; refreshToken: string|null; expiresAt:number|null; user: Account | null; memberships: Membership[]; activeOrgId: string | null;
  error: string | null; epoch: number; localOnly:boolean;
  hydrate: () => Promise<void>;
  signIn: (response: LoginResponse) => Promise<void>;
  signOut: () => Promise<void>;
  refreshAccess: (token:string) => Promise<string|null>;
  updateUser: (user: Account) => void;
  switchOrg: (id: string) => void;
}
const cleared={token:null,refreshToken:null,expiresAt:null,user:null,memberships:[] as Membership[],activeOrgId:null,localOnly:false} as const;
let storageTail:Promise<unknown>=Promise.resolve();
function serialize<T>(fn:()=>Promise<T>){const next=storageTail.catch(()=>{}).then(fn);storageTail=next;return next;}
// Web demo keeps credentials in memory only. No localStorage tokens.
const read = () => serialize(async()=>process.env.EXPO_OS === 'web' ? null : SecureStore.getItemAsync(STORAGE_KEY));
const write = (record: StoredSession) => serialize(async()=>{if(process.env.EXPO_OS !== 'web') await SecureStore.setItemAsync(STORAGE_KEY,JSON.stringify(record));});
const remove = () => serialize(async()=>{if(process.env.EXPO_OS !== 'web') await SecureStore.deleteItemAsync(STORAGE_KEY);});
const recordFor=(response:LoginResponse):StoredSession=>({token:response.token,refreshToken:response.refreshToken,expiresAt:response.expiresAt,endpoint:API_BASE_URL,verifiedAt:Date.now(),snapshot:{user:response.user,memberships:response.memberships.slice(0,1)}});
let refreshing:{token:string;epoch:number;promise:Promise<string|null>}|null=null;
let priorAccess:{token:string;epoch:number}|null=null;
export const useSession = create<State>((set,get)=>({
  status:'hydrating',...cleared,error:null,epoch:0,
  hydrate: async()=>{
    if(restoreInFlight)return;restoreInFlight=true;
    const epoch=get().epoch;
    if(!get().localOnly)set({status:'hydrating',error:null});
    let record:StoredSession|undefined;
    try {
      const stored=await read();
      if(get().epoch!==epoch)return;
      if(!stored){set({status:'signed-out',...cleared});return;}
      try { record=JSON.parse(stored); } catch { await remove();if(get().epoch===epoch)set({status:'signed-out',...cleared});return; }
      if(!record||record.endpoint!==API_BASE_URL || !record.token){await remove();if(get().epoch===epoch)set({status:'signed-out',...cleared});return;}
      if((await NetInfo.fetch()).isConnected===false)throw new Error('Offline');
      let response:LoginResponse;
      if(record.refreshToken&&record.expiresAt&&record.expiresAt<=Date.now()+60000){
        response=await connectApi.refresh(record.refreshToken);
      }else{
        try{response={...(await connectApi.me(record.token)),token:record.token,refreshToken:record.refreshToken,expiresAt:record.expiresAt};}
        catch(error){if(statusOf(error)!==401||!record.refreshToken)throw error;response=await connectApi.refresh(record.refreshToken);}
      }
      if(get().epoch!==epoch)return;
      if(!response.memberships.length){await remove();if(get().epoch===epoch)set({status:'signed-out',...cleared,error:'No active organization membership.'});return;}
      await write(recordFor(response));
      if(get().epoch!==epoch)return;
      set({status:'authenticated',token:response.token,refreshToken:response.refreshToken??null,expiresAt:response.expiresAt??null,user:response.user,memberships:response.memberships,activeOrgId:response.memberships[0].organization.id,localOnly:false});
    } catch(error) {
      if(get().epoch!==epoch)return;
      if(statusOf(error)===401 || statusOf(error)===403){await remove().catch(()=>{});if(get().epoch===epoch)set({status:'signed-out',...cleared,error:'Session expired. Sign in again.'});}
      else if(record?.snapshot?.user&&record.snapshot.memberships?.length&&typeof record.verifiedAt==='number'&&Date.now()-record.verifiedAt>=0&&Date.now()-record.verifiedAt<8*60*60*1000&&!statusOf(error)){
        const {user,memberships}=record.snapshot;set({status:'authenticated',token:record.token,refreshToken:record.refreshToken??null,expiresAt:record.expiresAt??null,user,memberships,activeOrgId:memberships[0].organization.id,localOnly:true,error:null});
      }else set({status:'error',...cleared,error:displayError(error)});
    }finally{restoreInFlight=false;}
  },
  signIn:async response=>{
    if(!response.memberships.length)throw new Error('No active organization membership.');
    const epoch=get().epoch;
    await write(recordFor(response));
    if(get().epoch!==epoch)return;
    priorAccess=null;
    set(s=>({status:'authenticated',token:response.token,refreshToken:response.refreshToken??null,expiresAt:response.expiresAt??null,user:response.user,memberships:response.memberships,activeOrgId:response.memberships[0].organization.id,error:null,localOnly:false,epoch:s.epoch+1}));
  },
  signOut:async()=>{
    const refresh=get().refreshToken;
    priorAccess=null;
    set(s=>({status:'signed-out',...cleared,error:null,epoch:s.epoch+1}));
    const epoch=get().epoch;
    try{await remove();}catch{if(get().epoch===epoch)set({error:'Could not clear saved session. Please retry signing out from this screen.'});}
    // Local sign-out succeeds offline; remote revocation is best effort.
    if(refresh)void connectApi.logout(refresh).catch(()=>{});
  },
  refreshAccess:async token=>{
    const state=get();
    if(state.status!=='authenticated'||state.localOnly||!state.refreshToken)return null;
    if(state.token!==token)return priorAccess?.token===token&&priorAccess.epoch===state.epoch?state.token:null;
    if(refreshing&&refreshing.token===token)return refreshing.promise;
    const epoch=state.epoch,refresh=state.refreshToken;
    const promise=(async()=>{
      try{
        const response=await connectApi.refresh(refresh);
        if(get().status!=='authenticated'||get().token!==token||get().user?.id!==response.user.id){if(response.refreshToken)void connectApi.logout(response.refreshToken).catch(()=>{});return null;}
        if(!response.refreshToken||!response.expiresAt||!response.memberships.length){await get().signOut();return null;}
        await write(recordFor(response));
        if(get().status!=='authenticated'||get().token!==token)return null;
        const current=get(),activeOrgId=response.memberships.some(m=>m.organization.id===current.activeOrgId)?current.activeOrgId:response.memberships[0].organization.id;
        const changed=JSON.stringify(current.memberships)!==JSON.stringify(response.memberships)||activeOrgId!==current.activeOrgId;
        const nextEpoch=current.epoch+(changed?1:0);
        priorAccess=changed||epoch!==current.epoch?null:{token,epoch:nextEpoch};
        set({token:response.token,refreshToken:response.refreshToken,expiresAt:response.expiresAt,user:response.user,memberships:response.memberships,activeOrgId,epoch:nextEpoch});
        return changed||epoch!==current.epoch?null:response.token;
      }catch(error){
        if(get().token===token&&(statusOf(error)===401||statusOf(error)===403))await get().signOut();
        return null;
      }
    })();
    refreshing={token,epoch,promise};
    try{return await promise;}finally{if(refreshing?.promise===promise)refreshing=null;}
  },
  updateUser:user=>set({user}),
  switchOrg:id=>{
    if(get().memberships.some(m=>m.organization.id===id))set(s=>({activeOrgId:id,epoch:s.epoch+1}));
  },
}));
configureAuthRecovery(token=>useSession.getState().refreshAccess(token));
export const useActiveMembership=()=>useSession(s=>s.memberships.find(m=>m.organization.id===s.activeOrgId));
