/**
 * ResumeCraft - Resume Builder & Live Preview Controller
 */

let currentResumeId = null;

// Sample Demo Data for quick populating
const DEMO_BUILDER_DATA = {
  personalInfo: {
    fullName: "Aarav Sharma",
    email: "aarav.sharma@example.com",
    phone: "+91 98765 43210",
    location: "Bengaluru, India",
    linkedIn: "linkedin.com/in/aarav-sharma-dev",
    gitHub: "github.com/aaravsharma"
  },
  summary: "Results-driven Full Stack Software Developer with strong foundation in JavaScript, Node.js, Express, and MongoDB. Proven experience designing scalable RESTful APIs, optimizing database operations, and creating responsive web interfaces.",
  education: [
    {
      degree: "B.Tech in Computer Science & Engineering",
      institution: "National Institute of Technology",
      location: "Bengaluru, Karnataka",
      startDate: "2020",
      endDate: "2024",
      score: "8.6 CGPA"
    }
  ],
  skills: [
    "JavaScript", "Node.js", "Express.js", "MongoDB", "REST API", "HTML5", "CSS3",
    "Git", "GitHub", "SQL", "Unit Testing", "Postman", "Agile", "Problem Solving"
  ],
  projects: [
    {
      title: "E-Commerce REST API Backend",
      description: "Designed a high-throughput microservice backend handling catalog and shopping cart flows with MongoDB indexing that reduced latency by 35%.",
      techStack: ["Node.js", "Express.js", "MongoDB", "Postman"],
      link: "https://github.com/aaravsharma/ecommerce-api"
    },
    {
      title: "Collaborative Task Manager",
      description: "Built a responsive full-stack task application with real-time status updates and modular REST endpoints.",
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
      description: "Engineered and maintained 15+ secure RESTful API endpoints for client account workflows. Implemented structured error handling and automated validation schemas."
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
    "Winner - Smart India Internal Hackathon 2023 for best API architecture.",
    "Solved 350+ data structures and algorithms questions on LeetCode."
  ]
};

document.addEventListener('DOMContentLoaded', () => {
  initEventListeners();
  checkQueryParams();
});

// Parse query params to load existing resume or auto-print
async function checkQueryParams() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  const printMode = params.get('print');
  const importMode = params.get('import');

  // Check if a pre-made resume was passed from Analyzer or Dashboard
  if (importMode === 'session') {
    const rawData = sessionStorage.getItem('resumecraft_import_resume');
    if (rawData) {
      try {
        const importedResume = JSON.parse(rawData);
        sessionStorage.removeItem('resumecraft_import_resume');
        document.getElementById('currentStatusBadge').textContent = 'Imported Resume';
        document.getElementById('currentStatusBadge').className = 'badge badge-primary';
        populateForm(importedResume);
        updatePreview();
        showToast('Pre-made resume imported into Builder!', 'success');
        return;
      } catch (err) {
        console.warn('Failed to parse session resume import:', err);
      }
    }
  }

  if (id) {
    currentResumeId = id;
    document.getElementById('currentStatusBadge').textContent = 'Editing Resume';
    document.getElementById('currentStatusBadge').className = 'badge badge-primary';
    document.getElementById('resumeIdDisplay').textContent = `ID: ${id.substring(0, 8)}...`;
    
    try {
      showToast('Loading resume...', 'info');
      const resume = await API.getResume(id);
      populateForm(resume);
      updatePreview();
      showToast('Resume loaded.', 'success');

      if (printMode === '1') {
        setTimeout(() => window.print(), 600);
      }
    } catch (err) {
      showToast(`Failed to load resume: ${err.message}`, 'error');
    }
  } else {
    // Fresh builder: initialize with 1 blank row for education, experience, and project
    addEducationEntry();
    addExperienceEntry();
    addProjectEntry();
    updatePreview();
  }
}

