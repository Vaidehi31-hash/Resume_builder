const express = require('express');
const router = express.Router();
const atsController = require('../controllers/atsController');

// ATS Analysis Endpoint
router.post('/analyze', atsController.analyzeResume);

module.exports = router;
