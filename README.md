# AI Study Assistant (MERN + Google Gemini) 🤖📚

A full-stack, **multi-page MERN (MongoDB, Express.js, React.js, Node.js)** AI-powered study platform where users sign in to a modular **Feature Block Dashboard** and open every AI study tool in its own dedicated interactive web workspace powered by the **Google Gemini API**, secured with **JWT authentication** and **bcrypt**, and synced per user in **MongoDB Atlas**.

🌐 **Live Demo:** [https://ai-study-assistant-23tf.onrender.com](https://ai-study-assistant-23tf.onrender.com)

---

## ✨ Features

### 🧩 Multi-Page Workspace & Interactive Web UI
- **Dashboard Feature Blocks (`/`):** After signing in, students see live streak/progress cards, a Gemini AI Study Coach banner, and **9 clickable feature blocks** that navigate directly to dedicated pages (`react-router-dom`).
- **AI Subjects & Tabbed Deep Chapters (`/subjects`):** Generates full syllabus roadmaps (`DSA`, `COA`, `DBMS`, `CN`, `OS`, `PYTHON`) or any custom subject, with **5 interactive lesson tabs** (*Overview & Sub-Concepts*, *Deep Notes*, *Example & Complexity*, *Applications & Tips*, *Quick Check MCQs*).
- **Dynamic AI Quiz Arena (`/quiz`):** Split-view quiz builder and live interactive arena supporting custom subject, optional topic, difficulty (`Easy`, `Medium`, `Hard`, `Mixed`), and **exact number of questions (`1–25`)** with progress tracking and explanations.
- **AI Study Tutor (`/tutor`):** Split-screen workspace with quick-starter prompt chips, **Web Cards / Tabbed View** switcher, copy toolbar, and MongoDB save.
- **AI Notes Generator (`/notes`):** Generates structured web cards for introductions, concepts, examples, and probable exam questions.
- **AI Flashcards (`/flashcards`):** Generates `3–20` interactive flip cards with deck progress tracking.
- **AI Study Planner (`/planner`):** Builds an interactive phase-by-phase timetable with **completion checkboxes** and live phase progress bar.
- **AI Summarizer (`/summarizer`):** Condenses lengthy study material into interactive summary, definition, formula, and exam-point cards.
- **My Saved Study Library (`/library`):** Searchable, category-filterable MongoDB vault with a clean **Reader Modal**.
- **Progress & Mastery Analytics (`/progress`):** Overall curriculum progress, daily study streak, quiz score, and **per-subject mastery bars**.

### 🔐 Security Architecture
- **Password Security:** `bcryptjs` hashing (cost factor 12), strong password complexity enforcement, timing-safe login verification (`DUMMY_PASSWORD_HASH`), and 15-minute lockout after 5 consecutive failed attempts.
- **JWT + Refresh Token Rotation:** Short-lived HS256 access tokens (`15m`) paired with rotating refresh tokens (`7d`) stored as SHA-256 hashes in MongoDB (with reuse detection, single-flight frontend refresh lock, and automatic revocation on logout/password change).
- **HTTP, DB & XSS Hardening:** `helmet` CSP/security headers, strict CORS allowlist, `trust proxy` support, recursive NoSQL operator sanitization, IDOR-scoped MongoDB queries (`userId`), route-level rate limiters (`authLimiter`, `aiLimiter`, `apiLimiter`), and `DOMPurify` Markdown sanitization.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React.js 19, React Router (`react-router-dom`), Vite 6, `marked`, `DOMPurify`, Responsive CSS3 |
| **Backend** | Node.js, Express.js 5, REST API |
| **Database** | MongoDB / MongoDB Atlas, Mongoose 9 |
| **Authentication & Security** | JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `express-rate-limit`, CORS |
| **AI Integration** | Google Gemini API (`gemini-3.5-flash-lite` with `gemini-3.8-flash` fallback & resilient JSON repair) |
| **Deployment** | Render (Full-Stack Node + React) & GitHub Actions (GitHub Pages) |

---

## 📡 API Endpoints Overview

### Auth (`/api/auth`)
- `POST /api/auth/register` — Create account & initialize study progress
- `POST /api/auth/login` — Sign in with email & password
- `POST /api/auth/refresh` — Rotate refresh token & issue new access token
- `POST /api/auth/logout` — Revoke current refresh token
- `GET /api/auth/me` — Fetch authenticated user profile & progress
- `POST /api/auth/change-password` — Update password & revoke prior sessions

### Study Progress & Library (`/api/study`, JWT protected)
- `GET / PUT / DELETE /api/study/progress` — Read, sync, or reset user progress & streak
- `GET / POST / DELETE /api/study/history` — List, save, or delete saved study materials

### Gemini AI (`/api/ai` & `/api/generate`, JWT + rate-limit protected)
- `POST /api/ai/subjects` — Generate core or custom subject roadmaps
- `POST /api/ai/topic-detail` — Generate deep multi-section topic chapters + 3 practice MCQs
- `POST /api/ai/quiz` — Generate `1–25` MCQs by subject, topic, and difficulty
- `POST /api/ai/flashcards` — Generate `3–20` flashcards
- `POST /api/ai/recommendation` — Generate personalized dashboard recommendation
- `POST /api/generate` — General Gemini generation (Tutor, Notes, Planner, Summarizer)
- `GET /api/health` — Backend health check

---

## 📁 Project Structure

```text
AI-Study-Assistant/
├── package.json
├── render.yaml
├── .gitignore
├── .github/workflows/
│   └── deploy-pages.yml
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   ├── config/db.js
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/gemini.js
│   └── utils/
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── components/
        │   ├── Dashboard.jsx
        │   ├── PageHeader.jsx
        │   ├── Navbar.jsx
        │   ├── Hero.jsx
        │   ├── Footer.jsx
        │   ├── SubjectsSection.jsx
        │   ├── QuizSection.jsx
        │   ├── AIToolsSuite.jsx
        │   ├── AIFlashcardsSection.jsx
        │   ├── SavedLibrarySection.jsx
        │   ├── ProgressSection.jsx
        │   ├── AuthModal.jsx
        │   └── AccountModal.jsx
        ├── context/AuthContext.jsx
        ├── services/api.js
        ├── styles/app.css
        └── utils/markdown.js
```

---

## ⚙️ Getting Started Locally

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/rajkushwahapvt-design/ai_study_assistant.git
cd ai_study_assistant
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure Environment (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and set `GEMINI_API_KEY`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET`.

### 3. Run in Production Mode (Single Express Server)
```bash
npm run build:frontend
npm run dev:backend
```
Open `http://localhost:3000`.

### 4. Run in Development Mode (Vite HMR + Express API)
```bash
# Terminal 1
npm run dev:backend

# Terminal 2
npm run dev:frontend
```
Open `http://localhost:5173`.

---

## 👨‍💻 Author

**Raj Kushwaha**  
B.Tech Computer Science (AI & ML) Student

- GitHub: [rajkushwahapvt-design](https://github.com/rajkushwahapvt-design)
- LinkedIn: [Raj Kushwaha](https://linkedin.com/in/raj-kushwaha-1021a1329/)

---

⭐ If you find this project useful, consider giving it a star!
