/**
 * ResumeCraft - ATS Analyzer Controller
 */

let savedResumesMap = new Map();
let currentSelectedResume = null;

// Realistic Sample Job Description for quick demonstration
const SAMPLE_JOB_DESCRIPTION = `
Job Title: Full Stack Developer / Software Engineer
Company: CloudScale Technologies
Location: Bengaluru, India / Remote

About the Role:
We are seeking an enthusiastic Full Stack Developer to build and scale robust web applications and microservices. You will work in an Agile team designing clean RESTful APIs, optimizing database operations, and integrating modern user interfaces.

Key Responsibilities:
- Design, build, and maintain scalable REST APIs and backend microservices using Node.js and Express.js.
- Work with MongoDB and SQL databases, optimizing data queries, schemas, and indexing for peak performance.
- Collaborate with frontend engineers to integrate responsive user interfaces using modern JavaScript (ES6+), HTML5, and CSS3.
- Write unit tests and maintain high code quality with Git, GitHub version control, and CI/CD pipelines.
- Participate in Agile ceremonies, code reviews, and architectural discussions.

Required Skills & Qualifications:
- Bachelor's degree in Computer Science, IT, or relevant technical field.
- Strong hands-on proficiency in JavaScript, Node.js, Express, and MongoDB (NoSQL).
- Experience building and consuming RESTful APIs, handling authentication, and asynchronous data flows.
- Familiarity with version control using Git and GitHub.
- Good understanding of web fundamentals, database indexing, and problem solving.
- Preferred: Exposure to Docker, Redis, and automated unit testing (Jest or Mocha).
`;

// Demo Resume data in case user hasn't saved one yet
const DEMO_RESUME_DATA = {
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
      title: "E-Commerce REST API Backend",
      description: "Architected a scalable RESTful backend service with Node.js and MongoDB handling catalog and cart flows. Implemented indexing which optimized response times by 35%.",
      techStack: ["Node.js", "Express.js", "MongoDB", "Postman"],
      link: "github.com/aaravsharma/ecommerce-api"
    },
    {
      title: "Task Collaboration Platform",
      description: "Developed a full-stack task management dashboard with interactive status tracking and modular responsive frontend.",
      techStack: ["JavaScript", "HTML5", "CSS3", "Express"],
      link: "github.com/aaravsharma/task-manager"
    }
  ],
  experience: [
    {
      role: "Software Engineering Intern",
      company: "TechNova Solutions",
      location: "Bengaluru, India",
      endDate: "Jun 2024",
      description: "Developed and maintained 15+ secure RESTful API endpoints for client account workflows. Streamlined data validation schemas."
    }
  ],
  certifications: [
    {
      name: "Node.js Application Developer",
      issuer: "OpenJS Foundation",
      issueDate: "2023"
    }
  ],
  achievements: [
    "Winner - Smart India Internal Hackathon 2023 for best API architecture."
  ]
};

let uploadedResumeFile = null;

document.addEventListener('DOMContentLoaded', () => {
  initEventListeners();
  loadSavedResumes();
});

