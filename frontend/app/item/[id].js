// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: [id].js
import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Image, TouchableOpacity,
  ActivityIndicator, Alert, TextInput, Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, imageUrl } from '../../src/api/client';
import { colors, spacing, radius } from '../../src/theme';

const CATEGORIES = ['top', 'bottom', 'outerwear', 'shoes', 'accessory', 'dress'];
const SEASONS = ['all', 'spring', 'summer', 'fall', 'winter'];
const FORMALITIES = ['casual', 'business-casual', 'formal'];

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [color, setColor] = useState('');
  const [season, setSeason] = useState('');
  const [formality, setFormality] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const it = await api.getClothing(id);
        setItem(it);
        setName(it.name || '');
        setCategory(it.category || '');
        setColor(it.color || '');
        setSeason(it.season || '');
        setFormality(it.formality || '');
      } catch (err) {
        Alert.alert('Error', err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  // Increment worn count and refresh item data
  const handleWear = async () => {
    try {
      await api.wearClothing(id);
      const updated = await api.getClothing(id);
      setItem(updated);
      Alert.alert('Logged', 'Marked as worn today');
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  // Save edited fields back to the API
  const handleSave = async () => {
    try {
      const updated = await api.updateClothing(id, { name, category, color, season, formality });
      setItem(updated);
      setEditing(false);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  // Confirm then delete item and go back
  const handleDelete = () => {
    const doDelete = async () => {
      try {
        await api.deleteClothing(id);
        router.back();
      } catch (err) {
        Alert.alert('Error', err.message);
      }
    };
    if (Platform.OS === 'web') {
      if (confirm('Delete this item?')) doDelete();
    } else {
      Alert.alert('Delete item?', 'This cannot be undone.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: doDelete },
      ]);
    }
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!item) {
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
        <TouchableOpacity onPress={() => editing ? handleSave() : setEditing(true)}>
          <Text style={styles.headerBtn}>{editing ? 'Save' : 'Edit'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {item.image_path && (
          <Image source={{ uri: imageUrl(item.image_path) }} style={styles.image} />
        )}

        {editing ? (
          <View style={styles.editForm}>
            <Text style={styles.label}>Name</Text>
            <TextInput value={name} onChangeText={setName} style={styles.input} placeholderTextColor={colors.textLight} />

            <Text style={styles.label}>Category</Text>
            <View style={styles.chipGrid}>
              {CATEGORIES.map((c) => (
                <TouchableOpacity key={c} onPress={() => setCategory(c)} style={[styles.chip, category === c && styles.chipActive]}>
                  <Text style={[styles.chipText, category === c && styles.chipTextActive]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Color</Text>
            <TextInput value={color} onChangeText={setColor} style={styles.input} placeholderTextColor={colors.textLight} />

            <Text style={styles.label}>Season</Text>
            <View style={styles.chipGrid}>
              {SEASONS.map((s) => (
                <TouchableOpacity key={s} onPress={() => setSeason(s)} style={[styles.chip, season === s && styles.chipActive]}>
                  <Text style={[styles.chipText, season === s && styles.chipTextActive]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Formality</Text>
            <View style={styles.chipGrid}>
              {FORMALITIES.map((f) => (
                <TouchableOpacity key={f} onPress={() => setFormality(f)} style={[styles.chip, formality === f && styles.chipActive]}>
                  <Text style={[styles.chipText, formality === f && styles.chipTextActive]}>{f}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : (
          <View style={styles.details}>
            <Text style={styles.itemName}>{item.name || 'Untitled'}</Text>
            <View style={styles.metaRow}>
              {item.category && <View style={styles.metaPill}><Text style={styles.metaText}>{item.category}</Text></View>}
              {item.sub_category && <View style={styles.metaPill}><Text style={styles.metaText}>{item.sub_category}</Text></View>}
              {item.color && <View style={styles.metaPill}><Text style={styles.metaText}>{item.color}</Text></View>}
              {item.season && item.season !== 'all' && <View style={styles.metaPill}><Text style={styles.metaText}>{item.season}</Text></View>}
              {item.formality && <View style={styles.metaPill}><Text style={styles.metaText}>{item.formality}</Text></View>}
              {item.pattern && item.pattern !== 'solid' && <View style={styles.metaPill}><Text style={styles.metaText}>{item.pattern}</Text></View>}
            </View>

            <View style={styles.statsRow}>
              <View style={styles.stat}>
                <Text style={styles.statValue}>{item.times_worn || 0}</Text>
                <Text style={styles.statLabel}>times worn</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statValue}>{item.last_worn ? new Date(item.last_worn).toLocaleDateString() : '—'}</Text>
                <Text style={styles.statLabel}>last worn</Text>
              </View>
            </View>

            <TouchableOpacity onPress={handleWear} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Mark as worn today</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
              <Text style={styles.deleteBtnText}>Delete item</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerBtn: { fontSize: 16, color: colors.text, fontWeight: '500' },
  scroll: { paddingBottom: spacing.xl },
  image: { width: '100%', aspectRatio: 1, backgroundColor: colors.surfaceAlt },
  details: { padding: spacing.lg },
  itemName: { fontSize: 26, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.lg },
  metaPill: { backgroundColor: colors.surfaceAlt, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.full, marginRight: 4, marginBottom: 4 },
  metaText: { fontSize: 12, color: colors.textMuted, fontWeight: '500', textTransform: 'capitalize' },
  statsRow: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.lg },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '700', color: colors.text },
  statLabel: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  primaryBtn: { backgroundColor: colors.primary, padding: spacing.md, borderRadius: radius.md, alignItems: 'center', marginBottom: spacing.sm },
  primaryBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  deleteBtn: { padding: spacing.md, alignItems: 'center' },
  deleteBtnText: { color: colors.danger, fontWeight: '500', fontSize: 14 },
  editForm: { padding: spacing.lg },
  label: { fontSize: 13, fontWeight: '600', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: spacing.md, marginBottom: spacing.sm },
  input: { backgroundColor: colors.surface, padding: spacing.md, borderRadius: radius.md, fontSize: 15, color: colors.text, borderWidth: 1, borderColor: colors.border },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 2, borderRadius: radius.full, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, marginRight: 6, marginBottom: 6 },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, color: colors.textMuted, fontWeight: '500', textTransform: 'capitalize' },
  chipTextActive: { color: '#fff' },
});
