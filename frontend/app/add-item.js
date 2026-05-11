// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: add-item.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Image, Alert, ActivityIndicator, Platform, KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { api, getApiBase, getAuthToken } from '../src/api/client';
import { colors, spacing, radius } from '../src/theme';

const CATEGORIES = ['top', 'bottom', 'outerwear', 'shoes', 'accessory', 'dress'];
const SEASONS = ['all', 'spring', 'summer', 'fall', 'winter'];
const FORMALITIES = ['casual', 'business-casual', 'formal'];
const PATTERNS = ['solid', 'striped', 'plaid', 'floral', 'graphic', 'other'];
const COMMON_COLORS = ['black', 'white', 'gray', 'navy', 'blue', 'red', 'green', 'beige', 'brown', 'tan', 'pink', 'yellow', 'purple', 'orange'];

export default function AddItemScreen() {
  const router = useRouter();
  const [imageUri, setImageUri] = useState(null);
  const [imageBlob, setImageBlob] = useState(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('top');
  const [subCategory, setSubCategory] = useState('');
  const [color, setColor] = useState('');
  const [pattern, setPattern] = useState('solid');
  const [season, setSeason] = useState('all');
  const [formality, setFormality] = useState('casual');
  const [autoAnalyze, setAutoAnalyze] = useState(false);
  const [visionEnabled, setVisionEnabled] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    api.health().then((h) => setVisionEnabled(!!h.vision_enabled)).catch(() => {});
  }, []);

  // Open photo library and set selected image
  const pickFromLibrary = async () => {
    if (Platform.OS !== 'web') {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission needed', 'Please grant photo library access');
        return;
      }
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: false,
    });
    if (!result.canceled && result.assets && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      if (Platform.OS === 'web') {
        // For web, fetch the blob
        const resp = await fetch(result.assets[0].uri);
        const blob = await resp.blob();
        setImageBlob(blob);
      }
    }
  };

  // Open camera and capture a new photo
  const takePhoto = async () => {
    if (Platform.OS === 'web') {
      Alert.alert('Not supported', 'Camera capture is not available on web. Please use "Choose from photos."');
      return;
    }
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Please grant camera access');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
    });
    if (!result.canceled && result.assets && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  // Build form data and upload clothing item to API
  const handleSubmit = async () => {
    if (!imageUri) {
      Alert.alert('Add photo', 'Please add a photo first');
      return;
    }
    setSubmitting(true);
    if (autoAnalyze) setAnalyzing(true);

    try {
      const formData = new FormData();

      if (Platform.OS === 'web') {
        if (imageBlob) {
          formData.append('image', imageBlob, 'item.jpg');
        } else {
          const resp = await fetch(imageUri);
          const blob = await resp.blob();
          formData.append('image', blob, 'item.jpg');
        }
      } else {
        const filename = imageUri.split('/').pop() || 'item.jpg';
        const ext = (filename.match(/\.(\w+)$/) || [])[1] || 'jpg';
        formData.append('image', {
          uri: imageUri,
          name: filename,
          type: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
        });
      }

      if (name) formData.append('name', name);
      formData.append('category', category);
      if (subCategory) formData.append('sub_category', subCategory);
      if (color) formData.append('color', color);
      formData.append('pattern', pattern);
      formData.append('season', season);
      formData.append('formality', formality);
      if (autoAnalyze) formData.append('auto_analyze', 'true');

      // Use raw fetch because react-native FormData needs token manually
      const token = await getAuthToken();
      const res = await fetch(`${getApiBase()}/api/clothes`, {
        method: 'POST',
        headers: {
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      router.back();
    } catch (err) {
      Alert.alert('Upload failed', err.message);
    } finally {
      setSubmitting(false);
      setAnalyzing(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.cancel}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Add Item</Text>
          <TouchableOpacity onPress={handleSubmit} disabled={submitting}>
            <Text style={[styles.save, submitting && styles.saveDisabled]}>
              {submitting ? 'Saving...' : 'Save'}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Image picker */}
          <View style={styles.imageSection}>
            {imageUri ? (
              <View>
                <Image source={{ uri: imageUri }} style={styles.preview} />
                <TouchableOpacity onPress={() => setImageUri(null)} style={styles.removeImage}>
                  <Text style={styles.removeImageText}>✕</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.placeholder}>
                <Text style={styles.placeholderEmoji}>📷</Text>
                <Text style={styles.placeholderText}>Add a photo of your item</Text>
              </View>
            )}
            <View style={styles.pickerButtons}>
              <TouchableOpacity onPress={pickFromLibrary} style={styles.pickerBtn}>
                <Text style={styles.pickerBtnText}>📁 Choose from photos</Text>
              </TouchableOpacity>
              {Platform.OS !== 'web' && (
                <TouchableOpacity onPress={takePhoto} style={styles.pickerBtn}>
                  <Text style={styles.pickerBtnText}>📸 Take photo</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Auto analyze toggle */}
          {visionEnabled && (
            <TouchableOpacity
              style={[styles.toggle, autoAnalyze && styles.toggleActive]}
              onPress={() => setAutoAnalyze(!autoAnalyze)}
            >
              <Text style={styles.toggleLabel}>
                ✨ Auto-detect details from photo
              </Text>
              <View style={[styles.checkbox, autoAnalyze && styles.checkboxActive]}>
                {autoAnalyze && <Text style={styles.checkmark}>✓</Text>}
              </View>
            </TouchableOpacity>
          )}
          {!visionEnabled && (
            <View style={styles.infoBox}>
              <Text style={styles.infoBoxText}>
                💡 Set OPENAI_API_KEY in backend/.env to enable automatic clothing detection.
              </Text>
            </View>
          )}

          {analyzing && (
            <View style={styles.analyzeBox}>
              <ActivityIndicator color={colors.accent} />
              <Text style={styles.analyzeText}>Analyzing image...</Text>
            </View>
          )}

          {/* Manual fields */}
          <Text style={styles.label}>Name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Black Leather Jacket"
            style={styles.input}
            placeholderTextColor={colors.textLight}
          />

          <Text style={styles.label}>Category</Text>
          <View style={styles.chipGrid}>
            {CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => setCategory(c)}
                style={[styles.chip, category === c && styles.chipActive]}
              >
                <Text style={[styles.chipText, category === c && styles.chipTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Sub-category</Text>
          <TextInput
            value={subCategory}
            onChangeText={setSubCategory}
            placeholder="e.g. t-shirt, jeans, sneakers"
            style={styles.input}
            placeholderTextColor={colors.textLight}
          />

          <Text style={styles.label}>Color</Text>
          <View style={styles.chipGrid}>
            {COMMON_COLORS.map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => setColor(c)}
                style={[styles.chip, color === c && styles.chipActive]}
              >
                <View style={[styles.colorDot, { backgroundColor: c }]} />
                <Text style={[styles.chipText, color === c && styles.chipTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Pattern</Text>
          <View style={styles.chipGrid}>
            {PATTERNS.map((p) => (
              <TouchableOpacity
                key={p}
                onPress={() => setPattern(p)}
                style={[styles.chip, pattern === p && styles.chipActive]}
              >
                <Text style={[styles.chipText, pattern === p && styles.chipTextActive]}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Season</Text>
          <View style={styles.chipGrid}>
            {SEASONS.map((s) => (
              <TouchableOpacity
                key={s}
                onPress={() => setSeason(s)}
                style={[styles.chip, season === s && styles.chipActive]}
              >
                <Text style={[styles.chipText, season === s && styles.chipTextActive]}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Formality</Text>
          <View style={styles.chipGrid}>
            {FORMALITIES.map((f) => (
              <TouchableOpacity
                key={f}
                onPress={() => setFormality(f)}
                style={[styles.chip, formality === f && styles.chipActive]}
              >
                <Text style={[styles.chipText, formality === f && styles.chipTextActive]}>{f}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ height: spacing.xl }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  cancel: { fontSize: 16, color: colors.textMuted },
  title: { fontSize: 17, fontWeight: '600', color: colors.text },
  save: { fontSize: 16, fontWeight: '600', color: colors.primary },
  saveDisabled: { color: colors.textLight },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl },
  imageSection: { marginBottom: spacing.lg },
  preview: { width: '100%', aspectRatio: 1, borderRadius: radius.lg, backgroundColor: colors.surfaceAlt },
  removeImage: { position: 'absolute', top: spacing.sm, right: spacing.sm, backgroundColor: 'rgba(0,0,0,0.6)', width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  removeImageText: { color: '#fff', fontSize: 16 },
  placeholder: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  placeholderEmoji: { fontSize: 48, marginBottom: spacing.sm },
  placeholderText: { fontSize: 14, color: colors.textMuted },
  pickerButtons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  pickerBtn: { flex: 1, padding: spacing.md, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center', marginRight: spacing.sm },
  pickerBtnText: { fontSize: 13, fontWeight: '500', color: colors.text },
  toggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  toggleActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  toggleLabel: { fontSize: 14, fontWeight: '500', color: colors.text },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  checkboxActive: { borderColor: colors.accent, backgroundColor: colors.accent },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: '700' },
  infoBox: { backgroundColor: colors.surfaceAlt, padding: spacing.md, borderRadius: radius.md, marginBottom: spacing.md },
  infoBoxText: { fontSize: 12, color: colors.textMuted, lineHeight: 18 },
  analyzeBox: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, backgroundColor: colors.accentSoft, borderRadius: radius.md, marginBottom: spacing.md },
  analyzeText: { fontSize: 14, color: colors.accent, fontWeight: '500', marginLeft: spacing.sm },
  label: { fontSize: 13, fontWeight: '600', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: spacing.md, marginBottom: spacing.sm },
  input: { backgroundColor: colors.surface, padding: spacing.md, borderRadius: radius.md, fontSize: 15, color: colors.text, borderWidth: 1, borderColor: colors.border },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 2, borderRadius: radius.full, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, marginRight: 6, marginBottom: 6 },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, color: colors.textMuted, fontWeight: '500', textTransform: 'capitalize' },
  chipTextActive: { color: '#fff' },
  colorDot: { width: 12, height: 12, borderRadius: 6, marginRight: 6, borderWidth: 1, borderColor: colors.border },
});
