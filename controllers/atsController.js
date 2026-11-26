const { calculateDeterministicATS } = require('../services/atsScorer');
const { analyzeWithGemini } = require('../services/geminiService');

/**
 * Analyze Resume against Job Description
 * POST /api/ats/analyze
 */
exports.analyzeResume = async (req, res) => {
  try {
    const { resume, jobDescription } = req.body;

    // Validate inputs
    if (!resume || typeof resume !== 'object') {
      return res.status(400).json({
        success: false,
        message: 'A valid resume object is required for ATS analysis.'
      });
    }

    if (!jobDescription || typeof jobDescription !== 'string' || jobDescription.trim().length < 20) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a realistic Job Description (at least 20 characters).'
      });
    }

    // 1. Calculate transparent deterministic ATS metrics
    const deterministicData = calculateDeterministicATS(resume, jobDescription.trim());

    // 2. Attempt AI qualitative analysis using Google Gemini API
    let finalResult = deterministicData;
    let aiActive = false;

    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== '') {
      try {
        const geminiResult = await analyzeWithGemini(resume, jobDescription.trim(), deterministicData);
        if (geminiResult) {
          finalResult = {
            ...deterministicData,
            ...geminiResult,
            // Keep deterministic breakdown for full transparency
            breakdown: deterministicData.breakdown,
            isAiGenerated: true
          };
          aiActive = true;
        }
      } catch (geminiError) {
        console.warn('Gemini analysis failed, using deterministic scoring:', geminiError.message);
      }
    }

    return res.json({
      success: true,
      data: {
        score: finalResult.score,
        keywordMatchPercent: finalResult.keywordMatchPercent,
        breakdown: deterministicData.breakdown,
        matchedKeywords: finalResult.matchedKeywords || [],
        missingKeywords: finalResult.missingKeywords || [],
        skillsFoundInJD: finalResult.skillsFoundInJD || [],
        skillsFoundInResume: finalResult.skillsFoundInResume || [],
        suggestions: finalResult.suggestions || [],
        summary: finalResult.summary || '',
        isAiGenerated: aiActive,
        notice: aiActive
          ? 'Analysis powered by Google Gemini AI with transparent ATS scoring.'
          : 'Deterministic keyword-based ATS calculation active. Configure GEMINI_API_KEY in .env for AI-powered qualitative suggestions.'
      }
    });
  } catch (error) {
    console.error('Error during ATS analysis:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to analyze resume.',
      error: error.message
    });
  }
};
