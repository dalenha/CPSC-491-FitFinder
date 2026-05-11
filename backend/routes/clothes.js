// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: clothes.js
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');
const { analyzeClothingImage } = require('../services/vision');

const router = express.Router();

// Configure multer to save uploads with unique filenames
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'uploads')),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${unique}${path.extname(file.originalname) || '.jpg'}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\//.test(file.mimetype)) cb(null, true);
    else cb(new Error('Only images are allowed'));
  },
});

router.use(authMiddleware);

// List user's clothes with optional filters
router.get('/', (req, res) => {
  const { category, season, formality } = req.query;
  let sql = 'SELECT * FROM clothes WHERE user_id = ?';
  const params = [req.userId];

  if (category) {
    sql += ' AND category = ?';
    params.push(category);
  }
  if (season) {
    sql += ' AND (season = ? OR season = ?)';
    params.push(season, 'all');
  }
  if (formality) {
    sql += ' AND formality = ?';
    params.push(formality);
  }

  sql += ' ORDER BY created_at DESC';
  const rows = db.prepare(sql).all(...params);
  rows.forEach((r) => {
    try { r.tags = JSON.parse(r.tags || '[]'); } catch { r.tags = []; }
  });
  res.json(rows);
});

// Get a single clothing item by ID
router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM clothes WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!row) return res.status(404).json({ error: 'Not found' });
  try { row.tags = JSON.parse(row.tags || '[]'); } catch { row.tags = []; }
  res.json(row);
});

// Upload a new clothing item, optionally auto-analyzing with AI
router.post('/', upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Image required' });
  }

  const imagePath = `uploads/${req.file.filename}`;
  let metadata = {
    name: req.body.name || null,
    category: req.body.category || null,
    sub_category: req.body.sub_category || null,
    color: req.body.color || null,
    color_hex: req.body.color_hex || null,
    pattern: req.body.pattern || 'solid',
    season: req.body.season || 'all',
    formality: req.body.formality || 'casual',
    tags: req.body.tags ? JSON.parse(req.body.tags) : [],
  };

  // Run AI vision analysis if requested
  if (req.body.auto_analyze === 'true') {
    const ai = await analyzeClothingImage(imagePath);
    if (ai) {
      metadata = {
        name: metadata.name || ai.name,
        category: metadata.category || ai.category,
        sub_category: metadata.sub_category || ai.sub_category,
        color: metadata.color || ai.color,
        color_hex: metadata.color_hex || ai.color_hex,
        pattern: metadata.pattern || ai.pattern,
        season: metadata.season || ai.season,
        formality: metadata.formality || ai.formality,
        tags: metadata.tags.length ? metadata.tags : ai.tags || [],
      };
    }
  }

  const result = db
    .prepare(
      `INSERT INTO clothes (user_id, name, image_path, category, sub_category, color, color_hex, pattern, season, formality, tags)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.userId,
      metadata.name || 'Untitled',
      imagePath,
      metadata.category || 'top',
      metadata.sub_category,
      metadata.color,
      metadata.color_hex,
      metadata.pattern,
      metadata.season,
      metadata.formality,
      JSON.stringify(metadata.tags)
    );

  const item = db.prepare('SELECT * FROM clothes WHERE id = ?').get(result.lastInsertRowid);
  try { item.tags = JSON.parse(item.tags || '[]'); } catch { item.tags = []; }
  res.json(item);
});

// Update metadata fields for a clothing item
router.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM clothes WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!existing) return res.status(404).json({ error: 'Not found' });

  const fields = ['name', 'category', 'sub_category', 'color', 'color_hex', 'pattern', 'season', 'formality'];
  const updates = [];
  const values = [];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) {
      updates.push(`${f} = ?`);
      values.push(req.body[f]);
    }
  });
  if (req.body.tags !== undefined) {
    updates.push('tags = ?');
    values.push(JSON.stringify(req.body.tags));
  }

  if (updates.length) {
    values.push(req.params.id, req.userId);
    db.prepare(`UPDATE clothes SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`).run(...values);
  }

  const updated = db.prepare('SELECT * FROM clothes WHERE id = ?').get(req.params.id);
  try { updated.tags = JSON.parse(updated.tags || '[]'); } catch { updated.tags = []; }
  res.json(updated);
});

// Increment worn count and update last worn date
router.post('/:id/wear', (req, res) => {
  db.prepare(
    'UPDATE clothes SET times_worn = times_worn + 1, last_worn = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?'
  ).run(req.params.id, req.userId);
  res.json({ ok: true });
});

// Delete a clothing item and its image file
router.delete('/:id', (req, res) => {
  const item = db.prepare('SELECT * FROM clothes WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!item) return res.status(404).json({ error: 'Not found' });

  try {
    const filePath = path.join(__dirname, '..', item.image_path);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch (err) {
    console.error('Failed to delete image file:', err);
  }

  db.prepare('DELETE FROM clothes WHERE id = ? AND user_id = ?').run(req.params.id, req.userId);
  res.json({ ok: true });
});

module.exports = router;
