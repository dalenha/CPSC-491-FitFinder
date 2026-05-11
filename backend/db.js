// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: db.js
const Database = require('better-sqlite3');
const path = require('path');

// Open SQLite database file
const db = new Database(path.join(__dirname, 'fitfinder.db'));
db.pragma('journal_mode = WAL');

// Create users table if not exists
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )
`);

// Create clothes table for the digital closet
db.exec(`
  CREATE TABLE IF NOT EXISTS clothes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT,
    image_path TEXT NOT NULL,
    category TEXT,
    sub_category TEXT,
    color TEXT,
    color_hex TEXT,
    pattern TEXT,
    season TEXT,
    formality TEXT,
    tags TEXT,
    times_worn INTEGER DEFAULT 0,
    last_worn TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )
`);

// Create outfits table for saved/generated outfits
db.exec(`
  CREATE TABLE IF NOT EXISTS outfits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT,
    item_ids TEXT NOT NULL,
    occasion TEXT,
    notes TEXT,
    is_favorite INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )
`);

// Create feedback table to learn from user reactions
db.exec(`
  CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    rating INTEGER NOT NULL,
    note TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )
`);

// Create style profile table for learned preferences
db.exec(`
  CREATE TABLE IF NOT EXISTS style_profile (
    user_id INTEGER PRIMARY KEY,
    color_prefs TEXT,
    category_prefs TEXT,
    formality_prefs TEXT,
    pattern_prefs TEXT,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )
`);

console.log('Database initialized');

module.exports = db;
