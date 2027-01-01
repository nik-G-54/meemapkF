import React from 'react';
import { View } from 'react-native';
import { Stack,router } from 'expo-router';
import { colors } from '../src/connect/theme';
import { Notice } from '../src/components/connect/ui';
export default function NotFound(){
  return <View style={{flex:1,justifyContent:'center',backgroundColor:colors.bg}}><Stack.Screen options={{title:'Page not found'}}/><Notice title="Page not found" detail="This link may no longer be available." action="Return to home" onRetry={()=>router.replace('/')}/></View>;
}
