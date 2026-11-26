const mongoose = require('mongoose');
const Resume = require('../models/Resume');
const { parseResume } = require('../services/resumeParser');

// In-memory / local fallback store for seamless demonstration if MongoDB is not running locally
const memoryStore = new Map();

/**
 * Checks if MongoDB is actively connected
 */
function isMongoConnected() {
  return mongoose.connection.readyState === 1;
}

/**
 * Create a new resume
 * POST /api/resumes
 */
exports.createResume = async (req, res) => {
  try {
    const { personalInfo, summary, education, skills, projects, experience, certifications, achievements } = req.body;

    if (!personalInfo || !personalInfo.fullName || personalInfo.fullName.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Full name is required to create a resume.'
      });
    }

    const payload = {
      personalInfo: {
        fullName: personalInfo.fullName.trim(),
        email: personalInfo.email ? personalInfo.email.trim() : '',
        phone: personalInfo.phone ? personalInfo.phone.trim() : '',
        location: personalInfo.location ? personalInfo.location.trim() : '',
        linkedIn: personalInfo.linkedIn ? personalInfo.linkedIn.trim() : '',
        gitHub: personalInfo.gitHub ? personalInfo.gitHub.trim() : ''
      },
      summary: summary || '',
      education: Array.isArray(education) ? education : [],
      skills: Array.isArray(skills) ? skills : [],
      projects: Array.isArray(projects) ? projects : [],
      experience: Array.isArray(experience) ? experience : [],
      certifications: Array.isArray(certifications) ? certifications : [],
      achievements: Array.isArray(achievements) ? achievements : [],
      rawText: req.body.rawText || ''
    };

    if (isMongoConnected()) {
      const newResume = await Resume.create(payload);
      return res.status(201).json({
        success: true,
        data: newResume,
        storage: 'mongodb'
      });
    } else {
      // Offline / fallback mode
      const generatedId = new mongoose.Types.ObjectId().toString();
      const fallbackDoc = {
        _id: generatedId,
        ...payload,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      memoryStore.set(generatedId, fallbackDoc);

      return res.status(201).json({
        success: true,
        data: fallbackDoc,
        storage: 'in-memory',
        note: 'Saved in local memory store (MongoDB is offline).'
      });
    }
  } catch (error) {
    console.error('Error creating resume:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create resume.',
      error: error.message
    });
  }
};

/**
 * Get all resumes
 * GET /api/resumes
 */
exports.getAllResumes = async (req, res) => {
  try {
    if (isMongoConnected()) {
      const resumes = await Resume.find().sort({ updatedAt: -1 });
      return res.json({
        success: true,
        count: resumes.length,
        data: resumes,
        storage: 'mongodb'
      });
    } else {
      const fallbackList = Array.from(memoryStore.values()).sort(
        (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
      );
      return res.json({
        success: true,
        count: fallbackList.length,
        data: fallbackList,
        storage: 'in-memory'
      });
    }
  } catch (error) {
    console.error('Error fetching resumes:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve resumes.',
      error: error.message
    });
  }
};

/**
 * Get a single resume by ID
 * GET /api/resumes/:id
 */
exports.getResumeById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid resume ID format.'
      });
    }

    if (isMongoConnected()) {
      const resume = await Resume.findById(id);
      if (!resume) {
        return res.status(404).json({
          success: false,
          message: 'Resume not found.'
        });
      }
      return res.json({
        success: true,
        data: resume,
        storage: 'mongodb'
      });
    } else {
      const resume = memoryStore.get(id);
      if (!resume) {
        return res.status(404).json({
          success: false,
          message: 'Resume not found.'
        });
      }
      return res.json({
        success: true,
        data: resume,
        storage: 'in-memory'
      });
    }
  } catch (error) {
    console.error('Error fetching resume by ID:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve resume.',
      error: error.message
    });
  }
};

/**
 * Update a resume by ID
 * PUT /api/resumes/:id
 */
