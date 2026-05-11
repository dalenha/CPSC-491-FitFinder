// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: OutfitCard.js
import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { colors, spacing, radius } from '../theme';
import { imageUrl } from '../api/client';

// Renders an outfit with its items and like/save actions
export default function OutfitCard({ outfit, onLike, onDislike, onSave, saved = false }) {
  const items = outfit.items || [];

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.title}>{outfit.name || 'Suggested Look'}</Text>
          {outfit.reason ? <Text style={styles.subtitle}>{outfit.reason}</Text> : null}
        </View>
        {typeof outfit.score === 'number' && (
          <View style={styles.scorePill}>
            <Text style={styles.scoreText}>{Math.round(outfit.score * 100)}</Text>
          </View>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.itemsRow}>
        {items.map((item) => (
          <View key={item.id} style={styles.itemTile}>
            {item.image_path ? (
              <Image source={{ uri: imageUrl(item.image_path) }} style={styles.itemImage} />
            ) : (
              <View style={[styles.itemImage, styles.itemImagePlaceholder]} />
            )}
            <Text style={styles.itemName} numberOfLines={1}>{item.name || item.sub_category || 'Item'}</Text>
            <Text style={styles.itemMeta} numberOfLines={1}>{item.color}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.actions}>
        {onDislike && (
          <TouchableOpacity onPress={onDislike} style={[styles.actionBtn, styles.dislikeBtn]}>
            <Text style={styles.actionText}>👎</Text>
          </TouchableOpacity>
        )}
        {onSave && (
          <TouchableOpacity onPress={onSave} style={[styles.actionBtn, styles.saveBtn]}>
            <Text style={styles.actionText}>{saved ? '✓ Saved' : '💾 Save'}</Text>
          </TouchableOpacity>
        )}
        {onLike && (
          <TouchableOpacity onPress={onLike} style={[styles.actionBtn, styles.likeBtn]}>
            <Text style={styles.actionText}>👍</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.md },
  headerLeft: { flex: 1 },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  scorePill: {
    backgroundColor: colors.accentSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  scoreText: { fontSize: 12, fontWeight: '700', color: colors.accent },
  itemsRow: { gap: spacing.sm, paddingVertical: spacing.xs },
  itemTile: { width: 100, marginRight: spacing.sm },
  itemImage: {
    width: 100,
    height: 120,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
  },
  itemImagePlaceholder: { borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed' },
  itemName: { fontSize: 12, fontWeight: '500', marginTop: 4, color: colors.text },
  itemMeta: { fontSize: 11, color: colors.textMuted },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.md, gap: spacing.sm },
  actionBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  likeBtn: { backgroundColor: colors.surfaceAlt },
  dislikeBtn: { backgroundColor: colors.surfaceAlt },
  saveBtn: { backgroundColor: colors.surfaceAlt },
  actionText: { fontSize: 14, fontWeight: '600', color: colors.text },
});
