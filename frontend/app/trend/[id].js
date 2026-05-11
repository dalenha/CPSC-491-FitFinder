// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: [id].js
import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../src/api/client';
import { colors, spacing, radius } from '../../src/theme';

export default function TrendDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [trend, setTrend] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const t = await api.getTrend(id);
        setTrend(t);
      } catch (err) {
        Alert.alert('Error', err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  // Submit like or dislike feedback for this trend
  const handleFeedback = async (rating) => {
    try {
      await api.feedback({ target_type: 'trend', target_id: id, rating });
      Alert.alert(rating > 0 ? '✓ Saved' : '✓ Got it', rating > 0 ? "We'll show more like this" : "We'll show less like this");
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  if (loading) {
    return <View style={styles.loading}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }
  if (!trend) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Text>Not found</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.headerBtn}>← Back</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>{trend.name}</Text>
        <Text style={styles.description}>{trend.description}</Text>

        <Text style={styles.sectionTitle}>Color Palette</Text>
        <View style={styles.paletteRow}>
          {trend.palette.map((c, i) => (
            <View key={i} style={styles.swatchWrap}>
              <View style={[styles.swatch, { backgroundColor: c }]} />
              <Text style={styles.swatchLabel}>{c}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Defining Keywords</Text>
        <View style={styles.tagsRow}>
          {trend.keywords.map((kw) => (
            <View key={kw} style={styles.tag}>
              <Text style={styles.tagText}>{kw}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Suggested Pieces</Text>
        <View style={styles.pieces}>
          {trend.suggested_pieces.map((p, i) => (
            <View key={i} style={styles.pieceCard}>
              <Text style={styles.pieceText}>{p}</Text>
            </View>
          ))}
        </View>

        <View style={styles.feedback}>
          <Text style={styles.feedbackPrompt}>Is this your style?</Text>
          <View style={styles.feedbackButtons}>
            <TouchableOpacity style={[styles.fbBtn, { backgroundColor: colors.surfaceAlt }]} onPress={() => handleFeedback(-1)}>
              <Text style={styles.fbBtnText}>👎 Not for me</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.fbBtn, { backgroundColor: colors.primary }]} onPress={() => handleFeedback(1)}>
              <Text style={[styles.fbBtnText, { color: '#fff' }]}>👍 Love it</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  header: { flexDirection: 'row', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerBtn: { fontSize: 16, color: colors.text, fontWeight: '500' },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl },
  title: { fontSize: 32, fontWeight: '700', color: colors.text, letterSpacing: -0.5, marginBottom: spacing.sm },
  description: { fontSize: 16, color: colors.textMuted, lineHeight: 24, marginBottom: spacing.lg },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.text, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: spacing.lg, marginBottom: spacing.sm },
  paletteRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  swatchWrap: { alignItems: 'center', marginRight: spacing.md, marginBottom: spacing.sm },
  swatch: { width: 56, height: 56, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  swatchLabel: { fontSize: 11, color: colors.textMuted, marginTop: 4 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  tag: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.full, marginRight: 6, marginBottom: 6 },
  tagText: { fontSize: 13, color: colors.text, fontWeight: '500' },
  pieces: { gap: spacing.sm },
  pieceCard: { backgroundColor: colors.surface, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm },
  pieceText: { fontSize: 15, color: colors.text, textTransform: 'capitalize' },
  feedback: { marginTop: spacing.xl, padding: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  feedbackPrompt: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: spacing.md, textAlign: 'center' },
  feedbackButtons: { flexDirection: 'row', gap: spacing.sm },
  fbBtn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center', marginRight: spacing.sm },
  fbBtnText: { fontSize: 15, fontWeight: '600', color: colors.text },
});
