// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: saved.js
import React, { useCallback, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, ActivityIndicator,
  RefreshControl, Alert, TouchableOpacity,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../src/api/client';
import { colors, spacing, radius } from '../../src/theme';
import OutfitCard from '../../src/components/OutfitCard';

export default function SavedScreen() {
  const [outfits, setOutfits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch saved outfits from the API
  const load = useCallback(async () => {
    try {
      const list = await api.savedOutfits();
      setOutfits(list || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  // Remove a saved outfit by ID
  const handleDelete = async (id) => {
    try {
      await api.deleteOutfit(id);
      setOutfits((prev) => prev.filter((o) => o.id !== id));
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  // Mark all items in an outfit as worn today
  const handleWear = async (outfit) => {
    try {
      await Promise.all((outfit.items || []).map((item) => api.wearClothing(item.id)));
      Alert.alert('Logged', 'Marked items as worn today');
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Saved Looks</Text>
        <Text style={styles.subtitle}>{outfits.length} {outfits.length === 1 ? 'outfit' : 'outfits'}</Text>
      </View>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : outfits.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>💾</Text>
          <Text style={styles.emptyTitle}>No saved outfits yet</Text>
          <Text style={styles.emptyText}>Tap "Save" on any suggested outfit to keep it here.</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />
          }
        >
          {outfits.map((outfit) => (
            <View key={outfit.id} style={{ position: 'relative' }}>
              <OutfitCard outfit={outfit} />
              <View style={styles.savedActions}>
                <TouchableOpacity onPress={() => handleWear(outfit)} style={styles.actionLink}>
                  <Text style={styles.actionLinkText}>Wear today</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(outfit.id)} style={styles.actionLink}>
                  <Text style={[styles.actionLinkText, { color: colors.danger }]}>Remove</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { padding: spacing.lg, paddingBottom: spacing.sm },
  title: { fontSize: 28, fontWeight: '700', color: colors.text, letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  emptyEmoji: { fontSize: 48, marginBottom: spacing.md },
  emptyTitle: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  emptyText: { fontSize: 15, color: colors.textMuted, textAlign: 'center' },
  savedActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: -spacing.md, marginBottom: spacing.md, paddingHorizontal: spacing.md, gap: spacing.md },
  actionLink: { padding: 4 },
  actionLinkText: { fontSize: 13, color: colors.textMuted, fontWeight: '500' },
});
