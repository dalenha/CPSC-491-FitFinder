// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: index.js
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl, Alert, FlatList,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../src/api/client';
import { colors, spacing, radius } from '../../src/theme';
import OutfitCard from '../../src/components/OutfitCard';

const OCCASIONS = ['any', 'casual', 'business-casual', 'formal'];
const SEASONS = ['any', 'spring', 'summer', 'fall', 'winter'];

export default function HomeScreen() {
  const router = useRouter();
  const [outfits, setOutfits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [occasion, setOccasion] = useState('any');
  const [season, setSeason] = useState('any');
  const [closetCount, setClosetCount] = useState(0);
  const [purchaseSuggestions, setPurchaseSuggestions] = useState([]);
  const [savedSet, setSavedSet] = useState(new Set());

  // Fetch outfits, closet count, and purchase suggestions
  const load = useCallback(async () => {
    try {
      const [list, clothes, purchases] = await Promise.all([
        api.generateOutfits({ occasion, season, count: 6 }),
        api.listClothes(),
        api.purchaseSuggestions(),
      ]);
      setOutfits(list || []);
      setClosetCount((clothes || []).length);
      setPurchaseSuggestions(purchases || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [occasion, season]);

  useEffect(() => { load(); }, [load]);

  // Send positive feedback and replace outfit with a fresh one
  const handleLike = async (outfit) => {
    try {
      await api.feedback({
        target_type: 'outfit',
        target_id: outfit.id,
        rating: 1,
        items: outfit.items,
      });
      // Replace this outfit with a fresh one
      const fresh = await api.generateOutfits({ occasion, season, count: 1 });
      if (fresh && fresh[0]) {
        setOutfits((prev) => prev.map((o) => (o.id === outfit.id ? fresh[0] : o)));
      }
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  // Send negative feedback and replace outfit with a fresh one
  const handleDislike = async (outfit) => {
    try {
      await api.feedback({
        target_type: 'outfit',
        target_id: outfit.id,
        rating: -1,
        items: outfit.items,
      });
      const fresh = await api.generateOutfits({ occasion, season, count: 1 });
      if (fresh && fresh[0]) {
        setOutfits((prev) => prev.map((o) => (o.id === outfit.id ? fresh[0] : o)));
      }
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  // Save an outfit and mark it in the local saved set
  const handleSave = async (outfit) => {
    try {
      await api.saveOutfit({
        name: outfit.name || 'Saved Look',
        item_ids: outfit.items.map((i) => i.id),
        occasion,
        notes: outfit.reason,
      });
      setSavedSet((prev) => new Set([...prev, outfit.id]));
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (closetCount < 2) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.title}>Suggested for you</Text>
          <TouchableOpacity onPress={() => router.push('/settings')}>
            <Text style={styles.settingsIcon}>⚙</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>👋</Text>
          <Text style={styles.emptyTitle}>Welcome to FitFinder</Text>
          <Text style={styles.emptyText}>
            Add at least a couple of clothing items to start getting outfit suggestions.
          </Text>
          <TouchableOpacity
            style={styles.cta}
            onPress={() => router.push('/add-item')}
          >
            <Text style={styles.ctaText}>+ Add your first item</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Suggested for you</Text>
          <Text style={styles.subtitle}>{closetCount} items in your closet</Text>
        </View>
        <TouchableOpacity onPress={() => router.push('/settings')}>
          <Text style={styles.settingsIcon}>⚙</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        {/* Filters */}
        <Text style={styles.sectionLabel}>Occasion</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {OCCASIONS.map((o) => (
            <TouchableOpacity
              key={o}
              onPress={() => setOccasion(o)}
              style={[styles.chip, occasion === o && styles.chipActive]}
            >
              <Text style={[styles.chipText, occasion === o && styles.chipTextActive]}>{o}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.sectionLabel}>Season</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {SEASONS.map((s) => (
            <TouchableOpacity
              key={s}
              onPress={() => setSeason(s)}
              style={[styles.chip, season === s && styles.chipActive]}
            >
              <Text style={[styles.chipText, season === s && styles.chipTextActive]}>{s}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Outfit cards */}
        <View style={{ marginTop: spacing.md }}>
          {outfits.length === 0 ? (
            <View style={styles.emptyOutfits}>
              <Text style={styles.emptyText}>
                No outfits could be generated for this filter. Try adding more variety to your closet.
              </Text>
            </View>
          ) : (
            outfits.map((outfit) => (
              <OutfitCard
                key={outfit.id}
                outfit={outfit}
                saved={savedSet.has(outfit.id)}
                onLike={() => handleLike(outfit)}
                onDislike={() => handleDislike(outfit)}
                onSave={() => handleSave(outfit)}
              />
            ))
          )}
        </View>

        {/* Purchase suggestions */}
        {purchaseSuggestions.length > 0 && (
          <View style={styles.suggestionsSection}>
            <Text style={styles.sectionTitle}>Pieces to consider</Text>
            <Text style={styles.sectionSub}>
              Add these to unlock more outfit combinations
            </Text>
            {purchaseSuggestions.map((s, i) => (
              <View key={i} style={styles.suggestionCard}>
                <View style={styles.suggestionRow}>
                  <View style={styles.suggestionLeft}>
                    <Text style={styles.suggestionTitle}>
                      {s.color ? `${s.color} ` : ''}{s.sub_category}
                    </Text>
                    <Text style={styles.suggestionMeta}>{s.category}</Text>
                  </View>
                  {s.potential_outfits > 0 && (
                    <View style={styles.potentialPill}>
                      <Text style={styles.potentialText}>+{s.potential_outfits}</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.suggestionReason}>{s.reason}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', padding: spacing.lg, paddingBottom: spacing.sm },
  title: { fontSize: 28, fontWeight: '700', color: colors.text, letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  settingsIcon: { fontSize: 22, color: colors.textMuted },
  scrollContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  sectionLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: spacing.md, marginBottom: spacing.sm },
  chipRow: { gap: spacing.sm, paddingVertical: 4 },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 2, borderRadius: radius.full, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, marginRight: spacing.sm },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, color: colors.textMuted, fontWeight: '500', textTransform: 'capitalize' },
  chipTextActive: { color: '#fff' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  emptyEmoji: { fontSize: 48, marginBottom: spacing.md },
  emptyTitle: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  emptyText: { fontSize: 15, color: colors.textMuted, textAlign: 'center', lineHeight: 22, maxWidth: 320 },
  cta: { marginTop: spacing.lg, backgroundColor: colors.primary, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.md },
  ctaText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  emptyOutfits: { padding: spacing.xl, alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  suggestionsSection: { marginTop: spacing.xl },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
  sectionSub: { fontSize: 13, color: colors.textMuted, marginBottom: spacing.md, marginTop: 2 },
  suggestionCard: { backgroundColor: colors.surface, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm },
  suggestionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  suggestionLeft: { flex: 1 },
  suggestionTitle: { fontSize: 15, fontWeight: '600', color: colors.text, textTransform: 'capitalize' },
  suggestionMeta: { fontSize: 12, color: colors.textMuted, textTransform: 'capitalize' },
  potentialPill: { backgroundColor: colors.accentSoft, paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.full },
  potentialText: { fontSize: 12, fontWeight: '700', color: colors.accent },
  suggestionReason: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
});