// Wire up events
function initEventListeners() {
  // Input sync
  const form = document.getElementById('resumeForm');
  form.addEventListener('input', updatePreview);

  // Add buttons
  document.getElementById('addEducationBtn').addEventListener('click', () => {
    addEducationEntry();
    updatePreview();
  });
  document.getElementById('addExperienceBtn').addEventListener('click', () => {
    addExperienceEntry();
    updatePreview();
  });
  document.getElementById('addProjectBtn').addEventListener('click', () => {
    addProjectEntry();
    updatePreview();
  });
  document.getElementById('addCertBtn').addEventListener('click', () => {
    addCertEntry();
    updatePreview();
  });
  document.getElementById('addAchievementBtn').addEventListener('click', () => {
    addAchievementEntry();
    updatePreview();
  });

  // Action buttons
  document.getElementById('saveResumeBtn').addEventListener('click', handleSaveResume);
  document.getElementById('printBtn').addEventListener('click', () => window.print());
  document.getElementById('previewPrintBtn').addEventListener('click', () => window.print());
  document.getElementById('demoDataBtn').addEventListener('click', handleLoadDemoData);
  document.getElementById('clearFormBtn').addEventListener('click', handleClearForm);
  document.getElementById('analyzeThisBtn').addEventListener('click', handleGoToAnalyze);

  // Import Pre-made Resume button & file input
  const builderUploadBtn = document.getElementById('builderUploadBtn');
  const builderUploadInput = document.getElementById('builderUploadFileInput');
  if (builderUploadBtn && builderUploadInput) {
    builderUploadBtn.addEventListener('click', () => builderUploadInput.click());
    builderUploadInput.addEventListener('change', async (e) => {
      if (e.target.files && e.target.files.length > 0) {
        const file = e.target.files[0];
        builderUploadBtn.disabled = true;
        builderUploadBtn.innerHTML = '⏳ Importing...';
        showToast(`Extracting and parsing ${file.name}...`, 'info');

        try {
          const res = await API.uploadResumeFile(file, false);
          populateForm(res.data);
          updatePreview();
          document.getElementById('currentStatusBadge').textContent = 'Imported Resume';
          document.getElementById('currentStatusBadge').className = 'badge badge-primary';
          showToast(`Successfully imported ${res.data.personalInfo?.fullName || 'resume'}!`, 'success');
        } catch (err) {
          console.error('Import resume error:', err);
          showToast(`Failed to import resume: ${err.message}`, 'error');
        } finally {
          builderUploadBtn.disabled = false;
          builderUploadBtn.innerHTML = '📤 Import Pre-made Resume';
          builderUploadInput.value = '';
        }
      }
    });
  }

  // Mobile tabs
  const tabEditor = document.getElementById('tabEditorBtn');
  const tabPreview = document.getElementById('tabPreviewBtn');
  const editorPane = document.getElementById('editorPane');
  const previewPane = document.getElementById('previewPane');

  if (tabEditor && tabPreview) {
    tabEditor.addEventListener('click', () => {
      tabEditor.classList.add('active');
      tabPreview.classList.remove('active');
      editorPane.classList.remove('mobile-hide');
      previewPane.classList.add('mobile-hide');
    });

    tabPreview.addEventListener('click', () => {
      tabPreview.classList.add('active');
      tabEditor.classList.remove('active');
      editorPane.classList.add('mobile-hide');
      previewPane.classList.remove('mobile-hide');
    });
  }
}

// ================= DYNAMIC ENTRY GENERATORS =================