function initEventListeners() {
  const resumeSelect = document.getElementById('resumeSelect');
  const jdTextarea = document.getElementById('jobDescription');
  const sampleJdBtn = document.getElementById('sampleJdBtn');
  const analyzeBtn = document.getElementById('analyzeBtn');
  const useDemoResumeBtn = document.getElementById('useDemoResumeBtn');

  // Mode Switcher Tabs
  const tabUpload = document.getElementById('tabUploadResume');
  const tabSaved = document.getElementById('tabSavedResume');
  if (tabUpload && tabSaved) {
    tabUpload.addEventListener('click', () => switchResumeMode('upload'));
    tabSaved.addEventListener('click', () => switchResumeMode('saved'));
  }

  // File Upload & Drag-and-Drop
  const dropzone = document.getElementById('resumeDropzone');
  const fileInput = document.getElementById('resumeFileInput');
  const replaceFileBtn = document.getElementById('replaceFileBtn');
  const saveUploadedToDbBtn = document.getElementById('saveUploadedToDbBtn');

  if (dropzone && fileInput) {
    dropzone.addEventListener('click', () => fileInput.click());

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });

    dropzone.addEventListener('dragleave', () => {
      dropzone.classList.remove('dragover');
    });

    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleFileSelected(e.dataTransfer.files[0]);
      }
    });

    fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        handleFileSelected(e.target.files[0]);
      }
    });
  }

  if (replaceFileBtn) {
    replaceFileBtn.addEventListener('click', () => {
      fileInput.value = '';
      document.getElementById('uploadedFileBanner').style.display = 'none';
      dropzone.style.display = 'block';
      fileInput.click();
    });
  }

  if (saveUploadedToDbBtn) {
    saveUploadedToDbBtn.addEventListener('click', handleSaveUploadedToDb);
  }

  // Manual Paste Raw Text Handlers
  const togglePasteBtn = document.getElementById('togglePasteTextBtn');
  const pasteContainer = document.getElementById('pasteTextContainer');
  const parsePastedBtn = document.getElementById('parsePastedTextBtn');

  if (togglePasteBtn && pasteContainer) {
    togglePasteBtn.addEventListener('click', () => {
      const isVisible = pasteContainer.style.display !== 'none';
      pasteContainer.style.display = isVisible ? 'none' : 'block';
      togglePasteBtn.textContent = isVisible 
        ? 'Or paste resume text manually' 
        : '▲ Hide manual text box';
    });
  }

  if (parsePastedBtn) {
    parsePastedBtn.addEventListener('click', handleParsePastedText);
  }

  // Resume selection change
  resumeSelect.addEventListener('change', handleResumeSelectionChange);

  // Character counter for JD
  jdTextarea.addEventListener('input', () => {
    const chars = jdTextarea.value.length;
    document.getElementById('charCount').textContent = `${chars} chars`;
  });

  // Sample JD button
  sampleJdBtn.addEventListener('click', () => {
    jdTextarea.value = SAMPLE_JOB_DESCRIPTION.trim();
    document.getElementById('charCount').textContent = `${jdTextarea.value.length} chars`;
    showToast('Sample Job Description loaded.', 'info');
  });

  // Demo Resume button
  if (useDemoResumeBtn) {
    useDemoResumeBtn.addEventListener('click', handleUseDemoResume);
  }

  // Analyze Button
  analyzeBtn.addEventListener('click', handleAnalyzeResume);
}

// Switch between Upload and Saved Resume modes
function switchResumeMode(mode) {
  const tabUpload = document.getElementById('tabUploadResume');
  const tabSaved = document.getElementById('tabSavedResume');
  const panelUpload = document.getElementById('panelUploadResume');
  const panelSaved = document.getElementById('panelSavedResume');

  if (mode === 'upload') {
    tabUpload.classList.add('active');
    tabSaved.classList.remove('active');
    panelUpload.style.display = 'block';
    panelSaved.style.display = 'none';

    // If an uploaded resume is already active, keep it visible
    if (uploadedResumeFile && currentSelectedResume) {
      updateActiveResumeUI(currentSelectedResume, `Uploaded: ${uploadedResumeFile.name}`);
    }
  } else {
    tabSaved.classList.add('active');
    tabUpload.classList.remove('active');
    panelSaved.style.display = 'block';
    panelUpload.style.display = 'none';

    handleResumeSelectionChange();
  }
}

// Handle file selection from drop or browse
async function handleFileSelected(file) {
  if (!file) return;

  const validExtensions = ['pdf', 'docx', 'txt', 'md', 'json'];
  const ext = file.name.split('.').pop().toLowerCase();

  if (!validExtensions.includes(ext)) {
    showToast(`Unsupported file type (.${ext}). Please upload a PDF, DOCX, TXT, or JSON resume.`, 'error');
    return;
  }

  const dropzone = document.getElementById('resumeDropzone');
  const progress = document.getElementById('uploadProgress');
  const banner = document.getElementById('uploadedFileBanner');

  try {
    dropzone.style.display = 'none';
    progress.style.display = 'block';

    const result = await API.uploadResumeFile(file, false);
    uploadedResumeFile = file;
    currentSelectedResume = result.data;

    // Update banner
    document.getElementById('uploadedFileName').textContent = file.name;
    document.getElementById('uploadedFileSize').textContent = `${(file.size / 1024).toFixed(1)} KB • ${(currentSelectedResume.skills || []).length} skills extracted`;
    banner.style.display = 'flex';

    // Update Active Resume info box
    updateActiveResumeUI(currentSelectedResume, `Uploaded: ${file.name}`);

    // If saved button exists, enable it
    const saveBtn = document.getElementById('saveUploadedToDbBtn');
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.innerHTML = '💾 Save to Library';
    }

    showToast(`Successfully extracted resume for ${currentSelectedResume.personalInfo?.fullName || 'Candidate'}!`, 'success');
  } catch (err) {
    console.error('Resume upload error:', err);
    showToast(`Failed to parse resume: ${err.message}`, 'error');
    dropzone.style.display = 'block';
  } finally {
    progress.style.display = 'none';
  }
}

