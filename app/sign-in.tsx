import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSession } from '../src/connect/session-store';
import { colors } from '../src/connect/theme';
import { SignIn } from '../src/components/connect/sign-in';
import { Button, Loading, Notice } from '../src/components/connect/ui';
export default function SignInRoute(){
  const status=useSession(s=>s.status),hydrate=useSession(s=>s.hydrate),signOut=useSession(s=>s.signOut),error=useSession(s=>s.error);
  if(status==='hydrating'||status==='authenticated')return <SafeAreaView style={{flex:1,backgroundColor:colors.bg,justifyContent:'center'}}><Loading label="Opening your workspace…"/></SafeAreaView>;
  if(status==='error')return <SafeAreaView style={{flex:1,backgroundColor:colors.bg,justifyContent:'center',padding:24}}><Notice title="Could not restore your session" detail={error||undefined} onRetry={()=>void hydrate()}/><Button title="Sign out" kind="secondary" onPress={()=>void signOut()}/></SafeAreaView>;
  return <SignIn/>;
}
