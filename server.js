/**
 * Express Server
 * 
 * Serves the frontend and provides API endpoints for the
 * compiler-based spell checking pipeline.
 */

const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { CompilerPipeline } = require('./compiler/pipeline');

const app = express();
const PORT = process.env.PORT || 3000;

// Configure multer for file uploads
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowed = ['.txt', '.text', '.md', '.csv'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only .txt, .text, .md, and .csv files are allowed'));
    }
  }
});

// Middleware
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Load dictionary and initialize compiler
let compiler;
(async () => {
  try {
    const words = require('an-array-of-english-words');
    compiler = new CompilerPipeline(words);
    console.log(`Dictionary loaded: ${words.length.toLocaleString()} words`);
  } catch (err) {
    console.error('Failed to load dictionary:', err.message);
    // Fallback minimal dictionary
    const fallback = ['the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been',
      'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
      'should', 'may', 'might', 'must', 'shall', 'can', 'need', 'dare', 'ought',
      'used', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from', 'as',
      'into', 'through', 'during', 'before', 'after', 'above', 'below', 'between'];
    compiler = new CompilerPipeline(fallback);
  }
})();

// =============================================
// API Routes
// =============================================

/**
 * POST /api/compile
 * Accepts raw text and runs it through the compiler pipeline.
 */
app.post('/api/compile', (req, res) => {
  try {
    const { text } = req.body;

    if (!text || typeof text !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'No text provided. Please enter some text to analyze.'
      });
    }

    if (text.length > 100000) {
      return res.status(400).json({
        success: false,
        error: 'Text too long. Maximum 100,000 characters allowed.'
      });
    }

    const result = compiler.compile(text);
    res.json(result);
  } catch (err) {
    console.error('Compilation error:', err);
    res.status(500).json({
      success: false,
      error: 'Internal compilation error: ' + err.message
    });
  }
});

/**
 * POST /api/upload
 * Accepts a text file upload and runs it through the pipeline.
 */
app.post('/api/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded.'
      });
    }

    const filePath = req.file.path;
    const text = fs.readFileSync(filePath, 'utf-8');

    // Clean up uploaded file
    fs.unlinkSync(filePath);

    if (!text.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Uploaded file is empty.'
      });
    }

    const result = compiler.compile(text);
    result.fileName = req.file.originalname;
    result.fileSize = req.file.size;
    res.json(result);
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({
      success: false,
      error: 'Error processing uploaded file: ' + err.message
    });
  }
});

/**
 * GET /api/health
 * Health check endpoint.
 */
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    dictionaryLoaded: !!compiler,
    uptime: process.uptime()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ success: false, error: 'File too large. Maximum size is 5MB.' });
    }
    return res.status(400).json({ success: false, error: err.message });
  }
  if (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
  next();
});

// Start server
app.listen(PORT, () => {
  console.log(`\n  ╔══════════════════════════════════════════╗`);
  console.log(`  ║   DA3 Compiler - Spell Check Engine      ║`);
  console.log(`  ║   Running at http://localhost:${PORT}        ║`);
  console.log(`  ╚══════════════════════════════════════════╝\n`);
});
