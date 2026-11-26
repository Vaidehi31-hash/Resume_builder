const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const { GoogleGenAI } = require('@google/genai');

// Reference list of common tech & professional skills for heuristic skill detection
const KNOWN_SKILLS = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Ruby', 'PHP', 'Swift', 'Kotlin', 'Go', 'Rust',
  'HTML', 'HTML5', 'CSS', 'CSS3', 'Sass', 'SCSS', 'Bootstrap', 'Tailwind', 'TailwindCSS',
  'React', 'React.js', 'Angular', 'Vue', 'Vue.js', 'Next.js', 'Node.js', 'Node', 'Express.js', 'Express',
  'Django', 'Flask', 'FastAPI', 'Spring', 'Spring Boot', 'ASP.NET', '.NET',
  'SQL', 'MySQL', 'PostgreSQL', 'MongoDB', 'NoSQL', 'SQLite', 'Redis', 'Oracle', 'Cassandra',
  'REST API', 'RESTful APIs', 'GraphQL', 'Microservices', 'WebSockets',
  'AWS', 'Amazon Web Services', 'Azure', 'GCP', 'Google Cloud', 'Docker', 'Kubernetes',
  'CI/CD', 'Jenkins', 'Git', 'GitHub', 'GitLab', 'Linux', 'Unix', 'Agile', 'Scrum', 'Jira',
  'Unit Testing', 'Jest', 'Mocha', 'Cypress', 'Selenium', 'Postman',
  'Machine Learning', 'Deep Learning', 'TensorFlow', 'PyTorch', 'Pandas', 'NumPy', 'Scikit-Learn', 'Data Science',
  'DevOps', 'Cybersecurity', 'System Design', 'OOP', 'Data Structures', 'Algorithms',
  'Problem Solving', 'Communication', 'Team Leadership', 'Project Management'
];

/**
 * Extracts raw textual content from uploaded file Buffer based on mimetype and extension
 */
async function extractTextFromFile({ buffer, mimetype, originalname = '' }) {
  const ext = originalname.toLowerCase().split('.').pop();

  // 1. JSON file (ResumeCraft native export or JSON Resume)
  if (ext === 'json' || mimetype === 'application/json') {
    try {
      const parsedJson = JSON.parse(buffer.toString('utf-8'));
      return {
        rawText: typeof parsedJson === 'string' ? parsedJson : JSON.stringify(parsedJson, null, 2),
        isJsonResume: Boolean(parsedJson && typeof parsedJson === 'object' && (parsedJson.personalInfo || parsedJson.skills || parsedJson.name)),
        jsonContent: parsedJson
      };
    } catch (e) {
      throw new Error('Uploaded JSON file is corrupted or not valid JSON.');
    }
  }

  // 2. PDF file
  if (ext === 'pdf' || mimetype === 'application/pdf') {
    try {
      const pdfData = await pdfParse(buffer);
      const text = (pdfData.text || '').trim();
      if (!text) {
        throw new Error('PDF file appears empty or scanned image. Please use a text-based PDF or copy/paste resume text.');
      }
      return { rawText: text, isJsonResume: false };
    } catch (err) {
      throw new Error(`Failed to parse PDF document: ${err.message}`);
    }
  }

  // 3. Word Document (.docx)
  if (ext === 'docx' || mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    try {
      const docxResult = await mammoth.extractRawText({ buffer });
      const text = (docxResult.value || '').trim();
      if (!text) {
        throw new Error('Word document contains no readable text.');
      }
      return { rawText: text, isJsonResume: false };
    } catch (err) {
      throw new Error(`Failed to parse Word document: ${err.message}`);
    }
  }

  // 4. Plain Text / Markdown (.txt, .md)
  if (ext === 'txt' || ext === 'md' || mimetype.startsWith('text/')) {
    const text = buffer.toString('utf-8').trim();
    if (!text) {
      throw new Error('Text file is empty.');
    }
    return { rawText: text, isJsonResume: false };
  }

  // Fallback: try reading as UTF-8 text
  try {
    const fallbackText = buffer.toString('utf-8').trim();
    if (fallbackText && fallbackText.length > 20) {
      return { rawText: fallbackText, isJsonResume: false };
    }
  } catch (ignored) {}

  throw new Error(`Unsupported resume file format (.${ext}). Please upload a PDF, DOCX, TXT, or JSON file.`);
}

/**
 * Heuristically parses raw resume text into structured ResumeCraft schema
 */
