import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import NetInfo from '@react-native-community/netinfo';
import { API_BASE_URL, connectApi, displayError, statusOf } from './api';
import { Account, LoginResponse, Membership, Session } from './types';

let restoreInFlight=false;
const STORAGE_KEY = 'meem_connect_session_v1';
interface StoredSession { token: string; endpoint: string; verifiedAt?:number; snapshot?:Session }
interface State {
  status: 'hydrating' | 'signed-out' | 'authenticated' | 'error';
  token: string | null; user: Account | null; memberships: Membership[]; activeOrgId: string | null;
  error: string | null; epoch: number; localOnly:boolean;
  hydrate: () => Promise<void>;
  signIn: (response: LoginResponse) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (user: Account) => void;
  switchOrg: (id: string) => void;
}
// Web demo uses an in-memory token, not browser localStorage; refreshing requires sign-in.
const read = async () => process.env.EXPO_OS === 'web' ? null : SecureStore.getItemAsync(STORAGE_KEY);
const write = async (record: StoredSession) => { if(process.env.EXPO_OS !== 'web') await SecureStore.setItemAsync(STORAGE_KEY,JSON.stringify(record)); };
const remove = async () => { if(process.env.EXPO_OS !== 'web') await SecureStore.deleteItemAsync(STORAGE_KEY); };
export const useSession = create<State>((set,get)=>({
  status:'hydrating',token:null,user:null,memberships:[],activeOrgId:null,error:null,epoch:0,localOnly:false,
  hydrate: async()=>{
    if(restoreInFlight)return;restoreInFlight=true;
    const epoch=get().epoch;
    if(!get().localOnly)set({status:'hydrating',error:null});
    let record:StoredSession|undefined;
    try {
      const stored=await read();
      if(get().epoch!==epoch)return;
      if(!stored){set({status:'signed-out'});return;}
      try { record=JSON.parse(stored); } catch { await remove();set({status:'signed-out'});return; }
      if(!record||record.endpoint!==API_BASE_URL || !record.token){await remove();set({status:'signed-out'});return;}
      if((await NetInfo.fetch()).isConnected===false)throw new Error('Offline');
      const session=await connectApi.me(record.token);
      if(get().epoch!==epoch)return;
      if(!session.memberships.length){await remove();set({status:'signed-out',error:'No active organization membership.'});return;}
      await write({token:record.token,endpoint:API_BASE_URL,verifiedAt:Date.now(),snapshot:{user:session.user,memberships:session.memberships.slice(0,1)}});
      if(get().epoch!==epoch)return;
      set({status:'authenticated',token:record.token,user:session.user,memberships:session.memberships,activeOrgId:session.memberships[0].organization.id,localOnly:false});
    } catch(error) {
      if(get().epoch!==epoch)return;
      if(statusOf(error)===401 || statusOf(error)===403){await remove().catch(()=>{});set({status:'signed-out',token:null,user:null,memberships:[],activeOrgId:null,localOnly:false,error:'Session expired. Sign in again.'});}
      else if(record?.snapshot?.user&&record.snapshot.memberships?.length&&typeof record.verifiedAt==='number'&&Date.now()-record.verifiedAt>=0&&Date.now()-record.verifiedAt<8*60*60*1000&&!statusOf(error)){
        const {user,memberships}=record.snapshot;set({status:'authenticated',token:record.token,user,memberships,activeOrgId:memberships[0].organization.id,localOnly:true,error:null});
      }else set({status:'error',error:displayError(error)});
    }finally{restoreInFlight=false;}
  },
  signIn:async response=>{
    if(!response.memberships.length)throw new Error('No active organization membership.');
    await write({token:response.token,endpoint:API_BASE_URL,verifiedAt:Date.now(),snapshot:{user:response.user,memberships:response.memberships.slice(0,1)}});
    set(s=>({status:'authenticated',token:response.token,user:response.user,memberships:response.memberships,activeOrgId:response.memberships[0].organization.id,error:null,localOnly:false,epoch:s.epoch+1}));
  },
  signOut:async()=>{
    // Immediately hide protected UI; a secure-store deletion failure is shown rather than swallowed.
    set(s=>({status:'signed-out',token:null,user:null,memberships:[],activeOrgId:null,error:null,localOnly:false,epoch:s.epoch+1}));
    try{await remove();}catch{set({error:'Could not clear saved session. Please retry signing out from this screen.'});}
  },
  updateUser:user=>set({user}),
  switchOrg:id=>{
    if(get().memberships.some(m=>m.organization.id===id))set(s=>({activeOrgId:id,epoch:s.epoch+1}));
  },
}));
export const useActiveMembership=()=>useSession(s=>s.memberships.find(m=>m.organization.id===s.activeOrgId));
