// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: outfits.js
const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');
const { generateOutfits, updateProfileFromFeedback, suggestPurchases, getStyleProfile } = require('../services/outfitEngine');

const router = express.Router();
router.use(authMiddleware);

// Generate fresh outfit suggestions based on filters
router.get('/generate', (req, res) => {
  const { occasion, season, count } = req.query;
  const outfits = generateOutfits(req.userId, {
    occasion: occasion || 'any',
    season: season || 'any',
    count: parseInt(count) || 5,
  });
  res.json(outfits);
});

// List all saved outfits with their clothing items
router.get('/saved', (req, res) => {
  const rows = db.prepare('SELECT * FROM outfits WHERE user_id = ? ORDER BY created_at DESC').all(req.userId);
  const enriched = rows.map((o) => {
    const itemIds = JSON.parse(o.item_ids || '[]');
    const items = itemIds
      .map((id) => db.prepare('SELECT * FROM clothes WHERE id = ?').get(id))
      .filter(Boolean);
    items.forEach((it) => {
      try { it.tags = JSON.parse(it.tags || '[]'); } catch { it.tags = []; }
    });
    return { ...o, items };
  });
  res.json(enriched);
});

// Save an outfit by storing its item IDs
router.post('/', (req, res) => {
  const { name, item_ids, occasion, notes, is_favorite } = req.body;
  if (!Array.isArray(item_ids) || item_ids.length === 0) {
    return res.status(400).json({ error: 'item_ids required' });
  }
  const result = db
    .prepare(
      `INSERT INTO outfits (user_id, name, item_ids, occasion, notes, is_favorite)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(req.userId, name || 'Outfit', JSON.stringify(item_ids), occasion || null, notes || null, is_favorite ? 1 : 0);

  res.json({ id: result.lastInsertRowid });
});

// Delete a saved outfit by ID
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM outfits WHERE id = ? AND user_id = ?').run(req.params.id, req.userId);
  res.json({ ok: true });
});

// Record like/dislike feedback and update style profile
router.post('/feedback', (req, res) => {
  const { target_type, target_id, rating, note, items } = req.body;
  if (!target_type || rating === undefined) {
    return res.status(400).json({ error: 'target_type and rating required' });
  }

  db.prepare(
    'INSERT INTO feedback (user_id, target_type, target_id, rating, note) VALUES (?, ?, ?, ?, ?)'
  ).run(req.userId, target_type, String(target_id || ''), rating, note || null);

  if (Array.isArray(items)) {
    updateProfileFromFeedback(req.userId, items, rating);
  }

  res.json({ ok: true });
});

// Suggest items to purchase based on closet gaps
router.get('/suggestions/purchases', (req, res) => {
  const suggestions = suggestPurchases(req.userId);
  res.json(suggestions);
});

// Return the user's learned style profile
router.get('/profile', (req, res) => {
  res.json(getStyleProfile(req.userId));
});

module.exports = router;