// Handle manual pasted text parsing
async function handleParsePastedText() {
  const textarea = document.getElementById('manualResumeText');
  const text = textarea.value.trim();

  if (text.length < 30) {
    showToast('Please paste at least 30 characters of resume text.', 'warning');
    textarea.focus();
    return;
  }

  const parseBtn = document.getElementById('parsePastedTextBtn');
  parseBtn.disabled = true;
  parseBtn.textContent = 'Parsing...';

  try {
    const result = await API.uploadResumeText(text, false, 'Pasted Resume');
    currentSelectedResume = result.data;
    uploadedResumeFile = { name: 'Pasted Resume Text', size: text.length };

    document.getElementById('uploadedFileName').textContent = 'Pasted Resume Text';
    document.getElementById('uploadedFileSize').textContent = `${text.length} characters • ${(currentSelectedResume.skills || []).length} skills extracted`;
    document.getElementById('uploadedFileBanner').style.display = 'flex';
    document.getElementById('resumeDropzone').style.display = 'none';

    updateActiveResumeUI(currentSelectedResume, 'Pasted Text');
    showToast(`Parsed resume for ${currentSelectedResume.personalInfo?.fullName || 'Candidate'}!`, 'success');
  } catch (err) {
    console.error('Error parsing pasted resume text:', err);
    showToast(`Error: ${err.message}`, 'error');
  } finally {
    parseBtn.disabled = false;
    parseBtn.textContent = 'Parse Resume Text';
  }
}

// Handle saving uploaded resume into database library
async function handleSaveUploadedToDb() {
  if (!currentSelectedResume) return;

  const saveBtn = document.getElementById('saveUploadedToDbBtn');
  saveBtn.disabled = true;
  saveBtn.innerHTML = '<span class="spinner spinner-dark" style="display: inline-block; vertical-align: middle; width: 14px; height: 14px;"></span> Saving...';

  try {
    const saved = await API.saveResume(currentSelectedResume);
    const savedDoc = saved.data;
    currentSelectedResume = savedDoc;

    showToast('Resume saved to your database library!', 'success');
    saveBtn.innerHTML = '✓ Saved in Library';

    // Reload saved resumes dropdown so it appears there too
    await loadSavedResumes();

    // Update edit link
    const editLink = document.getElementById('editResumeLink');
    if (editLink && savedDoc._id) {
      editLink.href = `/builder.html?id=${savedDoc._id}`;
      editLink.style.display = 'inline-flex';
    }
  } catch (err) {
    console.error('Error saving resume to DB:', err);
    showToast(`Failed to save resume: ${err.message}`, 'error');
    saveBtn.disabled = false;
    saveBtn.innerHTML = '💾 Save to Library';
  }
}

// Update UI with details of active resume
function updateActiveResumeUI(resume, sourceLabel = 'Pre-made Resume') {
  const infoBox = document.getElementById('selectedResumeInfo');
  const editLink = document.getElementById('editResumeLink');
  const sourceBadge = document.getElementById('resumeSourceBadge');

  if (!resume) {
    infoBox.style.display = 'none';
    if (editLink) editLink.style.display = 'none';
    return;
  }

  document.getElementById('selectedResumeName').textContent = resume.personalInfo?.fullName || 'Candidate';
  document.getElementById('selectedSkillsCount').textContent = `${(resume.skills || []).length} Skills`;
  document.getElementById('selectedResumeSummary').textContent = resume.summary || 'Summary details extracted from resume.';

  if (sourceBadge) {
    sourceBadge.textContent = sourceLabel;
  }

  if (editLink) {
    if (resume._id) {
      editLink.href = `/builder.html?id=${resume._id}`;
      editLink.style.display = 'inline-flex';
    } else {
      // Store in sessionStorage so user can jump straight into Builder
      editLink.onclick = () => {
        sessionStorage.setItem('resumecraft_import_resume', JSON.stringify(resume));
        window.open('/builder.html?import=session', '_blank');
      };
      editLink.href = 'javascript:void(0);';
      editLink.style.display = 'inline-flex';
    }
  }

  infoBox.style.display = 'block';
}

