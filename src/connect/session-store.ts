import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { API_BASE_URL, connectApi, displayError, statusOf } from './api';
import { Account, LoginResponse, Membership } from './types';

const STORAGE_KEY = 'meem_connect_session_v1';
interface StoredSession { token: string; endpoint: string }
interface State {
  status: 'hydrating' | 'signed-out' | 'authenticated' | 'error';
  token: string | null; user: Account | null; memberships: Membership[]; activeOrgId: string | null;
  error: string | null; epoch: number;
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
  status:'hydrating',token:null,user:null,memberships:[],activeOrgId:null,error:null,epoch:0,
  hydrate: async()=>{
    const epoch=get().epoch;
    set({status:'hydrating',error:null});
    try {
      const stored=await read();
      if(get().epoch!==epoch)return;
      if(!stored){set({status:'signed-out'});return;}
      let record: StoredSession;
      try { record=JSON.parse(stored); } catch { await remove();set({status:'signed-out'});return; }
      if(record.endpoint!==API_BASE_URL || !record.token){await remove();set({status:'signed-out'});return;}
      const session=await connectApi.me(record.token);
      if(get().epoch!==epoch)return;
      if(!session.memberships.length){await remove();set({status:'signed-out',error:'No active organization membership.'});return;}
      set({status:'authenticated',token:record.token,user:session.user,memberships:session.memberships,activeOrgId:session.memberships[0].organization.id});
    } catch(error) {
      if(get().epoch!==epoch)return;
      if(statusOf(error)===401 || statusOf(error)===403){await remove().catch(()=>{});set({status:'signed-out',token:null,user:null,memberships:[],activeOrgId:null,error:'Session expired. Sign in again.'});}
      else set({status:'error',error:displayError(error)});
    }
  },
  signIn:async response=>{
    if(!response.memberships.length)throw new Error('No active organization membership.');
    await write({token:response.token,endpoint:API_BASE_URL});
    set(s=>({status:'authenticated',token:response.token,user:response.user,memberships:response.memberships,activeOrgId:response.memberships[0].organization.id,error:null,epoch:s.epoch+1}));
  },
  signOut:async()=>{
    // Immediately hide protected UI; a secure-store deletion failure is shown rather than swallowed.
    set(s=>({status:'signed-out',token:null,user:null,memberships:[],activeOrgId:null,error:null,epoch:s.epoch+1}));
    try{await remove();}catch{set({error:'Could not clear saved session. Please retry signing out from this screen.'});}
  },
  updateUser:user=>set({user}),
  switchOrg:id=>{
    if(get().memberships.some(m=>m.organization.id===id))set(s=>({activeOrgId:id,epoch:s.epoch+1}));
  },
}));
export const useActiveMembership=()=>useSession(s=>s.memberships.find(m=>m.organization.id===s.activeOrgId));
