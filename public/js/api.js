/**
 * ResumeCraft - Client API & Utilities
 */

const API_BASE = '/api';

// Toast Notification Manager
function showToast(message, type = 'info', duration = 3500) {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  const icon = type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ';
  toast.innerHTML = `<span style="font-weight: bold; font-size: 1.1rem;">${icon}</span> <span>${message}</span>`;
  
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// API Methods
const API = {
  // Get system status (health, DB, Gemini AI)
  async getHealth() {
    try {
      const res = await fetch(`${API_BASE}/health`);
      return await res.json();
    } catch (err) {
      console.warn('Health check failed:', err);
      return { status: 'error', database: { status: 'offline' } };
    }
  },

  // Get all resumes
  async getResumes() {
    const res = await fetch(`${API_BASE}/resumes`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to fetch resumes');
    return data;
  },

  // Get resume by ID
  async getResume(id) {
    const res = await fetch(`${API_BASE}/resumes/${id}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to fetch resume');
    return data.data;
  },

  // Create or Update resume
  async saveResume(resumeData, id = null) {
    const url = id ? `${API_BASE}/resumes/${id}` : `${API_BASE}/resumes`;
    const method = id ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(resumeData)
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to save resume');
    return data;
  },

  // Delete resume
  async deleteResume(id) {
    const res = await fetch(`${API_BASE}/resumes/${id}`, {
      method: 'DELETE'
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to delete resume');
    return data;
  },

  // Run ATS Analysis
  async analyzeATS(resume, jobDescription) {
    const res = await fetch(`${API_BASE}/ats/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resume, jobDescription })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to analyze resume');
    return data.data;
  },

  // Upload resume file (PDF, DOCX, TXT, JSON)
  async uploadResumeFile(file, saveToDb = false) {
    const formData = new FormData();
    formData.append('resumeFile', file);
    if (saveToDb) {
      formData.append('saveToDb', 'true');
    }

    const res = await fetch(`${API_BASE}/resumes/upload${saveToDb ? '?save=true' : ''}`, {
      method: 'POST',
      body: formData
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to upload and parse resume file');
    return data;
  },

  // Upload or parse raw resume text
  async uploadResumeText(text, saveToDb = false, originalname = 'Pasted Resume.txt') {
    const res = await fetch(`${API_BASE}/resumes/upload${saveToDb ? '?save=true' : ''}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, saveToDb, originalname })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to parse resume text');
    return data;
  }
};
