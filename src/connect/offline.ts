import {useEffect,useMemo,useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { storage } from './offline-store';
import {readyItem,retryDecision,scopeKey,toPayload,type OutboxItem,type TextAudience} from './offline-model';
import {API_BASE_URL,connectApi,displayError,statusOf} from './api';
import {useSession} from './session-store';
import {useConnection} from './network';
import {feedKey} from './queries';
import {recordDiagnostic} from './diagnostics';

let working:string|undefined;
const listeners=new Set<()=>void>();
const changed=()=>listeners.forEach(fn=>fn());
const currentScope=()=>{const s=useSession.getState();return s.user&&s.activeOrgId?scopeKey(API_BASE_URL,s.user.id,s.activeOrgId):'';};
export const useOfflineScope=()=>{const user=useSession(s=>s.user?.id),org=useSession(s=>s.activeOrgId);return user&&org?scopeKey(API_BASE_URL,user,org):'';};
export function useOutbox(scope:string){
  const [loaded,setLoaded]=useState<{scope:string;rows:OutboxItem[];error:string}>({scope:'',rows:[],error:''});
  useEffect(()=>{let active=true;
    const read=()=>{if(!scope)return;void storage.list(scope).then(r=>{if(active)setLoaded({scope,rows:r,error:''});}).catch(e=>{if(active)setLoaded({scope,rows:[],error:displayError(e)});});};
    listeners.add(read);read();return ()=>{active=false;listeners.delete(read);};
  },[scope]);
  return loaded.scope===scope?loaded:{rows:[],error:''};
}
export async function saveText(scope:string,caption:string,audience:TextAudience,expectedGroup:string,queue:boolean){
  if(!scope||scope!==currentScope()||!caption.trim()||caption.trim().length>1000)throw new Error('Write a valid text update in your current workspace.');
  const row:OutboxItem={scope,id:queue?Crypto.randomUUID():'draft',caption:caption.trim(),audience,expectedGroup,state:queue?'pending':'draft',attempts:0,nextAt:0,createdAt:Date.now(),lastError:''};
  await storage.put(row,queue);changed();
}
export async function discardText(scope:string,id:string){if(scope!==currentScope()||working===scope)throw new Error('Wait for the current sync to finish.');await storage.remove(scope,id);changed();}
export async function retryText(row:OutboxItem){if(row.scope!==currentScope()||working===row.scope||row.state!=='failed')throw new Error('Wait for the current sync to finish.');await storage.put({...row,state:'pending',attempts:0,nextAt:0,lastError:''});changed();}

export function useOfflineWorker(){
  const qc=useQueryClient(),scope=useOfflineScope(),epoch=useSession(s=>s.epoch),token=useSession(s=>s.token),localOnly=useSession(s=>s.localOnly);
  const {online,foreground}=useConnection();
  const {rows}=useOutbox(scope);
  const first=useMemo(()=>rows.find(r=>r.state==='pending'),[rows]);
  const firstId=first?.id,nextAt=first?.nextAt;
  useEffect(()=>{
    if(!scope||!token||!online||!foreground||localOnly||!firstId||nextAt===undefined)return;
    let disposed=false;const controller=new AbortController();
    const tick=async()=>{
      if(working||disposed||scope!==currentScope()||useSession.getState().epoch!==epoch)return;
      working=scope;
      try{
        const row=readyItem(await storage.list(scope),Date.now());
        if(!row||disposed)return;
        const s=useSession.getState();if(s.epoch!==epoch||!s.activeOrgId||!s.user)return;
        try{
          await connectApi.sendOffline(token,s.activeOrgId,toPayload(row),controller.signal);
          // If scope changed, still acknowledge the already committed operation by its original key.
          await storage.remove(scope,row.id);
          if(!disposed&&useSession.getState().epoch===epoch)void qc.invalidateQueries({queryKey:feedKey(s.user.id,s.activeOrgId,epoch)});
        }catch(error){
          if(disposed||controller.signal.aborted)return;
          const status=statusOf(error);
          recordDiagnostic('offline_retry');
          if(status===401){await useSession.getState().signOut();return;}
          await storage.put({...row,...retryDecision(row.attempts,status,Date.now(),Math.random()*1000),lastError:displayError(error).slice(0,200)});
        }
      }catch{ /* durable row stays pending; UI reports local storage failures */ }
      finally{working=undefined;changed();}
    };
    const timer=setTimeout(()=>void tick(),Math.max(100,nextAt-Date.now()));
    // A concurrent mutation/connection switch can postpone one tick; poll only with pending work.
    const interval=setInterval(()=>void tick(),2000);
    return ()=>{disposed=true;controller.abort();clearTimeout(timer);clearInterval(interval);};
  },[scope,epoch,token,localOnly,online,foreground,firstId,nextAt,qc]);
}
