# AI Study Assistant (MERN + Google Gemini) 🤖📚

A full-stack **MERN (MongoDB, Express.js, React.js, Node.js)** AI-powered learning platform where subjects, deep textbook-style lessons, adaptive quizzes, flashcards, study plans, notes, and summaries are dynamically generated using the **Google Gemini API**, secured with **JWT authentication** and **bcrypt**, and synced per user in **MongoDB Atlas**.

🌐 **Live Demo:** [https://ai-study-assistant-23tf.onrender.com](https://ai-study-assistant-23tf.onrender.com)

---

## ✨ Features

### 🤖 100% Gemini-Powered Learning
- **AI Subject Roadmaps & Custom Subjects:** Generates full syllabus roadmaps (`DSA`, `COA`, `DBMS`, `CN`, `OS`, `PYTHON`) or any custom subject you enter (e.g., Machine Learning, React, System Design), cached in MongoDB with on-demand regeneration.
- **Deep Topic Chapters:** Opening any topic generates an in-depth multi-section lesson including an introduction, core sub-concepts, detailed Markdown theory & architecture, key exam takeaways, worked code/numerical examples, complexity analysis, real-world applications, exam/interview tips, and **3 practice MCQs**.
- **Configurable AI Quiz Generator:** Choose subject, optional topic focus, difficulty (`Easy`, `Medium`, `Hard`, `Mixed`), and **exact number of questions (`1–25`)** with instant explanations and score tracking.
- **AI Study Tutor:** Interactive concept explanations with step-by-step breakdowns and code examples.
- **AI Notes Generator:** Exam-ready notes with definitions, examples, and probable exam questions.
- **AI Flashcards:** Generate `3–20` interactive flip cards for quick revision.
- **AI Study Planner:** Generates personalized day-by-day study schedules from your syllabus, exam date, and daily study hours.
- **AI Summarizer:** Condenses lengthy notes into concise revision sheets.
- **AI Study Coach:** Personalized next-step dashboard recommendations based on your progress and quiz score.

### 👤 User Accounts, Cloud Sync & UI
- **Email & Password Authentication:** Register, sign in, change password, and manage sessions securely.
- **Cloud Progress Sync:** Tracks completed topics, quiz scores, and DST-safe daily study streaks per user in MongoDB.
- **My Saved Study Library:** Save AI explanations, notes, lessons, plans, and summaries to MongoDB with category filtering and deletion.
- **Responsive Design & Themes:** Fully responsive navbar (with mobile/tablet drawer menu) and persistent Dark / Light modes.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React.js 19, Vite 6, `marked`, `DOMPurify`, Responsive CSS3 |
| **Backend** | Node.js, Express.js 5, REST API |
| **Database** | MongoDB / MongoDB Atlas, Mongoose 9 |
| **Authentication & Security** | JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `express-rate-limit`, CORS |
| **AI Integration** | Google Gemini API (`gemini-3.5-flash-lite` with `gemini-3.8-flash` fallback & resilient JSON repair) |
| **Deployment** | Render (Full-Stack Node + React) & GitHub Actions (GitHub Pages) |

---

## 🔐 Security Architecture

- **Password Security:** `bcryptjs` hashing (cost factor 12), strong password complexity enforcement, timing-safe login verification, and temporary 15-minute lockout after 5 consecutive failed login attempts.
- **JWT + Refresh Token Rotation:** Short-lived HS256 access tokens (`15m`) paired with rotating refresh tokens (`7d`) stored as SHA-256 hashes in MongoDB (with reuse detection and automatic session revocation on logout or password change).
- **HTTP & Database Hardening:** `helmet` CSP/security headers, strict CORS allowlist, recursive NoSQL operator sanitization (`$` / prototype-pollution stripping), `trust proxy` configuration, IDOR-scoped queries (`userId`), and route-specific rate limiters (`authLimiter`, `aiLimiter`, `apiLimiter`).
- **XSS Protection:** All AI Markdown output is sanitized via `DOMPurify` before rendering.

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
│   │   ├── auth.js
│   │   └── security.js
│   ├── models/
│   │   ├── User.js
│   │   ├── RefreshToken.js
│   │   ├── StudyProgress.js
│   │   ├── StudyHistory.js
│   │   └── AiContentCache.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── study.js
│   │   └── ai.js
│   ├── services/gemini.js
│   └── utils/
│       ├── tokens.js
│       └── validators.js
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── components/
        ├── context/AuthContext.jsx
        ├── services/api.js
        ├── styles/app.css
        └── utils/markdown.js
```

---

## ⚙️ Getting Started Locally

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/rajkushwahapvt-design/AI-Study-Assistant.git
cd AI-Study-Assistant
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure Environment (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and set:
```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_FALLBACK_MODEL=gemini-3.8-flash
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/ai_study_assistant
JWT_ACCESS_SECRET=your_64_char_random_hex_secret
JWT_REFRESH_SECRET=your_different_64_char_random_hex_secret
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
```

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

## ☁️ Deployment (Render + MongoDB Atlas)

1. Create a free **MongoDB Atlas** cluster and allow network access (`0.0.0.0/0`).
2. On **Render**, connect this repository (or use [render.yaml](render.yaml)) with:
   - **Build Command:** `npm run build`
   - **Start Command:** `npm start`
   - **Environment Variables:** `MONGODB_URI`, `GEMINI_API_KEY`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `NODE_ENV=production`

---

## 👨‍💻 Author

**Raj Kushwaha**  
B.Tech Computer Science (AI & ML) Student

- GitHub: [rajkushwahapvt-design](https://github.com/rajkushwahapvt-design)
- LinkedIn: [Raj Kushwaha](https://linkedin.com/in/raj-kushwaha-1021a1329/)

---

⭐ If you find this project useful, consider giving it a star!
