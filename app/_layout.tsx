import React, {useEffect} from 'react';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { useSession } from '../src/connect/session-store';
import { statusOf } from '../src/connect/api';
import { shouldRetry } from '../src/connect/queries';
import {useConnection,useNetworkLifecycle} from '../src/connect/network';
import {useOfflineWorker} from '../src/connect/offline';
import {ErrorBoundary} from '../src/components/connect/ErrorBoundary';
import { colors } from '../src/connect/theme';

const sessionError=(error:unknown)=>{if((statusOf(error)===401||statusOf(error)===403)&&useSession.getState().status==='authenticated')void useSession.getState().signOut();};
const client=new QueryClient({
  defaultOptions:{queries:{staleTime:30000,retry:shouldRetry},mutations:{retry:false}},
  queryCache:new QueryCache({onError:(error,query)=>{if(query.queryKey[0]==='private'&&query.queryKey[1]===useSession.getState().epoch)sessionError(error);}}),
});
useSession.subscribe((state,prior)=>{if(state.epoch!==prior.epoch){void client.cancelQueries({queryKey:['private']});client.removeQueries({queryKey:['private']});client.getMutationCache().clear();}});
function Navigation(){
  const status=useSession(s=>s.status),hydrate=useSession(s=>s.hydrate),localOnly=useSession(s=>s.localOnly);
  const online=useConnection(s=>s.online),foreground=useConnection(s=>s.foreground);useNetworkLifecycle();useOfflineWorker();
  useEffect(()=>{if(!localOnly||!online)return;const timer=setInterval(()=>{if(useSession.getState().localOnly&&useSession.getState().status==='authenticated')void hydrate();},3000);return ()=>clearInterval(timer);},[localOnly,online,hydrate]);
  useEffect(()=>{
    if(!online||!foreground||status!=='authenticated'||localOnly)return;
    const renew=()=>{const state=useSession.getState();if(state.token&&state.expiresAt&&state.expiresAt<=Date.now()+60000)void state.refreshAccess(state.token);};
    renew();const timer=setInterval(renew,20000);return ()=>clearInterval(timer);
  },[online,foreground,status,localOnly]);
  useEffect(()=>{void hydrate();},[hydrate]);
  return <Stack screenOptions={{headerStyle:{backgroundColor:colors.surface},headerTintColor:colors.ink,headerShadowVisible:false,contentStyle:{backgroundColor:colors.bg}}}>
    <Stack.Protected guard={status!=='authenticated'}>
      <Stack.Screen name="sign-in" options={{headerShown:false}}/>
    </Stack.Protected>
    <Stack.Protected guard={status==='authenticated'}>
      <Stack.Screen name="(tabs)" options={{headerShown:false}}/>
    </Stack.Protected>
    <Stack.Protected guard={status==='authenticated'&&!localOnly&&online}>
      <Stack.Screen name="video" options={{title:'Private video'}}/>
      <Stack.Screen name="comments" options={{title:'Discussion',presentation:'modal'}}/>
    </Stack.Protected>
  </Stack>;
}
export default function RootLayout(){return <GestureHandlerRootView style={{flex:1}}><QueryClientProvider client={client}><StatusBar style="dark"/><ErrorBoundary><Navigation/></ErrorBoundary></QueryClientProvider></GestureHandlerRootView>;}
