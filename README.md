# ⚡ PoseFit Arcade

> **Webcam-Powered AI Fitness Arcade Game using TensorFlow.js and MoveNet**

PoseFit Arcade turns your webcam into an interactive arcade workout arena. Using in-browser neural pose estimation with TensorFlow.js and MoveNet, it tracks your body geometry in real-time, validates proper form, counts reps, builds combo multipliers, and turns fitness into a retro-cyberpunk arcade experience.

---

## 🎮 Key Features

- **10 Core Exercises Detected:**
  1. 🏋️‍♂️ **Squats** (Hips below knee depth)
  2. 💪 **Push-ups** (90° elbow depth & plank alignment)
  3. ⭐ **Jumping Jacks** (Overhead arm spread & wide feet)
  4. 🦵 **Lunges** (90° lead knee bend & rear knee drop)
  5. ⚡ **Sit-ups / Crunches** (Torso-thigh contraction)
  6. 🏃‍♂️ **High Knees** (Alternating knees to waist level)
  7. 🔥 **Bicep Curls** (Elbow flexion & peak curl)
  8. 🚀 **Shoulder Presses** (Full overhead vertical lockout)
  9. ↔️ **Side Lunges** (Lateral hip sink & straight trailing leg)
  10. 💥 **Burpees** (Stand ➔ Plank ➔ Explosive Jump)

- **AI Motion Tracking & Skeletal Overlay:**
  - 17-keypoint body tracking via MoveNet SinglePose Lightning.
  - Glowing color-coded skeleton (Green = Perfect form, Cyan = Good, Orange = Incomplete depth).
  - Jitter elimination using exponential moving average smoothing.

- **Arcade Scoring & Combo Engine:**
  - Base points + form bonuses (`PERFECT`: +150 pts, `GOOD`: +100 pts, `FAIR`: +75 pts).
  - Dynamic combo multipliers (`x1.0` ➔ `x1.5` ➔ `x2.0` ➔ `x2.5` ➔ `x3.0 MAX COMBO!`).
  - Streak milestones and calorie estimation.
  - S+, S, A, B, C, D letter grade ranking on challenge completion.
  - Persistent High Score Leaderboard stored locally in your browser.

- **Game Modes:**
  - **♾️ Free Play:** Exercise at your own pace with continuous score, streak tracking, and calorie counting.
  - **⏱️ 30-Second Challenge:** Fast-paced time-attack clock, countdown beeps, urgent alert when under 5s, final arcade grade recap.

- **Zero-Dependency Procedural Web Audio:**
  - Authentic 8-bit & 16-bit sound synthesis directly generated via Web Audio API.
  - Countdown beeps, rep chimes, combo arpeggios, urgent clock ticks, and victory fanfare.
  - Optional SpeechSynthesis voice coach.

- **🤖 Built-in Demo Simulation Mode:**
  - Test and grade all 10 exercises instantly even without a webcam or in headless/restricted environments!
  - Synthetic realistic pose trajectories demonstrate the full game loop with a single click or pressing `[D]`.

- **🔒 100% Privacy-First:**
  - All video processing and neural network inference happens entirely on your local machine inside the browser.
  - No video, images, or personal data ever leave your device or get uploaded.

---

## 🚀 Quick Start

### Option 1: Direct File Open
Simply double-click or open `index.html` in any modern web browser (Google Chrome, Edge, Firefox, Brave, Safari).

### Option 2: Local HTTP Server (Recommended)
You can start a lightweight local web server with Node.js:

```bash
# Using npx serve
npx serve .

# Or using npm start
npm start
```

Then visit `http://localhost:3000` in your browser.

---

## ⌨️ Hotkeys & Shortcuts

| Key | Action |
| --- | --- |
| `[SPACE]` | Pause / Resume current workout |
| `[D]` | Toggle Demo Simulation Mode (no camera required) |
| `[M]` | Toggle Sound On / Off |

---

## 📁 Project Architecture

```
Posefit/
├── index.html            # Main arcade arena UI, HUD overlays, & modals
├── css/
│   └── arcade.css        # Neo-retro cyberpunk arcade styling & animations
├── js/
│   ├── geometry.js       # 2D/3D vector math, 3-point angle calculation, smoothing
│   ├── audio.js          # Procedural Web Audio API sound synthesizer
│   ├── particles.js      # 2D Canvas particles, floating scores, & confetti blast
│   ├── exercises.js      # Form rules, angle thresholds, & state machines for all 10 exercises
│   ├── pose-detector.js  # MoveNet model loader, webcam streamer, & demo pose simulator
│   ├── game-engine.js    # Scoring, combo multipliers, timers, ranks, & local storage
│   └── app.js            # Main coordinator connecting DOM events to game loop
├── test/
│   └── exercises.test.js # Unit test suite validating angles & rep state machines
├── package.json          # Project metadata and npm scripts
└── README.md             # Documentation and usage guide
```

---

## 🧪 Running Unit Tests

Run the mathematical validation suite directly in Node.js:

```bash
node test/exercises.test.js
# Or
npm test
```

---

## 🏆 Scoring & Rank Table (30s Challenge)

| Reps in 30s | Grade | Title |
| --- | --- | --- |
| 22+ | **S+** | GODLIKE |
| 18 - 21 | **S** | CHAMPION |
| 14 - 17 | **A** | WARRIOR |
| 10 - 13 | **B** | ATHLETE |
| 6 - 9 | **C** | CONTENDER |
| 0 - 5 | **D** | ROOKIE |

---

## 🌐 GitHub Pages Deployment

This repository includes a GitHub Actions workflow at `.github/workflows/deploy.yml` that runs syntax checks and unit tests, then deploys the static app to GitHub Pages.

1. Push your repository to GitHub (`main` or `master` branch).
2. In your GitHub repo, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Every push to `main`/`master` (or manual run from the **Actions** tab) will automatically test and deploy the live HTTPS site (required for webcam access in production).
