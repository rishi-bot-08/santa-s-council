# 🎅 Santa's Gift Council

**Three Elves. Three Personalities. One Perfect Gift.**

An interactive, AI-powered Christmas workshop experience where three distinct elves—**Oliver** (Practical), **Bella** (Sentimental), and **Zippy** (Chaotic)—propose tailored gifts in Indian Rupees (INR), debate their merits around a candlelit Christmas table, and let **Santa Claus** crown the winning recommendation.

---

## ✨ Features

- **Enter Santa's Magical Workshop (Landing Experience):** Animated snowfall, twinkling Christmas string lights, waving Santa illustration, interactive surprise gift box, and animated character profiles for Oliver, Bella, and Zippy.
- **Letter to Santa (Recipient Form):** Collects recipient name, age, relationship, selectable interest chips + custom hobbies, personality traits, occasion, INR budget tier (`Under ₹500` to `Above ₹5,000`), and optional clues—with friendly inline validation, progress bar, and local draft preservation.
- **AI Gift Generation Engine:** Generates three separate recommendations using personality-specific system instructions on the Express backend, validating that every price respects the selected INR budget tier.
- **Side-by-Side Comparison & Quick Budget Switching:** Compare all three picks, verify budget compliance, switch INR budget tiers, or regenerate fresh recommendations on demand.
- **The Great Elf Debate:** Live animated Christmas table arena with typing speech bubbles, character reactions (gasp, laugh, eye-roll, cheer), active speaker spotlighting, playback controls, and full transcript.
- **Santa's Final Decision & Celebration:** Golden throne reveal with animated gift-box opening, celebratory confetti, optional Web Audio jingle bells, 5-criteria evaluation rubric, elf reactions, clipboard/Web Share sharing, and local gift history.

---

## 🛠️ Technology Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, Lucide React
- **Backend:** Node.js, Express, Zod validation
- **AI Integration:** `@google/genai` SDK via clean server-side provider layer (`server/ai/geminiProvider.ts`)
- **Persistence:** Browser `localStorage` for form draft preservation and saved gift history

---

## 🚀 Installation & Running Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables (optional for Live AI):**
   Copy `.env.example` to `.env` and add your server-side `GEMINI_API_KEY`:
   ```bash
   cp .env.example .env
   ```

3. **Start the development server (runs Express + Vite on port 3000):**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

4. **Production build & start:**
   ```bash
   npm run build
   npm start
   ```

---

## 🔑 API Configuration & Demo Mode

- **Live AI Mode:** Set `GEMINI_API_KEY` in your server environment (`.env` or hosting provider secrets). All AI calls execute strictly on the server (`/api/council/gifts`, `/api/council/debate`, `/api/council/decision`) and never expose keys to client JavaScript.
- **Demo Mode:** If `GEMINI_API_KEY` is not set—or if you select **Continue in Demo Mode** during an upstream API error—the backend automatically runs `server/ai/demoEngine.ts`, returning personalized sample recommendations, a tailored debate, and a reasoned Santa verdict clearly labelled **Demo Mode** throughout the UI.
