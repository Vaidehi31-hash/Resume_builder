const mongoose = require('mongoose');

// Schema for Education items
const educationSchema = new mongoose.Schema({
  degree: { type: String, default: '' },
  institution: { type: String, default: '' },
  location: { type: String, default: '' },
  startDate: { type: String, default: '' },
  endDate: { type: String, default: '' },
  score: { type: String, default: '' } // GPA / Percentage
}, { _id: false });

// Schema for Project items
const projectSchema = new mongoose.Schema({
  title: { type: String, default: '' },
  description: { type: String, default: '' },
  techStack: { type: [String], default: [] },
  link: { type: String, default: '' }
}, { _id: false });

// Schema for Experience items
const experienceSchema = new mongoose.Schema({
  role: { type: String, default: '' },
  company: { type: String, default: '' },
  location: { type: String, default: '' },
  startDate: { type: String, default: '' },
  endDate: { type: String, default: '' },
  description: { type: String, default: '' }
}, { _id: false });

// Schema for Certification items
const certificationSchema = new mongoose.Schema({
  name: { type: String, default: '' },
  issuer: { type: String, default: '' },
  issueDate: { type: String, default: '' }
}, { _id: false });

// Main Resume Schema
const resumeSchema = new mongoose.Schema({
  personalInfo: {
    fullName: { type: String, required: [true, 'Full name is required'], trim: true },
    email: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    linkedIn: { type: String, trim: true, default: '' },
    gitHub: { type: String, trim: true, default: '' }
  },
  summary: {
    type: String,
    default: ''
  },
  education: {
    type: [educationSchema],
    default: []
  },
  skills: {
    type: [String],
    default: []
  },
  projects: {
    type: [projectSchema],
    default: []
  },
  experience: {
    type: [experienceSchema],
    default: []
  },
  certifications: {
    type: [certificationSchema],
    default: []
  },
  achievements: {
    type: [String],
    default: []
  },
  rawText: {
    type: String,
    default: ''
  }
}, {
  timestamps: true // Automatically manages createdAt and updatedAt
});

module.exports = mongoose.model('Resume', resumeSchema);
