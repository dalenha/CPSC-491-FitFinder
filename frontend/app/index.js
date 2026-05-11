// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: index.js
import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '../src/AuthContext';
import { colors } from '../src/theme';

// Redirect to tabs or login based on auth state
export default function Index() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  return user ? <Redirect href="/(tabs)" /> : <Redirect href="/login" />;
}
