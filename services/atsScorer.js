/**
 * Transparent Deterministic ATS Scorer
 * 
 * Weights:
 * - Keyword/skill match: 40%
 * - Job-description relevance: 20%
 * - Resume completeness: 20%
 * - Resume structure/format: 10%
 * - Skills coverage: 10%
 * Total = 100%
 */

// Common English stopwords to ignore during keyword extraction
const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'aren\'t', 'as',
  'at', 'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by', 'can', 'can\'t',
  'cannot', 'could', 'couldn\'t', 'did', 'didn\'t', 'do', 'does', 'doesn\'t', 'doing', 'don\'t', 'down', 'during',
  'each', 'few', 'for', 'from', 'further', 'had', 'hadn\'t', 'has', 'hasn\'t', 'have', 'haven\'t', 'having',
  'he', 'he\'d', 'he\'ll', 'he\'s', 'her', 'here', 'here\'s', 'hers', 'herself', 'him', 'himself', 'his', 'how',
  'how\'s', 'i', 'i\'d', 'i\'ll', 'i\'m', 'i\'ve', 'if', 'in', 'into', 'is', 'isn\'t', 'it', 'it\'s', 'its',
  'itself', 'let\'s', 'me', 'more', 'most', 'mustn\'t', 'my', 'myself', 'no', 'nor', 'not', 'of', 'off', 'on',
  'once', 'only', 'or', 'other', 'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same', 'shan\'t',
  'she', 'she\'d', 'she\'ll', 'she\'s', 'should', 'shouldn\'t', 'so', 'some', 'such', 'than', 'that', 'that\'s',
  'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', 'there\'s', 'these', 'they', 'they\'d',
  'they\'ll', 'they\'re', 'they\'ve', 'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very',
  'was', 'wasn\'t', 'we', 'we\'d', 'we\'ll', 'we\'re', 'we\'ve', 'were', 'weren\'t', 'what', 'what\'s', 'when',
  'when\'s', 'where', 'where\'s', 'which', 'while', 'who', 'who\'s', 'whom', 'why', 'why\'s', 'with', 'won\'t',
  'would', 'wouldn\'t', 'you', 'you\'d', 'you\'ll', 'you\'re', 'you\'ve', 'your', 'yours', 'yourself', 'yourselves',
  'job', 'role', 'work', 'candidate', 'experience', 'responsible', 'requirements', 'qualifications', 'looking',
  'ideal', 'team', 'company', 'skills', 'ability', 'years', 'working', 'opportunity', 'plus', 'preferred'
]);

// Common technical and professional keywords list for high-accuracy matching
const TECH_KEYWORDS = [
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'ruby', 'php', 'swift', 'kotlin', 'go', 'golang',
  'rust', 'sql', 'nosql', 'mongodb', 'mysql', 'postgresql', 'oracle', 'sqlite', 'redis', 'cassandra',
  'html', 'html5', 'css', 'css3', 'sass', 'scss', 'bootstrap', 'tailwind', 'react', 'react.js', 'angular',
  'vue', 'vue.js', 'next.js', 'node', 'node.js', 'express', 'express.js', 'django', 'flask', 'fastapi',
  'spring', 'spring boot', 'asp.net', '.net', 'graphql', 'rest', 'restful', 'rest api', 'api', 'apis',
  'aws', 'azure', 'gcp', 'google cloud', 'docker', 'kubernetes', 'ci/cd', 'jenkins', 'git', 'github', 'gitlab',
  'linux', 'unix', 'agile', 'scrum', 'jira', 'microservices', 'unit testing', 'jest', 'cypress', 'selenium',
  'mocha', 'postman', 'data structures', 'algorithms', 'object-oriented', 'oop', 'mvc', 'machine learning',
  'deep learning', 'pandas', 'numpy', 'scikit-learn', 'tensorflow', 'pytorch', 'nlp', 'data science',
  'cybersecurity', 'devops', 'web development', 'frontend', 'backend', 'full stack', 'cloud computing',
  'system design', 'problem solving', 'collaboration', 'communication', 'leadership', 'analytical'
];

// Common strong action verbs for resume structure evaluation
const ACTION_VERBS = [
  'built', 'developed', 'created', 'designed', 'implemented', 'engineered', 'optimized',
  'architected', 'spearheaded', 'managed', 'led', 'delivered', 'collaborated', 'integrated',
  'refactored', 'streamlined', 'enhanced', 'automated', 'deployed', 'maintained', 'analyzed',
  'solved', 'established', 'formulated', 'configured', 'administered', 'coordinated'
];

/**
 * Extracts searchable text representation of a resume object
 */
