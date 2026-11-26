require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const resumeRoutes = require('./routes/resumeRoutes');
const atsRoutes = require('./routes/atsRoutes');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/resumecraft';

// Middlewares
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve frontend static files from 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Health check endpoint
app.get('/api/health', (req, res) => {
  const isMongoConnected = mongoose.connection.readyState === 1;
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== '' && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here');
  
  res.json({
    status: 'online',
    appName: 'ResumeCraft – Resume Builder & ATS Analyzer',
    database: {
      status: isMongoConnected ? 'connected' : 'fallback_memory',
      mode: isMongoConnected ? 'MongoDB (Mongoose)' : 'In-Memory Store (Resilient Fallback)'
    },
    geminiAi: {
      configured: hasGeminiKey,
      status: hasGeminiKey ? 'Active (Gemini 2.5 Flash)' : 'Offline (Using Deterministic Scoring Engine)'
    }
  });
});

// API Routes
app.use('/api/resumes', resumeRoutes);
app.use('/api/ats', atsRoutes);

// Fallback for HTML5 client routing / direct page visits
app.get('*', (req, res) => {
  if (req.accepts('html')) {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
  } else {
    res.status(404).json({ success: false, message: 'Resource not found' });
  }
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({
    success: false,
    message: 'An internal server error occurred.',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Connect to MongoDB and start Express server
async function startServer() {
  try {
    console.log('Connecting to MongoDB at:', MONGODB_URI);
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 2000 // Fast timeout so server doesn't hang if local mongod is not started
    });
    console.log('✓ Successfully connected to MongoDB via Mongoose.');
  } catch (mongoError) {
    console.warn('! Notice: MongoDB connection failed:', mongoError.message);
    console.warn('! The application will run in resilient local in-memory mode so you can test all features without interruption.');
  }

  app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`🚀 ResumeCraft is running at: http://localhost:${PORT}`);
    console.log(`📄 Dashboard: http://localhost:${PORT}/`);
    console.log(`📝 Resume Builder: http://localhost:${PORT}/builder.html`);
    console.log(`🎯 ATS Analyzer: http://localhost:${PORT}/analyzer.html`);
    console.log(`=======================================================`);
  });
}

startServer();