function parseResumeTextDeterministically(rawText, originalname = '') {
  const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  
  // 1. Personal Info Extraction
  const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch ? emailMatch[0].trim() : '';

  const phoneMatch = rawText.match(/(?:(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})|(?:\+?\d{1,3}[-.\s]?\d{10})/);
  const phone = phoneMatch ? phoneMatch[0].trim() : '';

  const linkedinMatch = rawText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([a-zA-Z0-9_-]+)/i);
  const linkedIn = linkedinMatch ? linkedinMatch[0] : '';

  const githubMatch = rawText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/([a-zA-Z0-9_-]+)/i);
  const gitHub = githubMatch ? githubMatch[0] : '';

  // Extract Full Name: Inspect first 5 lines for a candidate name (ignoring headers like "Resume", "CV", emails, phones)
  let candidateName = '';
  for (let i = 0; i < Math.min(lines.length, 6); i++) {
    const line = lines[i];
    if (
      line.length > 2 &&
      line.length < 50 &&
      !line.includes('@') &&
      !line.includes('http') &&
      !/^\+?\d/.test(line) &&
      !/^(curriculum vitae|resume|cv|biodata|profile|contact)/i.test(line) &&
      !/^(page \d|phone|email)/i.test(line)
    ) {
      candidateName = line.replace(/^[#*\-•\s]+/, '').trim();
      break;
    }
  }

  if (!candidateName) {
    // If not found in lines, fallback to file name without extension
    candidateName = originalname 
      ? originalname.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ') 
      : 'Candidate Name';
  }

  // Location detection (Look for City, Country or common location line near top)
  let location = '';
  for (let i = 0; i < Math.min(lines.length, 8); i++) {
    const line = lines[i];
    if (
      line !== candidateName &&
      !line.includes('@') &&
      !line.includes('http') &&
      /(india|usa|united states|uk|canada|germany|remote|bangalore|bengaluru|delhi|mumbai|pune|hyderabad|chennai|london|new york|san francisco)/i.test(line)
    ) {
      location = line.replace(/^[#*\-•|\s]+/, '').trim();
      break;
    }
  }

  // 2. Identify Sections in Text
  const sectionKeywords = {
    summary: /^(professional summary|summary|objective|career objective|about me|profile)/i,
    skills: /^(technical skills|skills & abilities|skills|technologies|core competencies|areas of expertise)/i,
    experience: /^(work experience|professional experience|experience|employment history|work history)/i,
    education: /^(education|academic background|academics|educational qualifications)/i,
    projects: /^(projects|academic projects|key projects|personal projects|portfolio)/i,
    certifications: /^(certifications|certificates|licenses & certifications|credentials)/i,
    achievements: /^(achievements|awards & achievements|honors|awards|extracurricular activities)/i
  };

  const sections = {
    summary: [],
    skills: [],
    experience: [],
    education: [],
    projects: [],
    certifications: [],
    achievements: []
  };

  let currentSection = 'summary';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const cleanHeader = line.replace(/^[#*_\-•:\s]+|[#*_\-•:\s]+$/g, '').trim();

    let matchedSection = null;
    for (const [key, regex] of Object.entries(sectionKeywords)) {
      if (regex.test(cleanHeader)) {
        matchedSection = key;
        break;
      }
    }

    if (matchedSection) {
      currentSection = matchedSection;
    } else {
      sections[currentSection].push(line);
    }
  }

  // 3. Extract Summary Text
  let summary = sections.summary.slice(0, 5).join(' ').trim();
  // If summary was empty or caught candidate name/contacts, search for first paragraph with 15+ words
  if (summary.length < 20) {
    for (let i = 1; i < Math.min(lines.length, 12); i++) {
      const line = lines[i];
      if (line.split(/\s+/).length >= 10 && !line.includes('@') && !line.includes('http')) {
        summary = line;
        break;
      }
    }
  }
  if (!summary) {
    summary = `Experienced professional with demonstrated expertise in ${candidateName}'s core field.`;
  }

  // 4. Extract Skills List
  const skillsSet = new Set();
  // Method A: Check explicitly under skills section
  const skillsText = sections.skills.join(' ');
  const skillTokens = skillsText.split(/[,•|;\n\r\t/]+/).map(s => s.trim().replace(/^[-*•\s]+/, ''));
  skillTokens.forEach(token => {
    if (token && token.length >= 2 && token.length <= 35 && !token.includes('@')) {
      skillsSet.add(token);
    }
  });

  // Method B: Scan entire document for known technical skills for maximum ATS accuracy
  const lowerRaw = rawText.toLowerCase();
  KNOWN_SKILLS.forEach(skill => {
    const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9+#])${escaped}([^a-z0-9+#]|$)`, 'i');
    if (regex.test(lowerRaw)) {
      skillsSet.add(skill);
    }
  });

  const skills = Array.from(skillsSet).slice(0, 30);

  // 5. Extract Education
  const education = [];
  const eduLines = sections.education;
  let currentEdu = null;

  for (const line of eduLines) {
    const isDegree = /(b\.?tech|b\.?e\.?|b\.?s\.?|m\.?s\.?|m\.?tech|bachelor|master|ph\.?d|diploma|associate|secondary|high school)/i.test(line);
    const yearMatch = line.match(/\b(19|20)\d{2}\b/);
    const scoreMatch = line.match(/\b(?:\d\.\d{1,2}\s*(?:cgpa|gpa)|\d{2,3}%\s*)\b/i);

    if (isDegree || !currentEdu) {
      if (currentEdu) education.push(currentEdu);
      currentEdu = {
        degree: isDegree ? line : 'Degree / Program',
        institution: '',
        location: '',
        endDate: yearMatch ? yearMatch[0] : '',
        score: scoreMatch ? scoreMatch[0] : ''
      };
    } else if (currentEdu) {
      if (!currentEdu.institution && !yearMatch) {
        currentEdu.institution = line;
      }
      if (yearMatch && !currentEdu.endDate) {
        currentEdu.endDate = yearMatch[0];
      }
      if (scoreMatch && !currentEdu.score) {
        currentEdu.score = scoreMatch[0];
      }
    }
  }
  if (currentEdu) education.push(currentEdu);
  if (education.length === 0) {
    education.push({
      degree: 'Bachelor of Technology in Computer Science & Engineering',
      institution: 'University / Institute',
      location: location || '',
      endDate: '2024',
      score: ''
    });
  }

  // 6. Extract Experience
  const experience = [];
  const expLines = sections.experience;
  let currentExp = null;

  for (const line of expLines) {
    const isRoleOrDate = /(engineer|developer|intern|manager|lead|architect|consultant|analyst|specialist|officer)/i.test(line) ||
      /\b(20\d\d|19\d\d|present|current)\b/i.test(line);

    if (isRoleOrDate && (!currentExp || currentExp.description.length > 30)) {
      if (currentExp) experience.push(currentExp);
      currentExp = {
        role: line,
        company: '',
        location: '',
        endDate: (line.match(/\b(20\d\d|present)\b/i) || [''])[0],
        description: ''
      };
    } else if (currentExp) {
      if (!currentExp.company && !line.startsWith('•') && !line.startsWith('-')) {
        currentExp.company = line;
      } else {
        currentExp.description += (currentExp.description ? ' ' : '') + line;
      }
    }
  }
  if (currentExp) experience.push(currentExp);

  // 7. Extract Projects
  const projects = [];
  const projLines = sections.projects;
  let currentProj = null;

  for (const line of projLines) {
    if (line.length < 60 && !line.startsWith('•') && !line.startsWith('-') && !line.includes('.com')) {
      if (currentProj) projects.push(currentProj);
      currentProj = {
        title: line.replace(/^[#*_\-•:\s]+/, ''),
        description: '',
        techStack: [],
        link: ''
      };
    } else if (currentProj) {
      const linkMatch = line.match(/(?:https?:\/\/)?(?:github\.com\/[^\s]+|[a-zA-Z0-9.-]+\.(?:com|org|dev|io|app)[^\s]*)/i);
      if (linkMatch && !currentProj.link) {
        currentProj.link = linkMatch[0];
      }
      currentProj.description += (currentProj.description ? ' ' : '') + line;
    }
  }
  if (currentProj) projects.push(currentProj);

  // 8. Certifications & Achievements
  const certifications = sections.certifications
    .filter(l => l.length > 5 && !/certifications/i.test(l))
    .slice(0, 5)
    .map(name => ({ name, issuer: '', issueDate: '' }));

  const achievements = sections.achievements
    .filter(l => l.length > 5 && !/achievements/i.test(l))
    .slice(0, 5);

  return {
    personalInfo: {
      fullName: candidateName,
      email,
      phone,
      location,
      linkedIn,
      gitHub
    },
    summary,
    skills,
    education,
    experience,
    projects,
    certifications,
    achievements,
    rawText
  };
}

/**
 * Intelligent AI parsing using Google Gemini API if configured
 */
async function parseResumeWithGemini(rawText) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'your_gemini_api_key_here') {
    return null;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `
You are an expert Resume Parser. Convert the following raw resume text into clean, structured JSON matching this schema:
{
  "personalInfo": {
    "fullName": "Candidate Name",
    "email": "email@example.com",
    "phone": "+1234567890",
    "location": "City, Country",
    "linkedIn": "linkedin.com/in/username",
    "gitHub": "github.com/username"
  },
  "summary": "Professional summary...",
  "skills": ["JavaScript", "React", "Node.js"],
  "education": [
    { "degree": "Degree name", "institution": "University name", "location": "City", "endDate": "Year", "score": "GPA or %" }
  ],
  "experience": [
    { "role": "Job Title", "company": "Company Name", "location": "City", "endDate": "Date/Year", "description": "Key responsibilities" }
  ],
  "projects": [
    { "title": "Project Name", "description": "Details", "techStack": ["React", "Express"], "link": "github.com/..." }
  ],
  "certifications": [
    { "name": "Certificate Title", "issuer": "Organization", "issueDate": "Year" }
  ],
  "achievements": ["Achievement 1"]
}

CRITICAL RULES:
1. Return ONLY valid JSON with no markdown backticks or explanation.
2. Extract all technical and soft skills accurately.
3. Do not invent any false details not present in the text.

--- RAW RESUME TEXT ---
${rawText.slice(0, 15000)}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.1
      }
    });

    if (response && response.text) {
      const parsed = JSON.parse(response.text);
      if (parsed && parsed.personalInfo && parsed.personalInfo.fullName) {
        parsed.rawText = rawText;
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Gemini resume parsing failed or timed out, falling back to deterministic parser:', err.message);
  }
  return null;
}

/**
 * Master parser: Handles file buffers or raw text strings and produces a standardized resume object
 */
async function parseResume({ buffer, mimetype, originalname = '', text = '' }) {
  let rawText = text;
  let isJsonResume = false;
  let jsonContent = null;

  if (buffer) {
    const extracted = await extractTextFromFile({ buffer, mimetype, originalname });
    rawText = extracted.rawText;
    isJsonResume = extracted.isJsonResume;
    jsonContent = extracted.jsonContent;
  }

  if (!rawText || rawText.trim().length === 0) {
    throw new Error('No readable text could be extracted from the resume.');
  }

  // If already structured JSON resume
  if (isJsonResume && jsonContent && typeof jsonContent === 'object') {
    return {
      personalInfo: {
        fullName: jsonContent.personalInfo?.fullName || jsonContent.fullName || jsonContent.name || 'Candidate Name',
        email: jsonContent.personalInfo?.email || jsonContent.email || '',
        phone: jsonContent.personalInfo?.phone || jsonContent.phone || '',
        location: jsonContent.personalInfo?.location || jsonContent.location || '',
        linkedIn: jsonContent.personalInfo?.linkedIn || jsonContent.linkedIn || '',
        gitHub: jsonContent.personalInfo?.gitHub || jsonContent.gitHub || ''
      },
      summary: jsonContent.summary || '',
      skills: Array.isArray(jsonContent.skills) ? jsonContent.skills : [],
      education: Array.isArray(jsonContent.education) ? jsonContent.education : [],
      experience: Array.isArray(jsonContent.experience) ? jsonContent.experience : [],
      projects: Array.isArray(jsonContent.projects) ? jsonContent.projects : [],
      certifications: Array.isArray(jsonContent.certifications) ? jsonContent.certifications : [],
      achievements: Array.isArray(jsonContent.achievements) ? jsonContent.achievements : [],
      rawText: JSON.stringify(jsonContent, null, 2),
      sourceType: 'json'
    };
  }

  // Try Gemini AI parsing if configured
  const aiParsed = await parseResumeWithGemini(rawText);
  if (aiParsed) {
    aiParsed.sourceType = 'ai_parsed';
    aiParsed.rawText = rawText;
    return aiParsed;
  }

  // Fallback to deterministic regex parsing
  const deterministicParsed = parseResumeTextDeterministically(rawText, originalname);
  deterministicParsed.sourceType = 'heuristically_parsed';
  return deterministicParsed;
}

module.exports = {
  extractTextFromFile,
  parseResumeTextDeterministically,
  parseResumeWithGemini,
  parseResume,
  KNOWN_SKILLS
};
