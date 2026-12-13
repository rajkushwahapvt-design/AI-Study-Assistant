# AI Study Assistant (MERN + Google Gemini) 🤖📚

A full-stack **MERN (MongoDB, Express.js, React.js, Node.js)** AI-powered study platform where every subject, lesson, quiz, flashcard deck, study plan, and summary is dynamically generated using the **Google Gemini API** and secured with **JWT authentication** and **bcrypt password hashing**.

## ✨ Features

- **User Accounts & Cloud Sync (MongoDB):** Email & password registration/sign-in, study streak tracking, completed topics sync, quiz score tracking, and a personal **Saved Study Library**.
- **AI-Generated Subjects & Lessons:** Subjects, topic roadmaps, full lessons, examples, complexity notes, and practice checks generated live via Google Gemini (with support for adding custom subjects).
- **Custom AI Quiz Generator:** Choose subject, optional topic, difficulty (`Easy`, `Medium`, `Hard`, `Mixed`), and **exact number of questions (`1–25`)**.
- **AI Study Tutor, AI Notes, AI Flashcards (`3–20` cards), Study Planner & Summarizer** with sanitized Markdown rendering (`marked` + `DOMPurify`).

## 🔐 Security Architecture

- **Password Hashing:** `bcryptjs` (cost factor 12) + password complexity validation + account lockout after repeated failed attempts + timing-safe login comparison.
- **JWT Authentication:** Short-lived access tokens (`15m`) + rotating refresh tokens (`7d`) stored as SHA-256 hashes in MongoDB with reuse detection and revocation on logout/password change.
- **API Hardening:** `helmet` CSP & security headers, strict CORS allowlist, NoSQL operator sanitization, IDOR-scoped MongoDB queries, and route-level rate limiting (`express-rate-limit`).

## 📁 Project Structure

```text
AI-Study-Assistant/
├── package.json
├── .gitignore
├── backend/
│   ├── server.js
│   ├── config/db.js
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   └── utils/
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── components/
        ├── context/
        ├── services/
        ├── styles/
        └── utils/
```

## ⚙️ Getting Started

### 1. Install Dependencies
```bash
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure Environment (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and set your `GEMINI_API_KEY`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET`.

### 3. Run in Production Mode (Single Express Server)
```bash
npm run build:frontend
npm run dev:backend
```
Open `http://localhost:3000`.

### 4. Run in Development Mode (Vite HMR + Express API)
```bash
npm run dev:backend
npm run dev:frontend
```
Open `http://localhost:5173`.
