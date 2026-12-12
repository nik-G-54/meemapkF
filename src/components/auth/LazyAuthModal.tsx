import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { authSchema, AuthFormValues } from '../../schemas/auth.schema';
import { useAuthStore } from '../../store/useAuthStore';
import { apiClient } from '../../api/axiosClient';
import { AuthResponse } from '../../types/api.types';

export const LazyAuthModal: React.FC = () => {
  const { authModalOpen, setAuthModalOpen, setSession } = useAuthStore();
  const [serverError, setServerError] = useState<string>('');

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AuthFormValues>({
    resolver: zodResolver(authSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: AuthFormValues) => {
    try {
      setServerError('');
      const { data } = await apiClient.post<AuthResponse>('/auth/continue', values);
      await setSession(data.user, data.token);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Authentication failed';
      setServerError(message);
    }
  };

  return (
    <Modal
      visible={authModalOpen}
      transparent
      animationType="slide"
      onRequestClose={() => setAuthModalOpen(false)}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Continue with Email</Text>
            <TouchableOpacity onPress={() => setAuthModalOpen(false)}>
              <Ionicons name="close" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
          <Text style={styles.subtitle}>
            New emails auto-create an account. Existing emails sign right in.
          </Text>

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, value } }) => (
              <TextInput
                style={styles.input}
                placeholder="Email address"
                placeholderTextColor="#888"
                autoCapitalize="none"
                keyboardType="email-address"
                value={value}
                onChangeText={onChange}
              />
            )}
          />
          {errors.email && <Text style={styles.errorText}>{errors.email.message}</Text>}

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, value } }) => (
              <TextInput
                style={styles.input}
                placeholder="Password (min 4 chars)"
                placeholderTextColor="#888"
                secureTextEntry
                value={value}
                onChangeText={onChange}
              />
            )}
          />
          {errors.password && <Text style={styles.errorText}>{errors.password.message}</Text>}
          {serverError ? <Text style={styles.errorText}>{serverError}</Text> : null}

          <TouchableOpacity
            style={styles.submitBtn}
            // onPress={handleSubmit(onSubmit)}
            onPress={() => handleSubmit(onSubmit)()}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text style={styles.submitText}>Continue</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.65)' },
  sheet: {
    backgroundColor: '#141418',
    padding: 20,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 36,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#fff', fontSize: 19, fontWeight: '800' },
  subtitle: { color: '#999', fontSize: 13, marginTop: 4, marginBottom: 14 },
  input: {
    backgroundColor: '#1F1F26',
    color: '#fff',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 10,
    fontSize: 15,
  },
  errorText: { color: '#FF453A', fontSize: 12, marginTop: 4 },
  submitBtn: {
    backgroundColor: '#FFCC00',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 16,
  },
  submitText: { color: '#000', fontWeight: '800', fontSize: 15 },
});