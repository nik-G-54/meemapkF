import React, { useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  Dimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuthStore } from '../../src/store/useAuthStore';
import { apiClient } from '../../src/api/axiosClient';
import { usernameSchema, UsernameFormValues } from '../../src/schemas/auth.schema';
import { Post, User } from '../../src/types/api.types';

const TILE_SIZE = Dimensions.get('window').width / 3;

export default function ProfileScreen() {
  const { user, setAuthModalOpen, updateUser, logout } = useAuthStore();
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ['profile', 'me'],
    enabled: Boolean(user),
    queryFn: async () => {
      const res = await apiClient.get<{ user: User; posts: Post[] }>('/auth/me');
      return res.data;
    },
  });

  const { control, handleSubmit, reset, formState: { errors } } = useForm<UsernameFormValues>({
    resolver: zodResolver(usernameSchema),
    defaultValues: { username: user?.username || '' },
  });

  useEffect(() => {
    if (user?.username) reset({ username: user.username });
  }, [user?.username, reset]);

  const updateMutation = useMutation({
    mutationFn: async (values: UsernameFormValues) => {
      const res = await apiClient.patch<{ user: User }>('/auth/username', values);
      return res.data.user;
    },
    onSuccess: (updated) => {
      updateUser(updated);
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      Alert.alert('Saved', 'Username updated');
    },
  });

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Sign in to view your profile</Text>
        <TouchableOpacity style={styles.btn} onPress={() => setAuthModalOpen(true)}>
          <Text style={styles.btnText}>Continue with Email</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const myPosts = data?.posts ?? [];

  return (
    <View style={styles.container}>
      <View style={styles.headerCard}>
        <View style={styles.topRow}>
          <Text style={styles.email}>{user.email}</Text>
          <TouchableOpacity onPress={logout}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Username</Text>
        <View style={styles.editRow}>
          <Controller
            control={control}
            name="username"
            render={({ field: { onChange, value } }) => (
              <TextInput
                style={styles.input}
                value={value}
                onChangeText={onChange}
                placeholder="Enter username"
                placeholderTextColor="#777"
              />
            )}
          />
          <TouchableOpacity
            style={styles.btn}
            // onPress={handleSubmit((vals) => updateMutation.mutate(vals))}
            onPress={() => handleSubmit((vals) => updateMutation.mutate(vals))()}
          >
            <Text style={styles.btnText}>Save</Text>
          </TouchableOpacity>
        </View>
        {errors.username && (
          <Text style={styles.err}>{errors.username.message}</Text>
        )}
      </View>

      <Text style={styles.sectionTitle}>My Meme Reels ({myPosts.length})</Text>

      <FlatList
        data={myPosts}
        numColumns={3}
        keyExtractor={(item) => item._id}
        ListEmptyComponent={
          <Text style={styles.empty}>You have not posted any meme reels yet.</Text>
        }
        renderItem={({ item }) => (
          <Image source={{ uri: item.imageUrl }} style={styles.gridTile} contentFit="cover" />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0D', paddingTop: 50 },
  center: { flex: 1, backgroundColor: '#0A0A0D', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 17, fontWeight: '700', marginBottom: 14 },
  headerCard: {
    backgroundColor: '#141418',
    margin: 14,
    padding: 14,
    borderRadius: 12,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  email: { color: '#999', fontSize: 13 },
  logoutText: { color: '#FF453A', fontWeight: '700', fontSize: 13 },
  label: { color: '#CCC', fontSize: 12, fontWeight: '600', marginBottom: 6 },
  editRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    backgroundColor: '#1F1F26',
    color: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  btn: {
    backgroundColor: '#FFCC00',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
    justifyContent: 'center',
  },
  btnText: { color: '#000', fontWeight: '800' },
  err: { color: '#FF453A', fontSize: 12, marginTop: 4 },
  sectionTitle: { color: '#fff', fontWeight: '700', fontSize: 15, marginHorizontal: 14, marginBottom: 10 },
  empty: { color: '#777', textAlign: 'center', marginTop: 30 },
  gridTile: { width: TILE_SIZE, height: TILE_SIZE * 1.25, borderWidth: 0.5, borderColor: '#000' },
});