function addEducationEntry(data = {}) {
  const container = document.getElementById('educationContainer');
  const id = 'edu_' + Date.now() + Math.random().toString(36).substr(2, 4);

  const html = `
    <div class="repeater-item" id="${id}">
      <div class="repeater-header">
        <span class="repeater-title">Education Entry</span>
        <button type="button" class="btn btn-outline-danger btn-sm" onclick="removeEntry('${id}')">Remove</button>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Degree / Program</label>
          <input type="text" class="form-control edu-degree" placeholder="e.g. B.Tech in Computer Science" value="${escapeHtml(data.degree || '')}">
        </div>
        <div class="form-group">
          <label class="form-label">Institution / University</label>
          <input type="text" class="form-control edu-inst" placeholder="e.g. Stanford University" value="${escapeHtml(data.institution || '')}">
        </div>
      </div>
      <div class="form-row-3">
        <div class="form-group">
          <label class="form-label">Location</label>
          <input type="text" class="form-control edu-loc" placeholder="e.g. Stanford, CA" value="${escapeHtml(data.location || '')}">
        </div>
        <div class="form-group">
          <label class="form-label">Years / Dates</label>
          <input type="text" class="form-control edu-dates" placeholder="e.g. 2020 - 2024" value="${escapeHtml(data.startDate && data.endDate ? `${data.startDate} - ${data.endDate}` : data.endDate || '')}">
        </div>
        <div class="form-group">
          <label class="form-label">Score / GPA</label>
          <input type="text" class="form-control edu-score" placeholder="e.g. 3.8 GPA or 85%" value="${escapeHtml(data.score || '')}">
        </div>
      </div>
    </div>
  `;
  container.insertAdjacentHTML('beforeend', html);
}

function addExperienceEntry(data = {}) {
  const container = document.getElementById('experienceContainer');
  const id = 'exp_' + Date.now() + Math.random().toString(36).substr(2, 4);

  const html = `
    <div class="repeater-item" id="${id}">
      <div class="repeater-header">
        <span class="repeater-title">Experience Entry</span>
        <button type="button" class="btn btn-outline-danger btn-sm" onclick="removeEntry('${id}')">Remove</button>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Job Title / Role</label>
          <input type="text" class="form-control exp-role" placeholder="e.g. Junior Software Developer" value="${escapeHtml(data.role || '')}">
        </div>
        <div class="form-group">
          <label class="form-label">Company / Organization</label>
          <input type="text" class="form-control exp-company" placeholder="e.g. Acme Corp" value="${escapeHtml(data.company || '')}">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Location</label>
          <input type="text" class="form-control exp-loc" placeholder="e.g. New York, NY (or Remote)" value="${escapeHtml(data.location || '')}">
        </div>
        <div class="form-group">
          <label class="form-label">Dates Employed</label>
          <input type="text" class="form-control exp-dates" placeholder="e.g. Jan 2023 - Present" value="${escapeHtml(data.startDate && data.endDate ? `${data.startDate} - ${data.endDate}` : data.endDate || '')}">
        </div>
      </div>
      <div class="form-group" style="margin-bottom: 0;">
        <label class="form-label">Description / Bullet Points</label>
        <textarea class="form-control exp-desc" placeholder="Describe your key contributions and outcomes using strong action verbs...">${escapeHtml(data.description || '')}</textarea>
      </div>
    </div>
  `;
  container.insertAdjacentHTML('beforeend', html);
}

function addProjectEntry(data = {}) {
  const container = document.getElementById('projectsContainer');
  const id = 'proj_' + Date.now() + Math.random().toString(36).substr(2, 4);

  const techStr = Array.isArray(data.techStack) ? data.techStack.join(', ') : (data.techStack || '');

  const html = `
    <div class="repeater-item" id="${id}">
      <div class="repeater-header">
        <span class="repeater-title">Project Entry</span>
        <button type="button" class="btn btn-outline-danger btn-sm" onclick="removeEntry('${id}')">Remove</button>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Project Title</label>
          <input type="text" class="form-control proj-title" placeholder="e.g. Cloud Task Manager" value="${escapeHtml(data.title || '')}">
        </div>
        <div class="form-group">
          <label class="form-label">Project URL / GitHub</label>
          <input type="text" class="form-control proj-link" placeholder="e.g. github.com/username/project" value="${escapeHtml(data.link || '')}">
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Tech Stack (comma-separated)</label>
        <input type="text" class="form-control proj-tech" placeholder="e.g. Node.js, Express, MongoDB, Docker" value="${escapeHtml(techStr)}">
      </div>
      <div class="form-group" style="margin-bottom: 0;">
        <label class="form-label">Description / Outcomes</label>
        <textarea class="form-control proj-desc" placeholder="Explain what problem the project solved and your technical implementation...">${escapeHtml(data.description || '')}</textarea>
      </div>
    </div>
  `;
  container.insertAdjacentHTML('beforeend', html);
}

