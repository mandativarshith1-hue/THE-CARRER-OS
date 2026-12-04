# CareerOS — Your Personal AI Career Companion

CareerOS is an AI-powered personal career ecosystem designed for college students, graduates, and career switchers across engineering, medicine, commerce, arts, science, and diploma backgrounds.

Built for the **PromptWars x InTheLoop** hackathon.

## Core Features Implemented

1. **Landing Page** — Responsive futuristic midnight UI (`#05070e` with purple, blue, and cyan accents), CareerOS branding, Orbit AI preview, and direct **Get Started** / **Explore as Guest** entry.
2. **Authentication & Guest Mode** — Supports Google Sign-In and Email/Password via Firebase Auth (when `VITE_FIREBASE_*` env vars are configured) plus seamless **Guest Exploration** and a clearly labelled local development fallback when Firebase keys are not present. Guest work migrates automatically upon signing in.
3. **Guided Onboarding** — Collects name, education level, academic/professional stream, interests, current skills, strengths, ambitions, and weekly learning hours; saves locally (and to Firestore when signed in).
4. **Career Discovery** — Analyzes the user profile via the backend Gemini AI service (`/api/ai/career-discovery`) or a clearly labelled **Offline Preview Fallback** when `GEMINI_API_KEY` is absent, returning 5 tailored career matches with required skills, rationale, progression paths, and side-by-side comparison.
5. **Smart Career Roadmap** — Generates personalized milestones and daily/weekly/monthly tasks calibrated to the user's weekly hours, with task completion persistence and XP tracking.
6. **Skill Development** — Adaptive lesson studio (`beginner` / `intermediate` / `advanced`) powered by `/api/ai/lesson`, featuring key concepts with practical examples, hands-on practice exercises, interactive mastery quizzes with instant explanations & deduplicated XP, and clearly separated verified third-party learning resources.
7. **Project Studio** — AI project idea generator (`/api/ai/project-ideas`), custom project creation, step-by-step guidance checklists, build notes, portfolio summaries, status tracking (`planned` / `in_progress` / `completed` with deduplicated `+80 XP`), and a completed Portfolio Showcase view.
8. **Professional Identity** — Structured Resume Builder synced with CareerOS profile, skills, projects, and badges, AI summary/bullet polish (`/api/ai/resume-assist`), live A4 preview & downloadable PDF export (`jspdf`), LinkedIn Headline & About optimizer, and an interactive Mock Interview Studio (`/api/ai/interview/questions`, `/api/ai/interview/evaluate`).
9. **Orbit AI Floating Orb** — Draggable glowing orb visible across the workspace; opens an interactive text chat panel aware of the user's profile, selected career, and pending tasks, with confirmed action proposals.
10. **Command Center Dashboard** — Displays active career target, transparent Career Readiness Index, roadmap completion, focus tasks, weekly activity, and next recommended action.

## Simplified / Post-MVP Modules

The following secondary areas remain simplified in this stage:
- **Opportunity Radar**: Verified official portals only with application status tracking (no fabricated job listings; search/filter and live API feeds planned next).
- **Orbit AI Voice**: Text interaction is active; Web Speech voice input/output is deferred for post-MVP.

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, jsPDF
- **Backend API**: Node.js, Express, `@google/genai` (server-side Gemini calls, rate limiting, input sanitization)
- **Persistence & Auth**: Firebase Auth + Cloud Firestore (with `localStorage` guest persistence & fallback)
- **Deployment Ready**: `firebase.json` + `firestore.rules` + `Dockerfile` (Google Cloud Run)

## Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Optional: copy `.env.example` to `.env` and add your server-side `GEMINI_API_KEY` (and optional `VITE_FIREBASE_*` values). Without `.env`, CareerOS runs cleanly in **Guest + Offline Preview Mode** without blocking the UI.
   ```bash
   cp .env.example .env
   ```
3. Start both the Express API server (`:8787`) and Vite frontend (`:5173`):
   ```bash
   npm run dev
   ```
   *(On Windows PowerShell if `npm.ps1` script execution is restricted, run `npm.cmd run dev`.)*

4. Build for production:
   ```bash
   npm run build
   ```

## Environment Variables

See [`.env.example`](./.env.example) for the full list. Never expose `GEMINI_API_KEY` in `VITE_*` variables or frontend code.

## Deployment

- **Google Cloud Run**: Build and deploy using the included `Dockerfile` (serves both built `dist/` static frontend and `/api/*` backend on port `8080`).
- **Firebase**: Deploy Firestore security rules (`firestore.rules`) and Hosting (`firebase.json`) via Firebase CLI.
