const { GoogleGenAI } = require('@google/genai');

/**
 * Validates the parsed Gemini response against expected structure
 */
function validateGeminiResponse(data) {
  if (!data || typeof data !== 'object') return false;
  if (typeof data.score !== 'number' || data.score < 0 || data.score > 100) return false;
  if (!Array.isArray(data.matchedKeywords)) return false;
  if (!Array.isArray(data.missingKeywords)) return false;
  if (!Array.isArray(data.suggestions)) return false;
  if (typeof data.summary !== 'string') return false;
  return true;
}

/**
 * Analyzes resume and job description using Google Gemini API
 * Returns structured JSON or null if Gemini is unconfigured or errors.
 */
async function analyzeWithGemini(resume, jobDescription, deterministicData) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'your_gemini_api_key_here') {
    return null;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    // Format clean representation of resume for LLM
    const resumeSummaryString = JSON.stringify({
      name: resume.personalInfo?.fullName || 'Not provided',
      summary: resume.summary || 'Not provided',
      skills: resume.skills || [],
      education: (resume.education || []).map(e => `${e.degree || ''} at ${e.institution || ''}`),
      experience: (resume.experience || []).map(e => `${e.role || ''} at ${e.company || ''}: ${e.description || ''}`),
      projects: (resume.projects || []).map(p => `${p.title || ''}: ${p.description || ''} (Tech: ${(p.techStack || []).join(', ')})`),
      certifications: (resume.certifications || []).map(c => `${c.name || ''} (${c.issuer || ''})`),
      achievements: resume.achievements || [],
      rawResumeContent: resume.rawText ? resume.rawText.slice(0, 5000) : undefined
    }, null, 2);

    const prompt = `
You are an expert Technical Recruiter and ATS (Applicant Tracking System) Compatibility Evaluator.

Analyze the following Resume against the given Job Description.

CRITICAL RULES:
1. NEVER fabricate or invent qualifications, skills, or experiences that are not present in the candidate's resume.
2. Formulate all suggestions gently and constructively (e.g., "Consider adding...", "If you have hands-on experience with...", "Highlight measurable metrics...").
3. Score conservatively and transparently between 0 and 100 based on realistic ATS screening standards.
4. Output MUST be valid JSON adhering exactly to the specified JSON schema.

--- RESUME CONTENT ---
${resumeSummaryString}

--- TARGET JOB DESCRIPTION ---
${jobDescription}

--- DETERMINISTIC KEYWORD HINTS (for reference) ---
Matched terms: ${(deterministicData.matchedKeywords || []).join(', ')}
Missing terms: ${(deterministicData.missingKeywords || []).join(', ')}

--- EXPECTED JSON FORMAT ---
{
  "score": <number between 10 and 98 representing estimated compatibility>,
  "keywordMatchPercent": <number between 0 and 100>,
  "matchedKeywords": [<array of exact matching skills, tools, frameworks found in both>],
  "missingKeywords": [<array of high-priority skills/keywords from the job description missing from the resume>],
  "skillsFoundInJD": [<array of top 8-12 skills/technologies mentioned in the JD>],
  "skillsFoundInResume": [<array of top 8-12 skills/technologies found in the resume>],
  "suggestions": [<array of 3 to 5 actionable suggestions starting with 'Consider...'>],
  "summary": "<2-3 sentence honest, constructive ATS compatibility summary emphasizing alignment and next steps>"
}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.2
      }
    });

    const responseText = response.text;
    if (!responseText) {
      console.warn('Gemini returned empty response text.');
      return null;
    }

    const parsed = JSON.parse(responseText);

    if (!validateGeminiResponse(parsed)) {
      console.warn('Gemini response did not pass schema validation:', parsed);
      return null;
    }

    return {
      score: Math.round(parsed.score),
      keywordMatchPercent: Math.round(parsed.keywordMatchPercent || deterministicData.keywordMatchPercent),
      matchedKeywords: parsed.matchedKeywords || deterministicData.matchedKeywords,
      missingKeywords: parsed.missingKeywords || deterministicData.missingKeywords,
      skillsFoundInJD: parsed.skillsFoundInJD || deterministicData.skillsFoundInJD,
      skillsFoundInResume: parsed.skillsFoundInResume || deterministicData.skillsFoundInResume,
      suggestions: parsed.suggestions || deterministicData.suggestions,
      summary: parsed.summary || deterministicData.summary,
      isAiGenerated: true
    };
  } catch (error) {
    console.warn('Gemini API call failed, falling back to deterministic calculation:', error.message);
    return null;
  }
}

module.exports = {
  analyzeWithGemini
};
