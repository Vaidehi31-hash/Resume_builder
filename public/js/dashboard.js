/**
 * ResumeCraft - Dashboard Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  initHealthStatus();
  loadResumes();

  const loadSampleBtn = document.getElementById('loadSampleBtn');
  if (loadSampleBtn) {
    loadSampleBtn.addEventListener('click', handleCreateDemoResume);
  }

  const uploadBtn = document.getElementById('dashboardUploadBtn');
  const uploadInput = document.getElementById('dashboardUploadInput');
  if (uploadBtn && uploadInput) {
    uploadBtn.addEventListener('click', () => uploadInput.click());
    uploadInput.addEventListener('change', async (e) => {
      if (e.target.files && e.target.files.length > 0) {
        const file = e.target.files[0];
        uploadBtn.disabled = true;
        uploadBtn.innerHTML = '⏳ Uploading...';
        showToast(`Uploading & parsing ${file.name}...`, 'info');

        try {
          const res = await API.uploadResumeFile(file, true);
          showToast(`Successfully added ${res.data.personalInfo?.fullName || 'resume'} to library!`, 'success');
          await loadResumes();
        } catch (err) {
          console.error('Upload resume error:', err);
          showToast(`Failed to upload resume: ${err.message}`, 'error');
        } finally {
          uploadBtn.disabled = false;
          uploadBtn.innerHTML = '📤 Upload Resume';
          uploadInput.value = '';
        }
      }
    });
  }
});

// Demo Resume Data for testing and viva presentation
const DEMO_RESUME = {
  personalInfo: {
    fullName: "Aarav Sharma",
    email: "aarav.sharma@example.com",
    phone: "+91 98765 43210",
    location: "Bengaluru, India",
    linkedIn: "linkedin.com/in/aarav-sharma-dev",
    gitHub: "github.com/aaravsharma"
  },
  summary: "Results-driven Full Stack Software Developer with 2+ years of experience engineering scalable web applications using JavaScript, Node.js, Express, and MongoDB. Strong background in REST API architecture, database optimization, and modern clean UI development.",
  education: [
    {
      degree: "B.Tech in Computer Science and Engineering",
      institution: "National Institute of Technology",
      location: "Bengaluru, Karnataka",
      startDate: "2020",
      endDate: "2024",
      score: "8.6 CGPA"
    }
  ],
  skills: [
    "JavaScript", "Node.js", "Express.js", "MongoDB", "REST API",
    "HTML5", "CSS3", "Git", "GitHub", "SQL", "Unit Testing",
    "Postman", "Agile", "Problem Solving"
  ],
  projects: [
    {
      title: "E-Commerce Microservices Platform",
      description: "Architected a scalable RESTful backend service with Node.js and MongoDB handling product catalog and cart operations. Implemented indexing and caching which optimized response times by 35%.",
      techStack: ["Node.js", "Express.js", "MongoDB", "Postman"],
      link: "https://github.com/aaravsharma/ecommerce-api"
    },
    {
      title: "Real-Time Task Collaboration App",
      description: "Developed a full-stack task management dashboard with interactive status tracking, REST endpoints, and modular responsive frontend.",
      techStack: ["JavaScript", "HTML5", "CSS3", "Express"],
      link: "https://github.com/aaravsharma/task-manager"
    }
  ],
  experience: [
    {
      role: "Software Engineering Intern",
      company: "TechNova Solutions",
      location: "Bengaluru, India",
      startDate: "Jan 2024",
      endDate: "Jun 2024",
      description: "Developed and maintained 15+ secure RESTful API endpoints for internal client management. Streamlined data validation and improved server error handling across core modules."
    }
  ],
  certifications: [
    {
      name: "Node.js Application Developer",
      issuer: "OpenJS Foundation",
      issueDate: "2023"
    },
    {
      name: "MongoDB Certified Developer Associate",
      issuer: "MongoDB University",
      issueDate: "2024"
    }
  ],
  achievements: [
    "Winner - Smart India Internal Hackathon 2023 for best API design.",
    "Solved 350+ data structures and algorithms problems on LeetCode."
  ]
};

// Check server health and status
async function initHealthStatus() {
  const dbDot = document.getElementById('dbDot');
  const dbText = document.getElementById('dbStatusText');
  const aiDot = document.getElementById('aiDot');
  const aiText = document.getElementById('aiStatusText');

  try {
    const health = await API.getHealth();

    if (health.database && health.database.status === 'connected') {
      dbDot.className = 'status-dot online';
      dbText.textContent = 'MongoDB: Connected';
    } else {
      dbDot.className = 'status-dot warning';
      dbText.textContent = 'Database: Local Memory Store (Active)';
    }

    if (health.geminiAi && health.geminiAi.configured) {
      aiDot.className = 'status-dot online';
      aiText.textContent = 'Gemini AI: Active';
    } else {
      aiDot.className = 'status-dot warning';
      aiText.textContent = 'ATS Engine: Deterministic Mode';
    }
  } catch (err) {
    dbDot.className = 'status-dot offline';
    dbText.textContent = 'Server: Offline';
    aiDot.className = 'status-dot offline';
    aiText.textContent = 'AI: Offline';
  }
}

// Fetch and render saved resumes
async function loadResumes() {
  const container = document.getElementById('resumesContainer');

  try {
    const response = await API.getResumes();
    const resumes = response.data || [];

    if (resumes.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📄</div>
          <h3 class="empty-title">No Resumes Saved Yet</h3>
          <p class="empty-desc">
            Create your first ATS-friendly resume using the builder, or load a sample demo resume to test out the features.
          </p>
          <div style="display: flex; justify-content: center; gap: 0.75rem;">
            <button onclick="handleCreateDemoResume()" class="btn btn-secondary btn-sm">⚡ Load Demo Resume</button>
            <a href="/builder.html" class="btn btn-primary btn-sm">+ Create New Resume</a>
          </div>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="resumes-grid">
        ${resumes.map(r => `
          <div class="resume-card" id="card-${r._id}">
            <div>
              <div class="resume-card-head">
                <div>
                  <h3 class="resume-card-name">${escapeHtml(r.personalInfo?.fullName || 'Untitled Resume')}</h3>
                  <div class="resume-card-date">Updated: ${new Date(r.updatedAt || r.createdAt).toLocaleDateString()}</div>
                </div>
                <span class="badge badge-primary">${(r.skills || []).length} Skills</span>
              </div>
              <p class="resume-card-summary">
                ${escapeHtml(r.summary || 'No summary provided.')}
              </p>
            </div>
            <div class="resume-card-actions">
              <a href="/builder.html?id=${r._id}" class="btn btn-outline btn-sm">✏ Edit</a>
              <a href="/analyzer.html?id=${r._id}" class="btn btn-primary btn-sm">🎯 ATS Analyze</a>
              <a href="/builder.html?id=${r._id}&print=1" class="btn btn-secondary btn-sm" title="Preview and Print PDF">🖨 Print / PDF</a>
              <button onclick="handleDeleteResume('${r._id}')" class="btn btn-outline-danger btn-sm" title="Delete Resume">🗑</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  } catch (error) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon" style="color: var(--danger);">✕</div>
        <h3 class="empty-title">Failed to Load Resumes</h3>
        <p class="empty-desc text-danger">${escapeHtml(error.message)}</p>
        <button onclick="loadResumes()" class="btn btn-secondary btn-sm">Retry</button>
      </div>
    `;
  }
}

// Handler for creating a demo resume
async function handleCreateDemoResume() {
  const btn = document.getElementById('loadSampleBtn');
  if (btn) btn.disabled = true;

  try {
    showToast('Creating demo resume...', 'info');
    const res = await API.saveResume(DEMO_RESUME);
    showToast('Demo resume created successfully!', 'success');
    loadResumes();
  } catch (error) {
    showToast(`Error: ${error.message}`, 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

// Handler for deleting a resume
async function handleDeleteResume(id) {
  if (!confirm('Are you sure you want to delete this resume?')) return;

  try {
    await API.deleteResume(id);
    showToast('Resume deleted successfully.', 'success');
    const card = document.getElementById(`card-${id}`);
    if (card) {
      card.remove();
    }
    // Check if any left
    const remaining = document.querySelectorAll('.resume-card');
    if (remaining.length === 0) {
      loadResumes();
    }
  } catch (error) {
    showToast(`Failed to delete: ${error.message}`, 'error');
  }
}

// Simple HTML escape helper
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
