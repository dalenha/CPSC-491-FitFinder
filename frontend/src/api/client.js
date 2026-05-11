// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: client.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Default API base URL, overridable from in-app settings
const DEFAULT_API_BASE = Platform.select({
  web: 'http://localhost:3001',
  default: 'http://localhost:3001',
});

let currentApiBase = DEFAULT_API_BASE;
let currentToken = null;

// Load saved API base and token from storage
export async function loadConfig() {
  try {
    const savedBase = await AsyncStorage.getItem('api_base');
    if (savedBase) currentApiBase = savedBase;
    const savedToken = await AsyncStorage.getItem('auth_token');
    if (savedToken) currentToken = savedToken;
  } catch {}
}

export async function setApiBase(base) {
  currentApiBase = base;
  await AsyncStorage.setItem('api_base', base);
}

export function getApiBase() {
  return currentApiBase;
}

// Persist auth token to storage
export async function setAuthToken(token) {
  currentToken = token;
  if (token) await AsyncStorage.setItem('auth_token', token);
  else await AsyncStorage.removeItem('auth_token');
}

export async function getAuthToken() {
  if (currentToken) return currentToken;
  const t = await AsyncStorage.getItem('auth_token');
  currentToken = t;
  return t;
}

// Generic authenticated HTTP request helper
async function request(method, path, body, isFormData = false) {
  const token = await getAuthToken();
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!isFormData && body) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${currentApiBase}${path}`, {
    method,
    headers,
    body: isFormData ? body : body ? JSON.stringify(body) : undefined,
  });

  let data;
  try { data = await res.json(); } catch { data = null; }

  if (!res.ok) {
    const err = new Error((data && data.error) || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request('GET', '/api/health'),

  signup: (email, password, name) => request('POST', '/api/auth/signup', { email, password, name }),
  login: (email, password) => request('POST', '/api/auth/login', { email, password }),
  demoLogin: () => request('POST', '/api/auth/demo'),

  listClothes: (filters = {}) => {
    const qs = new URLSearchParams(filters).toString();
    return request('GET', `/api/clothes${qs ? '?' + qs : ''}`);
  },
  getClothing: (id) => request('GET', `/api/clothes/${id}`),
  uploadClothing: async (formData) => request('POST', '/api/clothes', formData, true),
  updateClothing: (id, body) => request('PUT', `/api/clothes/${id}`, body),
  wearClothing: (id) => request('POST', `/api/clothes/${id}/wear`),
  deleteClothing: (id) => request('DELETE', `/api/clothes/${id}`),

  generateOutfits: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request('GET', `/api/outfits/generate${qs ? '?' + qs : ''}`);
  },
  savedOutfits: () => request('GET', '/api/outfits/saved'),
  saveOutfit: (body) => request('POST', '/api/outfits', body),
  deleteOutfit: (id) => request('DELETE', `/api/outfits/${id}`),
  feedback: (body) => request('POST', '/api/outfits/feedback', body),
  purchaseSuggestions: () => request('GET', '/api/outfits/suggestions/purchases'),
  getProfile: () => request('GET', '/api/outfits/profile'),

  listTrends: () => request('GET', '/api/trends'),
  getTrend: (id) => request('GET', `/api/trends/${id}`),
  searchTrends: (kw) => request('GET', `/api/trends/search/${encodeURIComponent(kw)}`),
};

// Build full image URL from a relative path
export function imageUrl(relPath) {
  if (!relPath) return null;
  if (relPath.startsWith('http')) return relPath;
  return `${currentApiBase}/${relPath.replace(/^\//, '')}`;
}
