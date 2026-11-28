# Vani — Voice-First Visit Logger for ASHA & Anganwadi Workers

**Vani** is a mobile-first, voice-first antenatal visit logger built for India's ~10 lakh+ ASHA (Accredited Social Health Activist) and Anganwadi workers. Instead of filling out multiple paper registers or typing into complex English-labelled forms after a long day of door-to-door visits, workers speak naturally in Hindi and Hinglish *during* the home visit.

Vani listens only after consent and activation, populates structured health fields live on screen, flags deterministic danger signs without diagnosing, prompts for missing checklist items, reads back key facts for voice confirmation, and logs high-risk alerts for the ANM/Supervisor—all before the worker leaves the doorstep.

---

## Quick Start (Docker — Recommended)

Vani is packaged as a single-container application that runs **out of the box with zero API keys and no `.env` file required**.

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or Docker Engine with Docker Compose)
- Google Chrome (recommended for Web Speech API support)

### Run with One Command
1. Clone the repository and enter the project folder:
   ```bash
   git clone "https://github.com/tanvi-hub-tech/vani-voice-care"
   cd vani-voice-care
Start the application (no .env file needed):Bashdocker compose up --build
Open Google Chrome and visit:Plaintexthttp://localhost:3000

Testing without a microphone: Click the Demo Mode button on the main screen to run a complete simulated visit ("Sunita, aathva mahina, BP 140/90, pair mein soojan hai, iron ki goli di") with live form extraction, danger-sign flagging, missing-field prompts, readback confirmation, and Supervisor dashboard logging.
Optional: Environment VariablesIf you want to enable optional cloud LLM extraction instead of the built-in local Hinglish parser, copy .env.example to .env and add your key:Bashcp .env.example .env
If no .env file or API key is present, Vani automatically runs in Local Hinglish Parser mode with full functionality.Local Development (Without Docker)If you prefer running the dev server directly:Bashbun install && bun run dev
# or using npm:
npm install && npm run dev

# Workflow
Core Workflow (7-Step Voice State Machine)
Consent & Activation: Displays "परिवार से अनुमति लें" (Ask the family's permission). Nothing is transcribed or stored until the activation phrase ("निरीक्षण शुरू करें") or tap-to-start trigger is used.

Live Capture: Streams Hinglish speech to screen, normalizes Hindi numbers ("ek sau chalees" → 140, "aathva" → 8), and populates structured antenatal fields live.

Deterministic Danger-Sign Flagging: Runs a rule-based engine (src/config/dangerRules.json)—never an LLM—to flag high-risk patterns (e.g., BP ≥ 140/90 + swelling, heavy bleeding, no fetal movement) with a red "रेफर करें / फॉलो-अप ज़रूरी — Vani diagnose nahi karta" banner.

Plausibility & Noise Guards: Rejects implausible values (e.g., BP > 250 or < 60, weight < 30 kg) and monitors background noise levels via Web Audio API.

Missing-Field Checklist: On "निरीक्षण खत्म", checks against a fixed guideline checklist and prompts only for missing required items.

Voice Readback & Confirmation: Reads back recorded facts in Hindi. Nothing is saved without explicit "हाँ" (confirm) approval.

Save & Supervisor View: Saves locally and surfaces flagged high-risk visits at the top of the Supervisor / ANM tab.

# Tech Stack & Why We Chose It
Frontend & Build (React, TypeScript, Vite, Tailwind CSS): Enables fast mobile-first UI development with modular state management and strong type safety for structured medical form schemas.

Speech-to-Text (Browser Web Speech API — hi-IN): Requires zero API keys, zero server round-trips, and works instantly in Chrome so the prototype runs reliably without paid credentials.

Text-to-Speech (Browser speechSynthesis — hi-IN): Delivers immediate Hindi voice prompts, danger-sign alerts, and readback locally with no external TTS setup.

Audio Monitoring (Browser Web Audio API — AnalyserNode): Powers the live background-noise meter and soft activation chime natively in the browser.

NLP Extraction (Custom Local Hinglish Parser + Optional LLM): Combines src/lib/vani/parser.ts and hindiNumbers.ts to guarantee 100% zero-key functionality during evaluation, while supporting optional cloud LLM upgrades via .env.

Safety / Alert Engine (Deterministic JSON Rules — src/config/dangerRules.json): Keeps clinical red flags auditable, predictable, and completely free of LLM hallucinations.

Storage (Browser localStorage with 3 mock patients): Eliminates database container overhead while preserving saved visits across reloads for the ANM/Supervisor view.

Containerization (Single-container Docker + docker-compose.yml): Ensures reliable one-command startup on port 3000 across any machine.

# Prototype Limitations
Browser-Dependent Voice Quality: Relies on Chrome's built-in Web Speech API, which requires an active internet connection and can struggle with heavy rural accents, regional dialects beyond Hindi/Hinglish, or noisy environments.

No Cloud Backend or Real Sync: All visit records and Supervisor/ANM alerts are stored locally in localStorage on the same device using mock patient data.

Single Visit Type: Scoped strictly to Antenatal Checkups (ANC) rather than newborn care, immunization schedules, or postnatal visits.

Rule-Based Local Extraction: Without an external LLM key, the local Hinglish parser handles structured antenatal phrases well but is less flexible than a fine-tuned Indic speech/NLP model on unstructured conversational speech.

No Authentication or Encryption: Built with mock data only; lacks role-based login, audit logs, and healthcare-grade encryption.

# Why We Kept It Limited to This
Validate the Core Voice-First Loop First: The primary risk in building for ASHA workers is usability, not backend scaling. Scoping to a single visit type (antenatal checkups) let us focus on getting consent-first activation, Hinglish capture, deterministic flagging, and voice readback right.

Zero-Key, One-Command Reliability: Hackathon prototypes often fail when evaluators lack third-party API keys or hit multi-container Docker issues. A frontend-first architecture with a built-in local Hinglish parser guarantees Vani starts cleanly and demonstrates the full workflow on any machine.

Clinical Safety Over AI Hype: Keeping danger-sign detection strictly rule-based and non-diagnostic from day one establishes the exact safety boundary required before adding heavier AI models.

# Expectations for the Full-Fledged Production Application
When transitioning Vani from a hackathon prototype to a real-world rural health deployment, the core voice workflow and deterministic safety engine remain the same, while the underlying infrastructure upgrades to:

Native Android App (Kotlin / React Native): Optimized for budget Android phones with true offline-first operation, background audio control, and low-RAM performance.

Indic Voice AI + Offline Fallback: Production Speech-to-Text and Text-to-Speech powered by Indic-specialized models (e.g., Sarvam AI for noisy code-switched Hindi/Marathi/regional dialects) paired with an on-device Whisper fallback so visits work seamlessly in zero-network villages.

Offline-First Sync & Backend: On-device encrypted SQLite / Room DB that queues visits offline and automatically syncs via a secure backend (FastAPI / Node.js + PostgreSQL) to the ANM/PHC dashboard once connectivity returns.

Expanded Clinical Modules: Full support for Postnatal Care (PNC), newborn visits, vaccination tracking, and multi-language regional packs (Marathi, Bhojpuri, Bengali, Tamil, etc.).

Government Integration & Compliance: Integration with NHM (National Health Mission) and ABDM (Ayushman Bharat Digital Mission) registries, role-based access control (ASHA / ANM / Medical Officer), consent audit trails, and full DPDP Act compliance for sensitive health data.
