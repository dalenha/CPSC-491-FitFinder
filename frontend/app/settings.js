// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: settings.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, getApiBase, setApiBase } from '../src/api/client';
import { useAuth } from '../src/AuthContext';
import { colors, spacing, radius } from '../src/theme';

export default function SettingsScreen() {
  const router = useRouter();
  const { signOut, healthInfo } = useAuth();
  const [profile, setProfile] = useState(null);
  const [apiBase, setApiBaseState] = useState(getApiBase());

  useEffect(() => {
    api.getProfile().then(setProfile).catch(console.error);
  }, []);

  // Save updated API URL to storage
  const handleSaveApiBase = async () => {
    await setApiBase(apiBase.trim());
    Alert.alert('Saved', 'API base updated');
  };

  // Sign out and redirect to login screen
  const handleLogout = async () => {
    await signOut();
    router.replace('/login');
  };

  // Render sorted preference tags with positive/negative styling
  const renderPrefs = (label, prefs) => {
    if (!prefs || Object.keys(prefs).length === 0) {
      return <Text style={styles.emptyPref}>Not enough feedback yet</Text>;
    }
    const sorted = Object.entries(prefs).sort((a, b) => b[1] - a[1]);
    return (
      <View style={styles.prefsRow}>
        {sorted.slice(0, 8).map(([key, val]) => (
          <View key={key} style={[styles.pref, val < 0 && styles.prefNegative]}>
            <Text style={[styles.prefText, val < 0 && styles.prefTextNegative]}>
              {key} {val > 0 ? `+${val}` : val}
            </Text>
          </View>
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.headerBtn}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Settings</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.sectionTitle}>Your style profile</Text>
        <Text style={styles.sectionSub}>
          The AI learns from your likes and dislikes. Higher numbers = preferred.
        </Text>

        <View style={styles.card}>
          <Text style={styles.label}>Color preferences</Text>
          {profile && renderPrefs('color', profile.color_prefs)}

          <Text style={styles.label}>Formality preferences</Text>
          {profile && renderPrefs('formality', profile.formality_prefs)}

          <Text style={styles.label}>Pattern preferences</Text>
          {profile && renderPrefs('pattern', profile.pattern_prefs)}
        </View>

        <Text style={styles.sectionTitle}>Backend</Text>
        <View style={styles.card}>
          <Text style={styles.label}>API URL</Text>
          <TextInput
            value={apiBase}
            onChangeText={setApiBaseState}
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TouchableOpacity onPress={handleSaveApiBase} style={styles.saveBtn}>
            <Text style={styles.saveBtnText}>Save URL</Text>
          </TouchableOpacity>

          <View style={styles.statusRow}>
            <Text style={styles.label}>Vision API</Text>
            <View style={[styles.statusPill, healthInfo?.vision_enabled && styles.statusPillActive]}>
              <Text style={[styles.statusText, healthInfo?.vision_enabled && styles.statusTextActive]}>
                {healthInfo?.vision_enabled ? 'enabled' : 'disabled'}
              </Text>
            </View>
          </View>
        </View>

        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Log out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerBtn: { fontSize: 16, color: colors.text, fontWeight: '500' },
  title: { fontSize: 17, fontWeight: '600', color: colors.text },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.text, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: spacing.md, marginBottom: spacing.xs },
  sectionSub: { fontSize: 13, color: colors.textMuted, marginBottom: spacing.md },
  card: { backgroundColor: colors.surface, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md },
  label: { fontSize: 13, fontWeight: '600', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: spacing.sm, marginBottom: spacing.xs },
  emptyPref: { fontSize: 13, color: colors.textLight, fontStyle: 'italic', paddingVertical: spacing.xs },
  prefsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  pref: { backgroundColor: colors.accentSoft, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.full, marginRight: 4, marginBottom: 4 },
  prefNegative: { backgroundColor: '#FEE2E2' },
  prefText: { fontSize: 12, fontWeight: '600', color: colors.accent },
  prefTextNegative: { color: colors.danger },
  input: { backgroundColor: colors.surfaceAlt, padding: spacing.md, borderRadius: radius.md, fontSize: 14, color: colors.text, marginBottom: spacing.sm },
  saveBtn: { backgroundColor: colors.primary, padding: spacing.sm, borderRadius: radius.md, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontWeight: '600' },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.md },
  statusPill: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.full, backgroundColor: colors.surfaceAlt },
  statusPillActive: { backgroundColor: '#D1FAE5' },
  statusText: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  statusTextActive: { color: colors.success },
  logoutBtn: { padding: spacing.md, alignItems: 'center', marginTop: spacing.lg },
  logoutText: { color: colors.danger, fontWeight: '600', fontSize: 15 },
});
