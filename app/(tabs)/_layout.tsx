import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#0A0A0D',
          borderTopColor: '#1C1C22',
        },
        tabBarActiveTintColor: '#FFCC00',
        tabBarInactiveTintColor: '#777',
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Reels',
         tabBarIcon: ({ color, size }) => (
  <Ionicons name="flame" size={size} color={String(color)} />
),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
        tabBarIcon: ({ color, size }) => (
  <Ionicons name="flame" size={size} color={String(color)} />
),
        }}
      />
    </Tabs>
  );
}