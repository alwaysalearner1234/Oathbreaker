# The Iron Council

A dark-fantasy political strategy and betrayal web game inspired by *Game of Thrones*. Rule for ten pivotal turns across the seasons, balance the realm's fragile pillars, interrogate your Small Council, and uncover treason before a conspirator seizes the Iron Throne.

---

## Features

- **10-Turn Political Survival:** Manage four Realm Bars (`Treasury`, `Army`, `Public Loyalty`, and `Crown Authority`) from `0` to `100`. Letting any pillar fall to `0` collapses the kingdom.
- **Four Small Council Archetypes:**
  - **Lord Malakor Vance — Master of Whisperers:** Speaks in riddles and values secrets; grows hostile if excluded from intelligence.
  - **Lord Aurelius Lann — Master of Coin:** Cold financier; plots if `Treasury` drops below `30`.
  - **Ser Torvald Clegane — Master of War:** Aggressive commander; turns treacherous if `Army` drops below `30` or the Crown shows weakness.
  - **High Septon Corvin — Voice of the Faith:** Moralist power-broker; plots if `Public Loyalty` erodes or you rule by pure cruelty.
- **Hidden Betrayal Mechanics:** Each councilor carries a server-side `betrayal_meter` (`0–100`) hidden from the player. Reaching `100` triggers a coup. Sharp interrogations and secret deals reveal clues in your **Secret Intel** drawer so you can expose and arrest the true traitor.
- **Four Diplomatic Action Modes:** `Issue Decree`, `Interrogate Councilor`, `Strike Secret Deal`, and `Accuse of Treason`—each paired with free-text input and quick tactical suggestions.
- **Ink & Parchment / Obsidian Night Themes:** Dual light/dark chronicle aesthetic with `Cinzel`, `Source Serif 4`, and `JetBrains Mono` typography plus custom inline SVG house sigils and royal seals.
- **Voice Narration & Sound Feedback:** Optional server-side text-to-speech narration per councilor (`Listen` buttons) and synthesized Web Audio wax-seal/chime feedback.
- **Reign Chronicles & MCP Companion:** Completed reigns are saved in `localStorage` under **Chronicles**, and an HTTP JSON-RPC `/mcp` endpoint exposes `get_realm_status` and `read_secret_intel`.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons, inline SVGs
- **Backend:** Node.js, Express 4, Vite middleware (dev) / static `dist/` serving (production)
- **AI & TTS:** Server-side `@google/genai` (`gemini-4-hydrogen` & `gemini-3.8-flash-lite-tts`) with optional VexAPI (`https://api.arioron.com/v1`) routing when `VEX_API_KEY` is configured

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and provide at least one AI key:

```env
GEMINI_API_KEY="your_gemini_api_key"
# Optional: route turns and TTS through VexAPI instead of Gemini
VEX_API_KEY=""
APP_URL="http://localhost:3000"
```

### 3. Run in Development

```bash
npm run dev
```

The app and API server run together on `http://localhost:3000`.

### 4. Production Build & Type Check

```bash
npm run lint
npm run build
npm start
```

---

## API & MCP Endpoints

- `POST /api/game/new` — Initialize a new 10-turn reign and generate Turn 1's opening crisis.
- `GET /api/game/:sessionId` — Restore an active reign session.
- `POST /api/game/turn` — Resolve a player's decree, interrogation, secret deal, or treason accusation (1 AI call per turn).
- `POST /api/tts` — Synthesize voice narration for a crisis or councilor statement.
- `GET / POST /mcp` — Lightweight MCP endpoint exposing `get_realm_status` and `read_secret_intel`.

---

## Project Structure

```text
├── server.ts                    # Express server, AI Game Master, hidden betrayal state, TTS & MCP routes
├── index.html                   # HTML shell and Google Fonts (Cinzel, Source Serif 4, JetBrains Mono)
├── src/
│   ├── App.tsx                  # Main application shell, theme switch, voice narration, Reign History
│   ├── index.css                # Tailwind v4 configuration and typography tokens
│   ├── types/game.ts            # Shared TypeScript interfaces for game state and AI schema
│   ├── utils/soundFx.ts         # Web Audio API sound effects
│   └── components/
│       ├── Sigils.tsx           # Inline SVG crests, wax seal, and councilor house sigils
│       ├── RealmSidebar.tsx     # Turn/season ledger, 4 Realm Bars, Council roster, Secret Intel drawer
│       ├── CouncilChamber.tsx   # Crisis banner, council debate feed, and player action bar
│       └── Modals.tsx           # How to Play, Royal Chronicles, and Epilogue modals
```
