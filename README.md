# ResumeCraft – Resume Builder & ATS Analyzer

A modern, beginner-friendly full-stack web application that empowers students and job seekers to craft ATS-compliant single-column resumes with real-time preview, store and edit them in MongoDB, calculate transparent ATS compatibility scores against target job descriptions, and export clean PDFs.

---

## 🌟 Key Features

1. **Clean Dashboard**:
   - View, edit, print, or delete saved resumes.
   - Real-time MongoDB and Gemini AI service health indicators.
   - 1-click **Quick Demo Resume** loader for testing and viva demonstrations.

2. **Resume Builder & Real-Time Live Preview**:
   - Comprehensive form: Personal Info, Summary, Education, Skills, Experience, Projects, Certifications, and Achievements.
   - Dynamic entries: Add/remove multiple degrees, projects, jobs, and certifications.
   - Instant side-by-side preview updating on every keystroke.
   - Clean, single-column ATS-friendly template that passes automated recruitment scanners.

3. **1-Click PDF / Print Export**:
   - Styled with standard `@media print` CSS.
   - Automatically hides navbar, controls, and buttons to generate a standard A4/Letter resume.

4. **Transparent ATS Compatibility Analyzer**:
   - Load any saved resume or use demo data.
   - Paste any target Job Description (or load sample software engineering JD).
   - Transparent 5-Factor Scoring Breakdown:
     - **Keyword & Skill Match (40%)**: Identifies exact and fuzzy matches for key industry terminology.
     - **Job Description Relevance (20%)**: Evaluates technical keyword density against target requirements.
     - **Resume Completeness (20%)**: Checks for essential sections (contact, summary, education, skills, projects/experience).
     - **Structure & Formatting (10%)**: Checks action verbs, bullet points, and portfolio links.
     - **Skills Coverage (10%)**: Measures depth and breadth of listed skills.

5. **AI-Powered Suggestions via Google Gemini**:
   - Integrates Google Gemini (`gemini-2.5-flash`) via the `@google/genai` SDK.
   - Non-fabricating suggestions: Phrased constructively as *"Consider adding..."* without inventing credentials.
   - **Zero-Failure Fallback**: If `GEMINI_API_KEY` is not provided or offline, the app seamlessly runs deterministic ATS scoring and alerts the user without crashing.

6. **Resilient Database Layer**:
   - Strictly built with Mongoose schemas matching exact specifications.
   - If local MongoDB is not yet running, a built-in memory store activates automatically, ensuring zero errors during initial testing or viva presentation.

---

## 🛠 Technology Stack

- **Frontend**: HTML5, Vanilla CSS3 (Custom Design System, Responsive, Print CSS), Vanilla JavaScript (ES6+).
- **Backend**: Node.js, Express.js.
- **Database**: MongoDB, Mongoose ODM.
- **AI Integration**: Google Gemini API (`@google/genai`).

---

## 📁 Project Folder Structure

```
IT Project/
├── .env                  # Local environment configuration
├── .env.example          # Template for environment variables
├── package.json          # Node dependencies and project scripts
├── server.js             # Express application entry point & DB connection
├── models/
│   └── Resume.js         # Mongoose schema for resumes
├── controllers/
│   ├── resumeController.js  # CRUD controller (with resilient fallback store)
│   └── atsController.js     # ATS analysis handler
├── services/
│   ├── atsScorer.js      # 5-factor deterministic ATS engine
│   └── geminiService.js  # Google Gemini AI structured JSON service
├── routes/
│   ├── resumeRoutes.js   # REST API routes for /api/resumes
│   └── atsRoutes.js      # REST API routes for /api/ats/analyze
├── public/               # Static frontend served by Express
│   ├── index.html        # Home & Dashboard
│   ├── builder.html      # Resume Builder & Live Preview
│   ├── analyzer.html     # ATS Analyzer Dashboard
│   ├── css/
│   │   └── style.css     # Clean design system & @media print styles
│   └── js/
│       ├── api.js        # Centralized REST client & Toast notifications
│       ├── dashboard.js  # Dashboard UI controller
│       ├── builder.js    # Builder form synchronization & preview logic
│       └── analyzer.js   # ATS analyzer UI & score animations
└── README.md             # Complete project documentation
```

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Node.js (v18 or higher recommended). Verify with:
  ```powershell
  node -v
  ```

### 2. Install Dependencies
Run in the project directory:
```powershell
npm.cmd install
```
*(On Windows PowerShell, use `npm.cmd` if PowerShell execution policy restricts `.ps1` scripts).*

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```powershell
Copy-Item .env.example .env
```
Inside `.env`:
```ini
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/resumecraft
GEMINI_API_KEY=your_gemini_api_key_here
```

> **Note on MongoDB**: If you have MongoDB installed locally, ensure it is running (`mongod`). If MongoDB is not running, ResumeCraft will automatically run in local memory mode so you can test all features without interruption!
>
> **Note on Gemini API**: Get a free API key at [Google AI Studio](https://aistudio.google.com/app/apikey). If left empty, the application functions normally using the transparent deterministic ATS engine.

### 4. Start the Application
```powershell
node server.js
```
Open your browser and navigate to:
**`http://localhost:3000`**

---

## 📡 REST API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Returns server, MongoDB, and Gemini AI status |
| `POST` | `/api/resumes` | Create a new resume |
| `GET` | `/api/resumes` | Retrieve all saved resumes |
| `GET` | `/api/resumes/:id` | Retrieve a specific resume by ID |
| `PUT` | `/api/resumes/:id` | Update an existing resume |
| `DELETE` | `/api/resumes/:id` | Delete a resume |
| `POST` | `/api/ats/analyze` | Run ATS compatibility analysis against a job description |

---

## 🎓 Viva & Project Presentation Guide

### Common Viva Questions & Answers:

1. **Why use a single-column layout for the resume?**
   *Answer*: Many traditional Applicant Tracking Systems (ATS) read resumes top-to-bottom and can get confused by multi-column tables, text boxes, and complex graphics. A clean single-column semantic structure guarantees high readability for both automated parsers and human recruiters.

2. **How does the ATS scoring algorithm work?**
   *Answer*: It uses a transparent 5-factor weighted formula rather than an opaque black box:
   - 40% Keyword & Technical Skill Match
   - 20% Job Description Relevance & Term Frequency
   - 20% Resume Section Completeness
   - 10% Action Verbs & Structural Formatting
   - 10% Skills Coverage & Depth

3. **How is the Gemini API integrated?**
   *Answer*: The backend queries Gemini 2.5 Flash using structured JSON output. Gemini evaluates qualitative alignment, checks for missing technical nuances, and produces constructive suggestions phrased as "Consider adding...". If Gemini is unreachable or unconfigured, the system gracefully falls back to deterministic analysis.

4. **How does PDF export work without external dependencies?**
   *Answer*: We utilize CSS `@media print` rules. When the user clicks "Download / Print PDF", `window.print()` triggers the browser's native print engine. The CSS isolates the resume sheet, hides UI elements, and formats the output into standard A4 printable PDF pages.
