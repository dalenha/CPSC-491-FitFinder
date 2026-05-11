// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: auth.js
const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { signToken } = require('../middleware/auth');

const router = express.Router();

// Register a new user account
router.post('/signup', (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  try {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const hash = bcrypt.hashSync(password, 10);
    const result = db
      .prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)')
      .run(email, hash, name || email.split('@')[0]);

    const userId = result.lastInsertRowid;
    db.prepare(
      'INSERT INTO style_profile (user_id, color_prefs, category_prefs, formality_prefs, pattern_prefs) VALUES (?, ?, ?, ?, ?)'
    ).run(userId, '{}', '{}', '{}', '{}');

    const token = signToken(userId);
    res.json({ token, user: { id: userId, email, name: name || email.split('@')[0] } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to sign up' });
  }
});

// Log in with email and password
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = signToken(user.id);
  res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
});

// Log in as demo user, creating one if needed
router.post('/demo', (req, res) => {
  const demoEmail = 'demo@fitfinder.app';
  let user = db.prepare('SELECT * FROM users WHERE email = ?').get(demoEmail);

  if (!user) {
    const hash = bcrypt.hashSync('demo1234', 10);
    const result = db
      .prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)')
      .run(demoEmail, hash, 'Demo User');
    const userId = result.lastInsertRowid;
    db.prepare(
      'INSERT INTO style_profile (user_id, color_prefs, category_prefs, formality_prefs, pattern_prefs) VALUES (?, ?, ?, ?, ?)'
    ).run(userId, '{}', '{}', '{}', '{}');
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  }

  const token = signToken(user.id);
  res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
});

module.exports = router;
