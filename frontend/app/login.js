// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: login.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/AuthContext';
import { colors, spacing, radius } from '../src/theme';
import { getApiBase, setApiBase } from '../src/api/client';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn, signUp, demoLogin } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' or 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [apiBase, setApiBaseState] = useState(getApiBase());

  useEffect(() => {
    setApiBaseState(getApiBase());
  }, []);

  // Handle login or signup form submission
  const handleSubmit = async () => {
    setError('');
    if (!email || !password) {
      setError('Email and password are required');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'signup') {
        await signUp(email, password, name);
      } else {
        await signIn(email, password);
      }
      router.replace('/(tabs)');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Log in as demo user without credentials
  const handleDemo = async () => {
    setError('');
    setLoading(true);
    try {
      await demoLogin();
      router.replace('/(tabs)');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Save custom backend URL to storage
  const handleSaveApiBase = async () => {
    await setApiBase(apiBase.trim());
    Alert.alert('Saved', 'API base updated. Try logging in.');
    setShowApiConfig(false);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.brand}>FitFinder</Text>
          <Text style={styles.tagline}>Outfits from your closet, smarter every day.</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.tabs}>
            <TouchableOpacity
              onPress={() => setMode('login')}
              style={[styles.tab, mode === 'login' && styles.tabActive]}
            >
              <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>Log in</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setMode('signup')}
              style={[styles.tab, mode === 'signup' && styles.tabActive]}
            >
              <Text style={[styles.tabText, mode === 'signup' && styles.tabTextActive]}>Sign up</Text>
            </TouchableOpacity>
          </View>

          {mode === 'signup' && (
            <TextInput
              placeholder="Name"
              value={name}
              onChangeText={setName}
              style={styles.input}
              placeholderTextColor={colors.textLight}
              autoCapitalize="words"
            />
          )}

          <TextInput
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            style={styles.input}
            placeholderTextColor={colors.textLight}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <TextInput
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            style={styles.input}
            placeholderTextColor={colors.textLight}
            secureTextEntry
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={loading}
            style={[styles.button, loading && styles.buttonDisabled]}
          >
            <Text style={styles.buttonText}>
              {loading ? '...' : mode === 'signup' ? 'Create account' : 'Log in'}
            </Text>
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity onPress={handleDemo} disabled={loading} style={styles.buttonSecondary}>
            <Text style={styles.buttonSecondaryText}>Continue as demo user</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={() => setShowApiConfig(!showApiConfig)} style={styles.linkButton}>
          <Text style={styles.linkText}>
            {showApiConfig ? '▾' : '▸'} Backend URL ({getApiBase()})
          </Text>
        </TouchableOpacity>

        {showApiConfig && (
          <View style={styles.apiConfig}>
            <Text style={styles.apiHelp}>
              If you're running the app on a phone (not the simulator), set this to your computer's
              LAN IP, e.g. http://192.168.1.5:3001
            </Text>
            <TextInput
              value={apiBase}
              onChangeText={setApiBaseState}
              style={styles.input}
              placeholderTextColor={colors.textLight}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity onPress={handleSaveApiBase} style={styles.buttonSecondary}>
              <Text style={styles.buttonSecondaryText}>Save</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { flexGrow: 1, padding: spacing.lg, justifyContent: 'center', maxWidth: 480, width: '100%', alignSelf: 'center' },
  hero: { alignItems: 'center', marginBottom: spacing.xl },
  brand: { fontSize: 40, fontWeight: '700', color: colors.text, letterSpacing: -1 },
  tagline: { fontSize: 16, color: colors.textMuted, marginTop: spacing.sm, textAlign: 'center' },
  card: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabs: { flexDirection: 'row', marginBottom: spacing.md, backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: 4 },
  tab: { flex: 1, padding: spacing.sm, alignItems: 'center', borderRadius: radius.sm },
  tabActive: { backgroundColor: colors.surface, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  tabText: { color: colors.textMuted, fontWeight: '500' },
  tabTextActive: { color: colors.text, fontWeight: '600' },
  input: {
    backgroundColor: colors.surfaceAlt,
    padding: spacing.md,
    borderRadius: radius.md,
    fontSize: 16,
    color: colors.text,
    marginBottom: spacing.md,
  },
  button: {
    backgroundColor: colors.primary,
    padding: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  buttonSecondary: {
    padding: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonSecondaryText: { color: colors.text, fontWeight: '500', fontSize: 15 },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: spacing.md },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { marginHorizontal: spacing.sm, color: colors.textMuted, fontSize: 13 },
  error: { color: colors.danger, fontSize: 13, marginBottom: spacing.sm, textAlign: 'center' },
  linkButton: { marginTop: spacing.md, alignItems: 'center' },
  linkText: { color: colors.textMuted, fontSize: 13 },
  apiConfig: { marginTop: spacing.md, padding: spacing.md, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  apiHelp: { fontSize: 12, color: colors.textMuted, marginBottom: spacing.sm, lineHeight: 18 },
});
