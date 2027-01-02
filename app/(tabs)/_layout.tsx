import React from 'react';
import { Tabs } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { colors } from '../../src/connect/theme';
export default function TabsLayout(){
  return <Tabs screenOptions={{headerStyle:{backgroundColor:colors.surface},headerTintColor:colors.ink,headerShadowVisible:false,tabBarStyle:{backgroundColor:colors.surface,borderTopColor:colors.border},tabBarActiveTintColor:colors.primary,tabBarInactiveTintColor:colors.muted,tabBarLabelStyle:{fontWeight:'600'}}}>
    <Tabs.Screen name="index" options={{title:'Home',headerTitle:'Meem Connect',tabBarIcon:({color,size})=><MaterialIcons name="home" size={size} color={String(color)}/>}}/>
    <Tabs.Screen name="reels" options={{title:'Reels',headerTitle:'Private reels',tabBarIcon:({color,size})=><MaterialIcons name="movie" size={size} color={String(color)}/>}}/>
    <Tabs.Screen name="create" options={{title:'Create',headerTitle:'New post',tabBarIcon:({color,size})=><MaterialIcons name="add-box" size={size} color={String(color)}/>}}/>
    <Tabs.Screen name="profile" options={{title:'Profile',headerTitle:'Your profile',tabBarIcon:({color,size})=><MaterialIcons name="person-outline" size={size} color={String(color)}/>}}/>
  </Tabs>;
}
