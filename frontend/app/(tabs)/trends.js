// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: trends.js
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl, TextInput,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../src/api/client';
import { colors, spacing, radius } from '../../src/theme';

export default function TrendsScreen() {
  const router = useRouter();
  const [trends, setTrends] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Fetch all trends from the API
  const load = useCallback(async () => {
    try {
      const list = await api.listTrends();
      setTrends(list || []);
      setFiltered(list || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  // Filter trends locally whenever search text changes
  useEffect(() => {
    if (!search) {
      setFiltered(trends);
      return;
    }
    const kw = search.toLowerCase();
    setFiltered(
      trends.filter(
        (t) =>
          t.name.toLowerCase().includes(kw) ||
          t.description.toLowerCase().includes(kw) ||
          t.keywords.some((k) => k.includes(kw))
      )
    );
  }, [search, trends]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Trends</Text>
        <Text style={styles.subtitle}>Aesthetics matched to your closet</Text>
      </View>

      <View style={styles.searchWrap}>
        <TextInput
          placeholder="Search aesthetics..."
          value={search}
          onChangeText={setSearch}
          style={styles.search}
          placeholderTextColor={colors.textLight}
        />
      </View>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />
          }
        >
          {filtered.map((t) => (
            <TouchableOpacity
              key={t.id}
              style={styles.card}
              onPress={() => router.push(`/trend/${t.id}`)}
            >
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{t.name}</Text>
                  <Text style={styles.cardDesc}>{t.description}</Text>
                </View>
                <View style={styles.matchBadge}>
                  <Text style={styles.matchText}>{Math.round(t.match_score * 100)}%</Text>
                  <Text style={styles.matchLabel}>match</Text>
                </View>
              </View>
              <View style={styles.paletteRow}>
                {t.palette.map((color, i) => (
                  <View key={i} style={[styles.swatch, { backgroundColor: color }]} />
                ))}
              </View>
              <View style={styles.tagsRow}>
                {t.keywords.slice(0, 4).map((kw) => (
                  <View key={kw} style={styles.tag}>
                    <Text style={styles.tagText}>{kw}</Text>
                  </View>
                ))}
              </View>
            </TouchableOpacity>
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
  searchWrap: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  search: { backgroundColor: colors.surface, padding: spacing.md, borderRadius: radius.md, fontSize: 15, color: colors.text, borderWidth: 1, borderColor: colors.border },
  scroll: { padding: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: { backgroundColor: colors.surface, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  cardTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  cardDesc: { fontSize: 13, color: colors.textMuted, marginTop: 2, lineHeight: 18 },
  matchBadge: { alignItems: 'center', backgroundColor: colors.accentSoft, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.md, marginLeft: spacing.sm },
  matchText: { fontSize: 16, fontWeight: '700', color: colors.accent },
  matchLabel: { fontSize: 9, color: colors.accent, textTransform: 'uppercase', fontWeight: '600' },
  paletteRow: { flexDirection: 'row', marginTop: spacing.md, gap: 4 },
  swatch: { width: 28, height: 28, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, marginRight: 4 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.md, gap: spacing.xs },
  tag: { backgroundColor: colors.surfaceAlt, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.full, marginRight: 4, marginBottom: 4 },
  tagText: { fontSize: 12, color: colors.textMuted, fontWeight: '500' },
});
