// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: _layout.js
import React from 'react';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../src/AuthContext';

// Root layout wrapping the entire app with auth and safe area
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="login" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="add-item" options={{ presentation: 'modal' }} />
          <Stack.Screen name="item/[id]" />
          <Stack.Screen name="trend/[id]" />
          <Stack.Screen name="settings" />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