function extractResumeText(resume) {
  const parts = [];

  // If uploaded pre-made resume has raw extracted text, include for complete keyword fidelity
  if (resume.rawText) {
    parts.push(resume.rawText);
  }

  if (resume.personalInfo) {
    parts.push(resume.personalInfo.fullName || '');
    parts.push(resume.personalInfo.location || '');
  }

  if (resume.summary) {
    parts.push(resume.summary);
  }

  if (Array.isArray(resume.skills)) {
    parts.push(resume.skills.join(' '));
  }

  if (Array.isArray(resume.education)) {
    resume.education.forEach(edu => {
      parts.push(`${edu.degree || ''} ${edu.institution || ''} ${edu.score || ''}`);
    });
  }

  if (Array.isArray(resume.projects)) {
    resume.projects.forEach(p => {
      parts.push(`${p.title || ''} ${p.description || ''} ${(p.techStack || []).join(' ')}`);
    });
  }

  if (Array.isArray(resume.experience)) {
    resume.experience.forEach(exp => {
      parts.push(`${exp.role || ''} ${exp.company || ''} ${exp.description || ''}`);
    });
  }

  if (Array.isArray(resume.certifications)) {
    resume.certifications.forEach(cert => {
      parts.push(`${cert.name || ''} ${cert.issuer || ''}`);
    });
  }

  if (Array.isArray(resume.achievements)) {
    parts.push(resume.achievements.join(' '));
  }

  return parts.join(' ').toLowerCase();
}

/**
 * Extracts words and technical terms from text
 */
