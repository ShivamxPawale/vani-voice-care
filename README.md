# Vani Voice Care

Build "Vani", a mobile-first React + Vite + Tailwind CSS web application (PWA-ready, works in Chrome) that serves as a voice-first antenatal visit logger for ASHA and Anganwadi workers in India. It listens during a home visit, fills a structured health form live from Hindi/Hinglish speech, flags danger signs deterministically, and prompts for missing checks. It records and alerts, and NEVER diagnoses.

---
1. MANDATORY DEPLOYMENT & ZERO-KEY REQUIREMENTS
- Include a production-ready `Dockerfile` and `docker-compose.yml` that builds and serves the app on port 3000 (`ports: - "3000:3000"`). Running `docker compose up` must immediately open Vani's main screen at http://localhost:3000 (not a default server page).
- Include a `.env.example` file with placeholder values (e.g., `VITE_OPENAI_API_KEY=your_key_here`).
- ZERO-KEY STARTUP: The app MUST start and run fully without a `.env` file or any API keys.
  - If `VITE_OPENAI_API_KEY` is not set, display a small non-blocking banner: "API key not set — running in Local Hinglish Parser mode" and automatically use a built-in, custom JavaScript Hinglish/Hindi rule-based NLP extractor (regex + Hindi number normalizer like "ek sau chalees" / "aathva" -> digits) so every feature works 100% locally without keys.
  - If an API key is provided, optionally call the OpenAI API for JSON extraction, falling back to the local parser on error.
- Write clean, modular, original code (well over 300 lines across components, parser, rules engine, and state machine).

---
2. USERS, UI & ACCESSIBILITY
- Target users: Rural ASHA/Anganwadi workers speaking Hindi and Hinglish (e.g., "BP", "iron tablet", "soojan", "TT").
- Design: Mobile-first layout (centered mobile frame on desktop, full-screen on mobile), large touch targets, high-contrast big text, minimal clutter.
- Bilingual labels: Devanagari (Hindi) primary labels with English field names underneath.
- Visible privacy footer on all screens: "Listening only after activation. Data stays on this device."
- Every spoken prompt must also appear as clearly visible on-screen text.
- Include a top tab bar to switch between: (1) "Visit / निरीक्षण" (ASHA view) and (2) "Supervisor / ANM" (saved visits & high-risk flags list, pre-seeded with 3 mock patients—no real patient data).

---
3. VOICE FLOW (STEP-BY-STEP STATE MACHINE)
- Screen 1 (Ready):
  - Consent reminder at top: "परिवार से अनुमति लें (Ask the family's permission)".
  - One giant microphone button labeled "निरीक्षण शुरू करें बोलें (Tap & say to start)".
  - A prominent "Demo Mode (No Mic)" button that runs a realistic simulated visit step-by-step with pre-filled Hinglish narration ("Sunita, aathva mahina, BP 140/90, pair mein soojan hai, iron ki goli di") so evaluators without a microphone can test the entire flow.
- Step 1 (Activation):
  - Use the browser's Web Speech API (`SpeechRecognition` set to `hi-IN`, continuous mode).
  - Nothing is transcribed or stored until the activation phrase "निरीक्षण शुरू करें" (or "nirikshan shuru karein" / tap-to-start fallback) is detected.
  - On activation, play a soft Web Audio API chime, speak "ठीक है, बोलिए" using `window.speechSynthesis` (Hindi voice), and transition to the Live Capture screen.
- Step 2 (Live Capture):
  - Stream the live transcript on screen; allow tapping any word to edit/correct it.
  - Show a live microphone noise/volume indicator bar (using Web Audio `AnalyserNode`) and a "Pause / रोकें" button for when family members speak, plus a Push-to-Talk fallback button.
  - Extract speech into this exact JSON schema:
    `{ name, age, pregnancy_month, bp_systolic, bp_diastolic, weight_kg, symptoms: [], iron_tablets_given: boolean, tt_vaccine_status, next_visit_date, household_illness }`.
  - Highlight each form field briefly as it populates live. Show low-confidence or edited fields in amber.
- Step 3 (Deterministic Danger Flag Engine):
  - Store rules in an editable `src/config/dangerRules.json` file (NOT LLM-driven).
  - Run the rule checker after every field update. Starter rules:
    1. `bp_systolic >= 140` or `bp_diastolic >= 90` combined with swelling/soojan
    2. Heavy bleeding ("bleeding" / "khoon")
    3. No fetal movement ("bachcha nahi hil raha" / "no movement")
  - When triggered, show a bold red banner: "रेफर करें / फॉलो-अप ज़रूरी (Refer or follow up) — Vani diagnose nahi karta." and speak the alert once.
- Step 4 (Plausibility & Noise Guards):
  - Reject implausible values (e.g., BP > 250 or < 60, weight < 30 kg). Do not save them; prompt: "BP [value] सुना। क्या यह सही है?"
  - If transcript confidence is low, prompt: "आवाज़ साफ़ नहीं है, दोबारा बोलिए" and keep previous values unchanged.
- Step 5 (End & Missing-Field Checklist):
  - When the worker says "निरीक्षण खत्म" (or taps "End Visit"), compare the form against a fixed required-fields checklist (`weight_kg`, `household_illness`, `tt_vaccine_status`).
  - Speak only the missing checklist items (e.g., "वज़न दर्ज नहीं है। घर में कोई और बीमार है?"). Allow her to answer by voice (or Demo Mode button) to fill the gaps.
- Step 6 (Read-back & Voice Confirmation):
  - Vani reads back the key recorded facts in Hindi (e.g., "सुनीता, आठवां महीना, BP 140/90, पैरों में सूजन, आयरन दी। सही है?").
  - Wait for "हाँ" (or Confirm button) to save, or "नहीं, BP 130/90" to correct. Nothing saves without explicit confirmation.
- Step 7 (Save & Supervisor View):
  - Save the confirmed record to `localStorage`, show "सहेजा गया (Saved)", and display the record (with any red danger flags highlighted at the top) in the Supervisor / ANM tab.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/90f34f88-ae8c-4f90-a6ed-7edd1dcf0794).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
