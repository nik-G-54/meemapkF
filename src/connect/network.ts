import { useEffect } from 'react';
import { AppState,Platform } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { focusManager,onlineManager } from '@tanstack/react-query';
import { create } from 'zustand';

export const useConnection=create<{online:boolean;foreground:boolean}>(()=>({online:true,foreground:true}));
export function useNetworkLifecycle(){
  useEffect(()=>{
    // LAN demo may be reachable without internet access. Treat loss of link as offline
    // and let HTTP failures drive retry/backoff when a connected server is unavailable.
    const update=(online:boolean)=>{onlineManager.setOnline(online);useConnection.setState({online});};
    const browser=Platform.OS==='web'&&typeof window!=='undefined'&&typeof navigator!=='undefined';
    const onBrowserLink=()=>update(navigator.onLine);
    // Some browsers expose navigator.connection but do not emit its change
    // event on network loss. Subscribe directly to online/offline on web.
    let unsubscribe:()=>void;
    if(browser){
      window.addEventListener('online',onBrowserLink);window.addEventListener('offline',onBrowserLink);onBrowserLink();
      unsubscribe=()=>{window.removeEventListener('online',onBrowserLink);window.removeEventListener('offline',onBrowserLink);};
    }else unsubscribe=NetInfo.addEventListener(state=>update(state.isConnected!==false));
    const sub=AppState.addEventListener('change',state=>{
      const foreground=state==='active';useConnection.setState({foreground});
      if(Platform.OS!=='web')focusManager.setFocused(foreground);
    });
    return ()=>{unsubscribe();sub.remove();};
  },[]);
}
