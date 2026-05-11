// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const authRoutes = require('./routes/auth');
const clothesRoutes = require('./routes/clothes');
const outfitsRoutes = require('./routes/outfits');
const trendsRoutes = require('./routes/trends');

// Initialize database tables on startup
require('./db');

const app = express();
const PORT = process.env.PORT || 3001;

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use('/uploads', express.static(uploadsDir));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    vision_enabled: !!process.env.OPENAI_API_KEY,
  });
});

// Mount route handlers
app.use('/api/auth', authRoutes);
app.use('/api/clothes', clothesRoutes);
app.use('/api/outfits', outfitsRoutes);
app.use('/api/trends', trendsRoutes);

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Server error' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`FitFinder backend running on http://localhost:${PORT}`);
  console.log(`Vision API: ${process.env.OPENAI_API_KEY ? 'enabled' : 'disabled (using manual tagging)'}`);
});