// Load resumes from database into select dropdown
async function loadSavedResumes() {
  const select = document.getElementById('resumeSelect');
  const params = new URLSearchParams(window.location.search);
  const targetId = params.get('id');

  try {
    const res = await API.getResumes();
    const resumes = res.data || [];

    savedResumesMap.clear();
    select.innerHTML = '<option value="">-- Choose a Saved Resume --</option>';

    resumes.forEach(r => {
      savedResumesMap.set(r._id, r);
      const opt = document.createElement('option');
      opt.value = r._id;
      opt.textContent = `${r.personalInfo?.fullName || 'Untitled'} (${(r.skills || []).length} skills) – ${new Date(r.updatedAt || r.createdAt).toLocaleDateString()}`;
      select.appendChild(opt);
    });

    if (resumes.length > 0) {
      document.getElementById('noResumeWarning').style.display = 'none';

      // If URL has ?id=..., auto-select that resume and switch to saved tab
      if (targetId && savedResumesMap.has(targetId)) {
        switchResumeMode('saved');
        select.value = targetId;
        handleResumeSelectionChange();
      }
    } else {
      document.getElementById('noResumeWarning').style.display = 'block';
    }
  } catch (err) {
    console.error('Error loading resumes:', err);
    showToast('Failed to load saved resumes from server.', 'error');
  }
}

// Update UI when user picks a resume from the dropdown
function handleResumeSelectionChange() {
  const select = document.getElementById('resumeSelect');
  const id = select.value;

  if (id && savedResumesMap.has(id)) {
    currentSelectedResume = savedResumesMap.get(id);
    updateActiveResumeUI(currentSelectedResume, 'Saved Library');
  } else if (!uploadedResumeFile) {
    currentSelectedResume = null;
    const infoBox = document.getElementById('selectedResumeInfo');
    const editLink = document.getElementById('editResumeLink');
    if (infoBox) infoBox.style.display = 'none';
    if (editLink) editLink.style.display = 'none';
  }
}

// Handle loading demo resume directly
function handleUseDemoResume() {
  currentSelectedResume = DEMO_RESUME_DATA;
  updateActiveResumeUI(DEMO_RESUME_DATA, 'Demo Resume');
  showToast('Loaded Demo Resume for analysis.', 'info');
}

// Perform ATS Analysis
async function handleAnalyzeResume() {
  if (!currentSelectedResume) {
    showToast('Please upload a pre-made resume, choose a saved resume, or load the demo resume first.', 'warning');
    return;
  }

  const jdText = document.getElementById('jobDescription').value.trim();
  if (jdText.length < 20) {
    showToast('Please provide a realistic Job Description (at least 20 characters).', 'warning');
    document.getElementById('jobDescription').focus();
    return;
  }

  const analyzeBtn = document.getElementById('analyzeBtn');
  const loadingIndicator = document.getElementById('loadingIndicator');
  const resultsSection = document.getElementById('resultsSection');

  analyzeBtn.disabled = true;
  loadingIndicator.style.display = 'block';
  resultsSection.style.display = 'none';

  try {
    const result = await API.analyzeATS(currentSelectedResume, jdText);
    renderResults(result);
    resultsSection.style.display = 'block';
    
    // Smooth scroll down to results
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast('ATS analysis completed!', 'success');
  } catch (error) {
    showToast(`Analysis Error: ${error.message}`, 'error');
  } finally {
    analyzeBtn.disabled = false;
    loadingIndicator.style.display = 'none';
  }
}

