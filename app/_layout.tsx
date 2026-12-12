import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from '../src/store/useAuthStore';
import { apiClient } from '../src/api/axiosClient';
import { LazyAuthModal } from '../src/components/auth/LazyAuthModal';
import { User, Post } from '../src/types/api.types';

const queryClient = new QueryClient();

export default function RootLayout() {
  const { hydrate, token, updateUser, logout } = useAuthStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!token) return;
    apiClient
      .get<{ user: User; posts: Post[] }>('/auth/me')
      .then((res) => updateUser(res.data.user))
      .catch(() => logout());
  }, [token, updateUser, logout]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
        </Stack>
        <LazyAuthModal />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}