// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: trends.js
const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// Hand-curated aesthetic trend definitions
const TRENDS = [
  {
    id: 'minimalist',
    name: 'Minimalist',
    description: 'Clean lines, neutral palette, intentional simplicity',
    palette: ['#FFFFFF', '#000000', '#A8A29E', '#D6D3D1'],
    keywords: ['neutral', 'oversized', 'clean', 'monochrome'],
    suggested_pieces: ['white tee', 'black trousers', 'beige trench coat', 'white sneakers'],
  },
  {
    id: 'streetwear',
    name: 'Streetwear',
    description: 'Bold, casual, sneaker-forward urban style',
    palette: ['#000000', '#EF4444', '#FFFFFF', '#1E40AF'],
    keywords: ['hoodie', 'oversized', 'graphic', 'cargo'],
    suggested_pieces: ['graphic tee', 'cargo pants', 'oversized hoodie', 'dunks'],
  },
  {
    id: 'cottagecore',
    name: 'Cottagecore',
    description: 'Soft, romantic, nature-inspired',
    palette: ['#FCE7F3', '#FEF3C7', '#D1FAE5', '#FFFFFF'],
    keywords: ['floral', 'lace', 'flowy', 'pastoral'],
    suggested_pieces: ['floral midi dress', 'cardigan', 'mary janes', 'wicker bag'],
  },
  {
    id: 'darkacademia',
    name: 'Dark Academia',
    description: 'Tweed, plaid, library-coded sophistication',
    palette: ['#3F2417', '#78716C', '#1C1917', '#A16207'],
    keywords: ['tweed', 'oxford', 'plaid', 'loafers'],
    suggested_pieces: ['blazer', 'oxford shirt', 'plaid skirt or trousers', 'loafers'],
  },
  {
    id: 'y2k',
    name: 'Y2K',
    description: 'Low-rise, metallic, early-2000s revival',
    palette: ['#EC4899', '#A78BFA', '#22D3EE', '#FACC15'],
    keywords: ['low-rise', 'baby tee', 'metallic', 'cargo'],
    suggested_pieces: ['baby tee', 'low-rise jeans', 'tinted sunglasses', 'platform sneakers'],
  },
  {
    id: 'oldmoney',
    name: 'Old Money',
    description: 'Quiet luxury, polo shirts, country-club coded',
    palette: ['#FFFFFF', '#1E3A8A', '#92400E', '#F5F5DC'],
    keywords: ['polo', 'cashmere', 'tailored', 'pleated'],
    suggested_pieces: ['polo shirt', 'pleated trousers', 'cashmere sweater', 'penny loafers'],
  },
  {
    id: 'techwear',
    name: 'Techwear',
    description: 'Functional, monochrome, urban-utility',
    palette: ['#000000', '#374151', '#111827', '#1F2937'],
    keywords: ['utility', 'cargo', 'matte', 'modular'],
    suggested_pieces: ['shell jacket', 'tapered cargo', 'tactical sneakers', 'sling bag'],
  },
  {
    id: 'preppy',
    name: 'Preppy',
    description: 'Striped, nautical, collegiate',
    palette: ['#1E40AF', '#FFFFFF', '#DC2626', '#FACC15'],
    keywords: ['stripe', 'collar', 'sweater', 'pleated'],
    suggested_pieces: ['polo shirt', 'pleated skirt or chinos', 'crew sweater', 'boat shoes'],
  },
];

// List all trends scored against user's wardrobe
router.get('/', (req, res) => {
  const userId = req.userId;
  const items = db.prepare('SELECT * FROM clothes WHERE user_id = ?').all(userId);

  const enriched = TRENDS.map((trend) => {
    // Count how many wardrobe items match this trend's keywords
    const matchedItems = items.filter((item) => {
      const tags = (() => { try { return JSON.parse(item.tags || '[]'); } catch { return []; } })();
      const blob = `${item.name || ''} ${item.sub_category || ''} ${tags.join(' ')}`.toLowerCase();
      return trend.keywords.some((kw) => blob.includes(kw));
    });
    const matchScore = items.length === 0 ? 0 : Math.min(1, matchedItems.length / 4);
    return {
      ...trend,
      match_score: matchScore,
      matched_count: matchedItems.length,
    };
  });

  enriched.sort((a, b) => b.match_score - a.match_score);
  res.json(enriched);
});

// Get a single trend by ID
router.get('/:id', (req, res) => {
  const trend = TRENDS.find((t) => t.id === req.params.id);
  if (!trend) return res.status(404).json({ error: 'Not found' });
  res.json(trend);
});

// Search trends by keyword
router.get('/search/:keyword', (req, res) => {
  const kw = req.params.keyword.toLowerCase();
  const matches = TRENDS.filter((t) => {
    return (
      t.name.toLowerCase().includes(kw) ||
      t.description.toLowerCase().includes(kw) ||
      t.keywords.some((k) => k.includes(kw))
    );
  });
  res.json(matches);
});

module.exports = router;
