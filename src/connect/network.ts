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
    const unsubscribe=NetInfo.addEventListener(state=>{
      const online=state.isConnected!==false;
      onlineManager.setOnline(online);useConnection.setState({online});
    });
    const sub=AppState.addEventListener('change',state=>{
      const foreground=state==='active';useConnection.setState({foreground});
      if(Platform.OS!=='web')focusManager.setFocused(foreground);
    });
    return ()=>{unsubscribe();sub.remove();};
  },[]);
}