function extractKeywordsFromJD(text) {
  const lower = text.toLowerCase();
  const detected = new Set();

  // 1. Look for known technical terms (including multi-word phrases like 'rest api', 'spring boot')
  TECH_KEYWORDS.forEach(term => {
    // Regex boundary check
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9+#])${escaped}([^a-z0-9+#]|$)`, 'i');
    if (regex.test(lower)) {
      detected.add(term);
    }
  });

  // 2. Tokenize words to find frequent non-stop words
  const words = lower.match(/[a-z0-9+#]{2,}/g) || [];
  words.forEach(w => {
    if (!STOP_WORDS.has(w) && w.length >= 3 && !/^\d+$/.test(w)) {
      detected.add(w);
    }
  });

  return Array.from(detected);
}

/**
 * Deterministically analyzes resume against Job Description
 */
function calculateDeterministicATS(resume, jobDescription) {
  const resumeText = extractResumeText(resume);
  const jdKeywords = extractKeywordsFromJD(jobDescription);

  // Categorize keywords into matched and missing
  const matchedKeywords = [];
  const missingKeywords = [];

  jdKeywords.forEach(keyword => {
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9+#])${escaped}([^a-z0-9+#]|$)`, 'i');
    if (regex.test(resumeText)) {
      matchedKeywords.push(keyword);
    } else {
      missingKeywords.push(keyword);
    }
  });

  // Skills present in JD vs Resume
  const skillsFoundInJD = jdKeywords.filter(k => TECH_KEYWORDS.includes(k));
  const skillsFoundInResume = TECH_KEYWORDS.filter(term => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9+#])${escaped}([^a-z0-9+#]|$)`, 'i');
    return regex.test(resumeText);
  });

  // 1. Keyword & Skill Match (Weight: 40%)
  const keywordMatchPercent = jdKeywords.length > 0 
    ? Math.round((matchedKeywords.length / jdKeywords.length) * 100) 
    : 50;
  const keywordScore = Math.min(40, Math.round((keywordMatchPercent / 100) * 40));

  // 2. Job Description Relevance (Weight: 20%)
  // Measures match density of technical keywords specifically
  const techMatchPercent = skillsFoundInJD.length > 0
    ? Math.round((skillsFoundInJD.filter(s => skillsFoundInResume.includes(s)).length / skillsFoundInJD.length) * 100)
    : keywordMatchPercent;
  const relevanceScore = Math.min(20, Math.round((techMatchPercent / 100) * 20));

  // 3. Resume Completeness (Weight: 20%)
  let completenessScore = 0;
  // Contact info (4 pts)
  if (resume.personalInfo?.fullName && (resume.personalInfo?.email || resume.personalInfo?.phone)) {
    completenessScore += 4;
  }
  // Professional Summary (4 pts)
  if (resume.summary && resume.summary.trim().split(/\s+/).length >= 15) {
    completenessScore += 4;
  }
  // Education (4 pts)
  if (Array.isArray(resume.education) && resume.education.length > 0 && resume.education[0].institution) {
    completenessScore += 4;
  }
  // Skills list (4 pts)
  if (Array.isArray(resume.skills) && resume.skills.length >= 3) {
    completenessScore += 4;
  }
  // Projects or Experience (4 pts)
  const hasProjects = Array.isArray(resume.projects) && resume.projects.length > 0 && resume.projects[0].title;
  const hasExperience = Array.isArray(resume.experience) && resume.experience.length > 0 && resume.experience[0].role;
  if (hasProjects || hasExperience) {
    completenessScore += 4;
  }

  // 4. Resume Structure / Formatting (Weight: 10%)
  let structureScore = 0;
  // Has links (LinkedIn or GitHub) (3 pts)
  if (resume.personalInfo?.linkedIn || resume.personalInfo?.gitHub) {
    structureScore += 3;
  }
  // Uses strong action verbs (4 pts)
  const verbCount = ACTION_VERBS.filter(v => resumeText.includes(v)).length;
  if (verbCount >= 3) {
    structureScore += 4;
  } else if (verbCount >= 1) {
    structureScore += 2;
  }
  // Certifications or Achievements included (3 pts)
  if ((Array.isArray(resume.certifications) && resume.certifications.length > 0) ||
      (Array.isArray(resume.achievements) && resume.achievements.length > 0)) {
    structureScore += 3;
  }

  // 5. Skills Coverage (Weight: 10%)
  let skillsCoverageScore = 0;
  const totalSkillsCount = (Array.isArray(resume.skills) ? resume.skills.length : 0);
  if (totalSkillsCount >= 8) {
    skillsCoverageScore = 10;
  } else if (totalSkillsCount >= 4) {
    skillsCoverageScore = 7;
  } else if (totalSkillsCount >= 1) {
    skillsCoverageScore = 4;
  }

  // Total Score out of 100
  const totalScore = Math.min(100, Math.max(10, (
    keywordScore +
    relevanceScore +
    completenessScore +
    structureScore +
    skillsCoverageScore
  )));

  // Generate actionable, non-fabricating improvement suggestions
  const suggestions = [];

  // Top missing technical skills suggestions
  const topMissingTech = missingKeywords.filter(k => TECH_KEYWORDS.includes(k)).slice(0, 4);
  if (topMissingTech.length > 0) {
    suggestions.push(
      `Consider adding keywords like "${topMissingTech.join(', ')}" to your skills or project descriptions only if you possess genuine experience with them.`
    );
  }

  // Summary suggestion
  if (!resume.summary || resume.summary.trim().split(/\s+/).length < 20) {
    suggestions.push(
      "Consider writing a concise 2-3 sentence Professional Summary tailored to this job role, highlighting your core strengths."
    );
  }

  // Action verbs suggestion
  if (verbCount < 3) {
    suggestions.push(
      "Consider starting your project and experience bullet points with strong action verbs (e.g., 'Implemented', 'Engineered', 'Optimized') to demonstrate active contribution."
    );
  }

  // Metrics / Measurable outcomes suggestion
  const hasNumbers = /\b\d+(%|\+|x|k)?\b/i.test(resumeText);
  if (!hasNumbers) {
    suggestions.push(
      "Consider including measurable outcomes or metrics where available (e.g., 'reduced load time by 20%', 'handled 500+ daily queries') to add credibility."
    );
  }

  // Links suggestion
  if (!resume.personalInfo?.linkedIn && !resume.personalInfo?.gitHub) {
    suggestions.push(
      "Consider including links to your LinkedIn profile or GitHub repositories so recruiters can verify your portfolio and code."
    );
  }

  // Fallback suggestion if resume is already quite complete
  if (suggestions.length === 0) {
    suggestions.push("Your resume matches well with the requirements. Consider double-checking that each project description explicitly connects to the role's primary goals.");
  }

  // Format short overall feedback
  let summaryText = "";
  if (totalScore >= 80) {
    summaryText = `Strong estimated compatibility score (${totalScore}/100). Your resume demonstrates high alignment with the target job description and includes essential industry terms.`;
  } else if (totalScore >= 60) {
    summaryText = `Moderate estimated compatibility score (${totalScore}/100). Your resume provides good foundational qualifications, but incorporating key missing requirements and refining your summary will improve relevance.`;
  } else {
    summaryText = `Fair estimated compatibility score (${totalScore}/100). There are several key skills and requirements mentioned in the job description that are missing from your resume.`;
  }

  return {
    score: totalScore,
    keywordMatchPercent,
    breakdown: {
      keywordMatchScore: keywordScore, // max 40
      relevanceScore: relevanceScore,   // max 20
      completenessScore: completenessScore, // max 20
      structureScore: structureScore,   // max 10
      skillsCoverageScore: skillsCoverageScore // max 10
    },
    matchedKeywords: matchedKeywords.slice(0, 15),
    missingKeywords: missingKeywords.slice(0, 15),
    skillsFoundInJD: skillsFoundInJD.slice(0, 15),
    skillsFoundInResume: skillsFoundInResume.slice(0, 15),
    suggestions: suggestions.slice(0, 5),
    summary: summaryText,
    isAiGenerated: false
  };
}

module.exports = {
  calculateDeterministicATS,
  extractResumeText,
  TECH_KEYWORDS
};
