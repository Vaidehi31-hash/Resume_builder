const express = require('express');
const multer = require('multer');
const router = express.Router();
const resumeController = require('../controllers/resumeController');

// Multer memory storage configuration for file uploads (up to 10MB)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

// Middleware supporting both multipart file upload and JSON body
const handleUpload = (req, res, next) => {
  upload.single('resumeFile')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: `Upload error: ${err.message}` });
    }
    next();
  });
};

// REST Endpoints for Resume management
router.post('/upload', handleUpload, resumeController.uploadResume);
router.post('/', resumeController.createResume);
router.get('/', resumeController.getAllResumes);
router.get('/:id', resumeController.getResumeById);
router.put('/:id', resumeController.updateResume);
router.delete('/:id', resumeController.deleteResume);

module.exports = router;