exports.updateResume = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid resume ID format.'
      });
    }

    const { personalInfo, summary, education, skills, projects, experience, certifications, achievements } = req.body;

    if (personalInfo && (!personalInfo.fullName || personalInfo.fullName.trim() === '')) {
      return res.status(400).json({
        success: false,
        message: 'Full name cannot be empty.'
      });
    }

    const updateFields = {
      ...(personalInfo && { personalInfo }),
      ...(summary !== undefined && { summary }),
      ...(education && { education: Array.isArray(education) ? education : [] }),
      ...(skills && { skills: Array.isArray(skills) ? skills : [] }),
      ...(projects && { projects: Array.isArray(projects) ? projects : [] }),
      ...(experience && { experience: Array.isArray(experience) ? experience : [] }),
      ...(certifications && { certifications: Array.isArray(certifications) ? certifications : [] }),
      ...(achievements && { achievements: Array.isArray(achievements) ? achievements : [] }),
      ...(req.body.rawText !== undefined && { rawText: req.body.rawText })
    };

    if (isMongoConnected()) {
      const updatedResume = await Resume.findByIdAndUpdate(
        id,
        { $set: updateFields },
        { new: true, runValidators: true }
      );

      if (!updatedResume) {
        return res.status(404).json({
          success: false,
          message: 'Resume not found.'
        });
      }

      return res.json({
        success: true,
        data: updatedResume,
        storage: 'mongodb'
      });
    } else {
      const existing = memoryStore.get(id);
      if (!existing) {
        return res.status(404).json({
          success: false,
          message: 'Resume not found.'
        });
      }

      const merged = {
        ...existing,
        ...updateFields,
        updatedAt: new Date().toISOString()
      };
      memoryStore.set(id, merged);

      return res.json({
        success: true,
        data: merged,
        storage: 'in-memory'
      });
    }
  } catch (error) {
    console.error('Error updating resume:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update resume.',
      error: error.message
    });
  }
};

/**
 * Delete a resume by ID
 * DELETE /api/resumes/:id
 */
exports.deleteResume = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid resume ID format.'
      });
    }

    if (isMongoConnected()) {
      const deleted = await Resume.findByIdAndDelete(id);
      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: 'Resume not found.'
        });
      }
      return res.json({
        success: true,
        message: 'Resume deleted successfully.'
      });
    } else {
      if (!memoryStore.has(id)) {
        return res.status(404).json({
          success: false,
          message: 'Resume not found.'
        });
      }
      memoryStore.delete(id);
      return res.json({
        success: true,
        message: 'Resume deleted successfully.'
      });
    }
  } catch (error) {
    console.error('Error deleting resume:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete resume.',
      error: error.message
    });
  }
};

/**
 * Upload and parse pre-made resume file (PDF, DOCX, TXT, JSON) or pasted raw text
 * POST /api/resumes/upload
 */
exports.uploadResume = async (req, res) => {
  try {
    let parsedResume;
    const shouldSave = req.query.save === 'true' || req.body?.saveToDb === true || req.body?.saveToDb === 'true';

    if (req.file) {
      parsedResume = await parseResume({
        buffer: req.file.buffer,
        mimetype: req.file.mimetype,
        originalname: req.file.originalname
      });
    } else if (req.body && (req.body.text || req.body.rawText)) {
      parsedResume = await parseResume({
        text: req.body.text || req.body.rawText,
        originalname: req.body.originalname || 'Pasted Resume.txt'
      });
    } else if (req.body && req.body.resumeJson) {
      parsedResume = await parseResume({
        buffer: Buffer.from(JSON.stringify(req.body.resumeJson)),
        mimetype: 'application/json',
        originalname: 'resume.json'
      });
    } else {
      return res.status(400).json({
        success: false,
        message: 'No resume file or text content provided. Please upload a PDF, DOCX, TXT, or JSON file.'
      });
    }

    if (shouldSave) {
      const payload = {
        personalInfo: parsedResume.personalInfo,
        summary: parsedResume.summary || '',
        education: parsedResume.education || [],
        skills: parsedResume.skills || [],
        projects: parsedResume.projects || [],
        experience: parsedResume.experience || [],
        certifications: parsedResume.certifications || [],
        achievements: parsedResume.achievements || [],
        rawText: parsedResume.rawText || ''
      };

      if (isMongoConnected()) {
        const savedDoc = await Resume.create(payload);
        return res.status(201).json({
          success: true,
          message: 'Resume uploaded, parsed, and saved successfully.',
          data: savedDoc,
          saved: true,
          id: savedDoc._id
        });
      } else {
        const generatedId = new mongoose.Types.ObjectId().toString();
        const fallbackDoc = {
          _id: generatedId,
          ...payload,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        memoryStore.set(generatedId, fallbackDoc);
        return res.status(201).json({
          success: true,
          message: 'Resume uploaded, parsed, and saved to library.',
          data: fallbackDoc,
          saved: true,
          id: generatedId
        });
      }
    }

    return res.json({
      success: true,
      message: 'Resume uploaded and parsed successfully.',
      data: parsedResume,
      saved: false
    });
  } catch (error) {
    console.error('Error uploading/parsing resume:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to process and parse uploaded resume.'
    });
  }
};