function addCertEntry(data = {}) {
  const container = document.getElementById('certificationsContainer');
  const id = 'cert_' + Date.now() + Math.random().toString(36).substr(2, 4);

  const html = `
    <div class="repeater-item" id="${id}">
      <div class="repeater-header">
        <span class="repeater-title">Certification Entry</span>
        <button type="button" class="btn btn-outline-danger btn-sm" onclick="removeEntry('${id}')">Remove</button>
      </div>
      <div class="form-row-3">
        <div class="form-group">
          <label class="form-label">Certification Name</label>
          <input type="text" class="form-control cert-name" placeholder="e.g. AWS Certified Cloud Practitioner" value="${escapeHtml(data.name || '')}">
        </div>
        <div class="form-group">
          <label class="form-label">Issuing Organization</label>
          <input type="text" class="form-control cert-issuer" placeholder="e.g. Amazon Web Services" value="${escapeHtml(data.issuer || '')}">
        </div>
        <div class="form-group">
          <label class="form-label">Date Issued</label>
          <input type="text" class="form-control cert-date" placeholder="e.g. 2024" value="${escapeHtml(data.issueDate || '')}">
        </div>
      </div>
    </div>
  `;
  container.insertAdjacentHTML('beforeend', html);
}

function addAchievementEntry(text = '') {
  const container = document.getElementById('achievementsContainer');
  const id = 'ach_' + Date.now() + Math.random().toString(36).substr(2, 4);

  const html = `
    <div class="repeater-item" id="${id}" style="padding: 0.75rem 1rem;">
      <div style="display: flex; gap: 0.75rem; align-items: center;">
        <input type="text" class="form-control ach-text" placeholder="e.g. Secured 1st position in University Coding Hackathon out of 120 teams." value="${escapeHtml(text)}">
        <button type="button" class="btn btn-outline-danger btn-sm" onclick="removeEntry('${id}')">✕</button>
      </div>
    </div>
  `;
  container.insertAdjacentHTML('beforeend', html);
}

// Remove repeater entry
window.removeEntry = function(id) {
  const el = document.getElementById(id);
  if (el) {
    el.remove();
    updatePreview();
  }
};

// ================= LIVE PREVIEW SYNCHRONIZATION =================