// Render ATS Results to Dashboard
function renderResults(data) {
  // Score value
  const targetScore = Math.min(100, Math.max(0, data.score || 0));
  animateScore(targetScore);

  // Rating badge
  const ratingBadge = document.getElementById('scoreRatingBadge');
  if (targetScore >= 75) {
    ratingBadge.textContent = 'Strong Match';
    ratingBadge.className = 'badge badge-success';
  } else if (targetScore >= 55) {
    ratingBadge.textContent = 'Moderate Match';
    ratingBadge.className = 'badge badge-warning';
  } else {
    ratingBadge.textContent = 'Needs Optimization';
    ratingBadge.className = 'badge badge-danger';
  }

  // Keyword match percent
  document.getElementById('keywordMatchVal').textContent = `${data.keywordMatchPercent || 0}%`;

  // Transparent Breakdown
  const b = data.breakdown || {};
  document.getElementById('mKeyword').textContent = `${b.keywordMatchScore || 0} / 40`;
  document.getElementById('mRelevance').textContent = `${b.relevanceScore || 0} / 20`;
  document.getElementById('mCompleteness').textContent = `${b.completenessScore || 0} / 20`;
  document.getElementById('mStructure').textContent = `${b.structureScore || 0} / 10`;
  document.getElementById('mSkills').textContent = `${b.skillsCoverageScore || 0} / 10`;

  // Notice Banner
  const engineBanner = document.getElementById('engineNoticeBanner');
  const engineText = document.getElementById('engineNoticeText');
  const engineBadge = document.getElementById('engineBadge');

  if (data.isAiGenerated) {
    engineBanner.style.backgroundColor = 'var(--primary-light)';
    engineBanner.style.borderColor = 'var(--primary-border)';
    engineText.textContent = 'Analysis powered by Google Gemini AI with transparent ATS scoring.';
    engineBadge.textContent = 'Gemini AI Active';
    engineBadge.className = 'badge badge-primary';
  } else {
    engineBanner.style.backgroundColor = 'var(--warning-light)';
    engineBanner.style.borderColor = 'var(--warning-border)';
    engineText.textContent = data.notice || 'Deterministic keyword-based ATS calculation active. Configure GEMINI_API_KEY in .env for AI recommendations.';
    engineBadge.textContent = 'Deterministic Engine';
    engineBadge.className = 'badge badge-warning';
  }

  // Summary
  document.getElementById('analysisSummary').textContent = data.summary || 'No summary available.';

  // Matched Keywords
  const matchedContainer = document.getElementById('matchedKeywordsContainer');
  const matchedKeywords = data.matchedKeywords || [];
  document.getElementById('matchedCount').textContent = matchedKeywords.length;
  if (matchedKeywords.length > 0) {
    matchedContainer.innerHTML = matchedKeywords.map(k => `
      <span class="tag-matched">✓ ${escapeHtml(k)}</span>
    `).join('');
  } else {
    matchedContainer.innerHTML = '<span class="text-muted" style="font-size: 0.85rem;">No exact keyword matches found.</span>';
  }

  // Missing Keywords
  const missingContainer = document.getElementById('missingKeywordsContainer');
  const missingKeywords = data.missingKeywords || [];
  document.getElementById('missingCount').textContent = missingKeywords.length;
  if (missingKeywords.length > 0) {
    missingContainer.innerHTML = missingKeywords.map(k => `
      <span class="tag-missing">+ ${escapeHtml(k)}</span>
    `).join('');
  } else {
    missingContainer.innerHTML = '<span class="text-muted" style="font-size: 0.85rem;">No critical missing keywords identified.</span>';
  }

  // Actionable Suggestions
  const suggestionsList = document.getElementById('suggestionsList');
  const suggestions = data.suggestions || [];
  if (suggestions.length > 0) {
    suggestionsList.innerHTML = suggestions.map(s => `
      <li class="suggestion-item">
        <span class="suggestion-icon">💡</span>
        <span>${escapeHtml(s)}</span>
      </li>
    `).join('');
  } else {
    suggestionsList.innerHTML = '<li class="suggestion-item">Your resume appears well-structured. Keep descriptions clear and measurable.</li>';
  }

  // Skills comparison
  const skillsJDContainer = document.getElementById('skillsJDContainer');
  const jdSkills = data.skillsFoundInJD || [];
  if (jdSkills.length > 0) {
    skillsJDContainer.innerHTML = jdSkills.map(s => `<span class="badge badge-secondary" style="font-size: 0.8rem;">${escapeHtml(s)}</span>`).join('');
  } else {
    skillsJDContainer.innerHTML = '<span class="text-muted" style="font-size: 0.85rem;">None identified.</span>';
  }

  const skillsResumeContainer = document.getElementById('skillsResumeContainer');
  const resumeSkills = data.skillsFoundInResume || [];
  if (resumeSkills.length > 0) {
    skillsResumeContainer.innerHTML = resumeSkills.map(s => `<span class="badge badge-primary" style="font-size: 0.8rem;">${escapeHtml(s)}</span>`).join('');
  } else {
    skillsResumeContainer.innerHTML = '<span class="text-muted" style="font-size: 0.85rem;">None identified.</span>';
  }
}

// Animate score counter and circle
function animateScore(finalScore) {
  const scoreEl = document.getElementById('scoreValue');
  const circleEl = document.getElementById('scoreProgressCircle');
  
  // Circumference of r=50 circle: 2 * pi * 50 = ~314.159
  const circumference = 314.159;
  const offset = circumference - (finalScore / 100) * circumference;

  circleEl.style.strokeDashoffset = offset;

  // Color stroke based on score
  if (finalScore >= 75) {
    circleEl.style.stroke = 'var(--success)';
  } else if (finalScore >= 55) {
    circleEl.style.stroke = 'var(--primary)';
  } else {
    circleEl.style.stroke = 'var(--warning)';
  }

  let current = 0;
  const stepTime = Math.max(10, Math.floor(1000 / (finalScore || 1)));
  const timer = setInterval(() => {
    if (current >= finalScore) {
      scoreEl.textContent = finalScore;
      clearInterval(timer);
    } else {
      current++;
      scoreEl.textContent = current;
    }
  }, stepTime);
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