function updatePreview() {
  const data = collectResumeData();

  // Header & Personal Info
  const pFullName = document.getElementById('pFullName');
  pFullName.textContent = data.personalInfo.fullName.trim() || 'YOUR NAME';

  const pEmail = document.getElementById('pEmail');
  const pPhone = document.getElementById('pPhone');
  const pLocation = document.getElementById('pLocation');

  pEmail.textContent = data.personalInfo.email || 'your.email@example.com';
  pPhone.textContent = data.personalInfo.phone || '+1 555-0100';
  pLocation.textContent = data.personalInfo.location || 'City, Country';

  // Links
  const pLinkedIn = document.getElementById('pLinkedIn');
  const pGitHub = document.getElementById('pGitHub');

  if (data.personalInfo.linkedIn) {
    const cleanL = data.personalInfo.linkedIn.replace(/^https?:\/\//i, '');
    pLinkedIn.innerHTML = `<a href="https://${cleanL}" target="_blank">${cleanL}</a>`;
    pLinkedIn.style.display = 'inline-flex';
  } else {
    pLinkedIn.style.display = 'none';
  }

  if (data.personalInfo.gitHub) {
    const cleanG = data.personalInfo.gitHub.replace(/^https?:\/\//i, '');
    pGitHub.innerHTML = `<a href="https://${cleanG}" target="_blank">${cleanG}</a>`;
    pGitHub.style.display = 'inline-flex';
  } else {
    pGitHub.style.display = 'none';
  }

  // Summary
  const pSummarySection = document.getElementById('pSummarySection');
  const pSummary = document.getElementById('pSummary');
  if (data.summary.trim()) {
    pSummary.textContent = data.summary;
    pSummarySection.style.display = 'block';
  } else {
    pSummary.textContent = 'A brief summary of your qualifications will appear here as you type in the editor.';
    pSummarySection.style.display = 'block';
  }

  // Education
  const pEducationSection = document.getElementById('pEducationSection');
  const pEducationList = document.getElementById('pEducationList');
  const validEdu = data.education.filter(e => e.degree || e.institution);
  if (validEdu.length > 0) {
    pEducationList.innerHTML = validEdu.map(e => `
      <div class="r-item">
        <div class="r-item-head">
          <span class="r-item-title">${escapeHtml(e.institution || '')}</span>
          <span class="r-item-date">${escapeHtml(e.endDate || '')}</span>
        </div>
        <div class="r-item-head">
          <span class="r-item-subtitle">${escapeHtml(e.degree || '')}</span>
          <span class="r-item-location">${escapeHtml([e.location, e.score].filter(Boolean).join(' | '))}</span>
        </div>
      </div>
    `).join('');
    pEducationSection.style.display = 'block';
  } else {
    pEducationSection.style.display = 'none';
  }

  // Skills
  const pSkillsSection = document.getElementById('pSkillsSection');
  const pSkillsList = document.getElementById('pSkillsList');
  if (data.skills.length > 0) {
    pSkillsList.innerHTML = data.skills.map(s => `
      <span class="r-skill-tag">${escapeHtml(s)}</span>
    `).join('');
    pSkillsSection.style.display = 'block';
  } else {
    pSkillsSection.style.display = 'none';
  }

  // Experience
  const pExperienceSection = document.getElementById('pExperienceSection');
  const pExperienceList = document.getElementById('pExperienceList');
  const validExp = data.experience.filter(e => e.role || e.company || e.description);
  if (validExp.length > 0) {
    pExperienceList.innerHTML = validExp.map(e => `
      <div class="r-item">
        <div class="r-item-head">
          <span class="r-item-title">${escapeHtml(e.role || '')}</span>
          <span class="r-item-date">${escapeHtml(e.endDate || '')}</span>
        </div>
        <div class="r-item-head">
          <span class="r-item-subtitle">${escapeHtml(e.company || '')}</span>
          <span class="r-item-location">${escapeHtml(e.location || '')}</span>
        </div>
        ${e.description ? `
          <ul class="r-list">
            ${e.description.split('\n').filter(line => line.trim()).map(line => `
              <li>${escapeHtml(line.replace(/^[•\-\*]\s*/, ''))}</li>
            `).join('')}
          </ul>
        ` : ''}
      </div>
    `).join('');
    pExperienceSection.style.display = 'block';
  } else {
    pExperienceSection.style.display = 'none';
  }

  // Projects
  const pProjectsSection = document.getElementById('pProjectsSection');
  const pProjectsList = document.getElementById('pProjectsList');
  const validProj = data.projects.filter(p => p.title || p.description);
  if (validProj.length > 0) {
    pProjectsList.innerHTML = validProj.map(p => `
      <div class="r-item">
        <div class="r-item-head">
          <span class="r-item-title">
            ${escapeHtml(p.title || '')}
            ${p.link ? `<a href="${p.link.startsWith('http') ? p.link : 'https://' + p.link}" target="_blank" style="font-size: 8pt; font-weight: normal; margin-left: 0.4rem; color: #2563eb;">[Link]</a>` : ''}
          </span>
          <span class="r-item-location">${escapeHtml((p.techStack || []).join(', '))}</span>
        </div>
        ${p.description ? `
          <ul class="r-list">
            ${p.description.split('\n').filter(line => line.trim()).map(line => `
              <li>${escapeHtml(line.replace(/^[•\-\*]\s*/, ''))}</li>
            `).join('')}
          </ul>
        ` : ''}
      </div>
    `).join('');
    pProjectsSection.style.display = 'block';
  } else {
    pProjectsSection.style.display = 'none';
  }

  // Certifications
  const pCertificationsSection = document.getElementById('pCertificationsSection');
  const pCertificationsList = document.getElementById('pCertificationsList');
  const validCert = data.certifications.filter(c => c.name || c.issuer);
  if (validCert.length > 0) {
    pCertificationsList.innerHTML = validCert.map(c => `
      <div class="r-item" style="display: flex; justify-content: space-between; font-size: 8.75pt;">
        <span><strong>${escapeHtml(c.name || '')}</strong> – ${escapeHtml(c.issuer || '')}</span>
        <span class="text-muted" style="font-size: 8.5pt;">${escapeHtml(c.issueDate || '')}</span>
      </div>
    `).join('');
    pCertificationsSection.style.display = 'block';
  } else {
    pCertificationsSection.style.display = 'none';
  }

  // Achievements
  const pAchievementsSection = document.getElementById('pAchievementsSection');
  const pAchievementsList = document.getElementById('pAchievementsList');
  const validAch = data.achievements.filter(a => a && a.trim());
  if (validAch.length > 0) {
    pAchievementsList.innerHTML = validAch.map(a => `
      <li>${escapeHtml(a)}</li>
    `).join('');
    pAchievementsSection.style.display = 'block';
  } else {
    pAchievementsSection.style.display = 'none';
  }
}

// ================= DATA EXTRACTION & POPULATION =================

function collectResumeData() {
  const fullName = document.getElementById('fullName').value;
  const email = document.getElementById('email').value;
  const phone = document.getElementById('phone').value;
  const location = document.getElementById('location').value;
  const linkedIn = document.getElementById('linkedIn').value;
  const gitHub = document.getElementById('gitHub').value;
  const summary = document.getElementById('summary').value;

  // Skills
  const skillsRaw = document.getElementById('skillsInput').value;
  const skills = skillsRaw
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  // Education
  const education = [];
  document.querySelectorAll('#educationContainer .repeater-item').forEach(el => {
    education.push({
      degree: el.querySelector('.edu-degree')?.value || '',
      institution: el.querySelector('.edu-inst')?.value || '',
      location: el.querySelector('.edu-loc')?.value || '',
      endDate: el.querySelector('.edu-dates')?.value || '',
      score: el.querySelector('.edu-score')?.value || ''
    });
  });

  // Experience
  const experience = [];
  document.querySelectorAll('#experienceContainer .repeater-item').forEach(el => {
    experience.push({
      role: el.querySelector('.exp-role')?.value || '',
      company: el.querySelector('.exp-company')?.value || '',
      location: el.querySelector('.exp-loc')?.value || '',
      endDate: el.querySelector('.exp-dates')?.value || '',
      description: el.querySelector('.exp-desc')?.value || ''
    });
  });

  // Projects
  const projects = [];
  document.querySelectorAll('#projectsContainer .repeater-item').forEach(el => {
    const techRaw = el.querySelector('.proj-tech')?.value || '';
    projects.push({
      title: el.querySelector('.proj-title')?.value || '',
      link: el.querySelector('.proj-link')?.value || '',
      techStack: techRaw.split(',').map(t => t.trim()).filter(Boolean),
      description: el.querySelector('.proj-desc')?.value || ''
    });
  });

  // Certifications
  const certifications = [];
  document.querySelectorAll('#certificationsContainer .repeater-item').forEach(el => {
    certifications.push({
      name: el.querySelector('.cert-name')?.value || '',
      issuer: el.querySelector('.cert-issuer')?.value || '',
      issueDate: el.querySelector('.cert-date')?.value || ''
    });
  });

  // Achievements
  const achievements = [];
  document.querySelectorAll('#achievementsContainer .repeater-item').forEach(el => {
    const val = el.querySelector('.ach-text')?.value;
    if (val && val.trim()) achievements.push(val.trim());
  });

  return {
    personalInfo: { fullName, email, phone, location, linkedIn, gitHub },
    summary,
    skills,
    education,
    experience,
    projects,
    certifications,
    achievements
  };
}

function populateForm(data) {
  if (!data) return;

  if (data.personalInfo) {
    document.getElementById('fullName').value = data.personalInfo.fullName || '';
    document.getElementById('email').value = data.personalInfo.email || '';
    document.getElementById('phone').value = data.personalInfo.phone || '';
    document.getElementById('location').value = data.personalInfo.location || '';
    document.getElementById('linkedIn').value = data.personalInfo.linkedIn || '';
    document.getElementById('gitHub').value = data.personalInfo.gitHub || '';
  }

  document.getElementById('summary').value = data.summary || '';

  if (Array.isArray(data.skills)) {
    document.getElementById('skillsInput').value = data.skills.join(', ');
  }

  // Clear containers
  document.getElementById('educationContainer').innerHTML = '';
  document.getElementById('experienceContainer').innerHTML = '';
  document.getElementById('projectsContainer').innerHTML = '';
  document.getElementById('certificationsContainer').innerHTML = '';
  document.getElementById('achievementsContainer').innerHTML = '';

  // Populate repeaters
  if (Array.isArray(data.education) && data.education.length > 0) {
    data.education.forEach(e => addEducationEntry(e));
  } else {
    addEducationEntry();
  }

  if (Array.isArray(data.experience) && data.experience.length > 0) {
    data.experience.forEach(e => addExperienceEntry(e));
  } else {
    addExperienceEntry();
  }

  if (Array.isArray(data.projects) && data.projects.length > 0) {
    data.projects.forEach(p => addProjectEntry(p));
  } else {
    addProjectEntry();
  }

  if (Array.isArray(data.certifications)) {
    data.certifications.forEach(c => addCertEntry(c));
  }

  if (Array.isArray(data.achievements)) {
    data.achievements.forEach(a => addAchievementEntry(a));
  }

  updatePreview();
}

// ================= HANDLERS =================

async function handleSaveResume() {
  const saveBtn = document.getElementById('saveResumeBtn');
  const data = collectResumeData();

  if (!data.personalInfo.fullName.trim()) {
    showToast('Please enter your Full Name before saving.', 'error');
    document.getElementById('fullName').focus();
    return;
  }

  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving...';

  try {
    const result = await API.saveResume(data, currentResumeId);
    showToast('Resume saved successfully!', 'success');

    if (!currentResumeId && result.data && result.data._id) {
      currentResumeId = result.data._id;
      // Update URL silently
      window.history.replaceState({}, '', `/builder.html?id=${currentResumeId}`);
      document.getElementById('currentStatusBadge').textContent = 'Saved Resume';
      document.getElementById('currentStatusBadge').className = 'badge badge-success';
      document.getElementById('resumeIdDisplay').textContent = `ID: ${currentResumeId.substring(0, 8)}...`;
    }
  } catch (error) {
    showToast(`Error saving resume: ${error.message}`, 'error');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = '💾 Save Resume';
  }
}

function handleLoadDemoData() {
  populateForm(DEMO_BUILDER_DATA);
  updatePreview();
  showToast('Demo data loaded into builder.', 'info');
}

function handleClearForm() {
  if (!confirm('Are you sure you want to clear all form fields?')) return;
  document.getElementById('resumeForm').reset();
  document.getElementById('educationContainer').innerHTML = '';
  document.getElementById('experienceContainer').innerHTML = '';
  document.getElementById('projectsContainer').innerHTML = '';
  document.getElementById('certificationsContainer').innerHTML = '';
  document.getElementById('achievementsContainer').innerHTML = '';
  addEducationEntry();
  addExperienceEntry();
  addProjectEntry();
  updatePreview();
  showToast('Form cleared.', 'info');
}

async function handleGoToAnalyze() {
  const data = collectResumeData();
  if (!data.personalInfo.fullName.trim()) {
    showToast('Please enter candidate details before analyzing.', 'warning');
    return;
  }

  // If already saved, go directly to analyzer with ID
  if (currentResumeId) {
    window.location.href = `/analyzer.html?id=${currentResumeId}`;
  } else {
    // Save first then navigate
    try {
      showToast('Saving resume before ATS analysis...', 'info');
      const result = await API.saveResume(data);
      if (result.data && result.data._id) {
        window.location.href = `/analyzer.html?id=${result.data._id}`;
      }
    } catch (err) {
      showToast(`Error: ${err.message}`, 'error');
    }
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
