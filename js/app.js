/**
 * PoseFit Arcade - Main UI & Application Coordinator
 * Glues MoveNet detector, game loop, Web Audio, particles, and HUD together.
 */

document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const video = document.getElementById('webcam-video');
  const skeletonCanvas = document.getElementById('skeleton-canvas');
  const particleCanvas = document.getElementById('particle-canvas');
  const particleCtx = particleCanvas.getContext('2d');

  // HUD Elements
  const repCountEl = document.getElementById('hud-reps');
  const scoreEl = document.getElementById('hud-score');
  const streakEl = document.getElementById('hud-streak');
  const multiplierEl = document.getElementById('hud-multiplier');
  const comboPillEl = document.getElementById('combo-pill');
  const timerContainerEl = document.getElementById('timer-container');
  const timerEl = document.getElementById('hud-timer');
  const feedbackEl = document.getElementById('hud-feedback');
  const exerciseNameEl = document.getElementById('hud-exercise-name');
  const progressRing = document.getElementById('progress-ring-circle');
  const progressPercentEl = document.getElementById('progress-percentage');
  const metricBadgeEl = document.getElementById('metric-badge');

  // Controls & Buttons
  const startBtn = document.getElementById('btn-start');
  const pauseBtn = document.getElementById('btn-pause');
  const stopBtn = document.getElementById('btn-stop');
  const flipCamBtn = document.getElementById('btn-flip-cam');
  const cameraBtn = document.getElementById('btn-camera');
  const demoModeBtn = document.getElementById('btn-demo-mode');
  const soundBtn = document.getElementById('btn-toggle-sound');
  const guideBtn = document.getElementById('btn-open-guide');
  const leaderboardBtn = document.getElementById('btn-open-leaderboard');

  // Modals & Overlays
  const countdownOverlay = document.getElementById('countdown-overlay');
  const countdownText = document.getElementById('countdown-text');
  const gameOverModal = document.getElementById('game-over-modal');
  const guideModal = document.getElementById('guide-modal');
  const leaderboardModal = document.getElementById('leaderboard-modal');
  const closeModalBtns = document.querySelectorAll('.btn-close-modal');

  // Game Over Elements
  const finalScoreEl = document.getElementById('go-final-score');
  const finalRepsEl = document.getElementById('go-final-reps');
  const finalStreakEl = document.getElementById('go-max-streak');
  const finalCaloriesEl = document.getElementById('go-calories');
  const rankGradeEl = document.getElementById('go-rank-grade');
  const rankTitleEl = document.getElementById('go-rank-title');
  const newRecordBadgeEl = document.getElementById('go-new-record');
  const playAgainBtn = document.getElementById('btn-play-again');
  const changeExerciseBtn = document.getElementById('btn-change-exercise');

  // Exercise Grid / Selector
  const exerciseCardsContainer = document.getElementById('exercise-grid');
  const modeFreeBtn = document.getElementById('mode-free');
  const mode30sBtn = document.getElementById('mode-30s');

  let animationFrameId = null;
  let lastFrameTime = performance.now();
  let latestPoseResult = null;

  // Initialize Canvas Dimensions to match MoveNet video coordinate space
  function syncCanvasSizes() {
    const width = (poseDetector.isStreaming && video.videoWidth) ? video.videoWidth : 640;
    const height = (poseDetector.isStreaming && video.videoHeight) ? video.videoHeight : 480;
    skeletonCanvas.width = width;
    skeletonCanvas.height = height;
    particleCanvas.width = width;
    particleCanvas.height = height;
  }
  window.addEventListener('resize', syncCanvasSizes);

  // Initialize Pose Detector
  poseDetector.init(video, skeletonCanvas);

  // Build Exercise Selector Grid
  function renderExerciseSelector() {
    exerciseCardsContainer.innerHTML = '';
    Object.values(EXERCISES).forEach((ex) => {
      const card = document.createElement('div');
      card.className = `exercise-card ${ex.id === gameEngine.currentExerciseId ? 'active' : ''}`;
      card.dataset.id = ex.id;
      card.innerHTML = `
        <div class="card-icon">${ex.icon}</div>
        <div class="card-info">
          <div class="card-title">${ex.name}</div>
          <div class="card-category">${ex.category}</div>
        </div>
      `;
      card.addEventListener('click', () => {
        document.querySelectorAll('.exercise-card').forEach((c) => c.classList.remove('active'));
        card.classList.add('active');
        selectExercise(ex.id);
        audioEngine.playClick();
      });
      exerciseCardsContainer.appendChild(card);
    });
  }

  function selectExercise(id) {
    gameEngine.setExercise(id);
    poseDetector.setSimExercise(id);
    const ex = EXERCISES[id];
    exerciseNameEl.textContent = ex.name;
    feedbackEl.textContent = ex.cameraGuidance;
    metricBadgeEl.textContent = 'READY';
  }

  // Set Progress Ring SVG
  function updateProgressRing(percent) {
    if (!progressRing) return;
    const radius = 38;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percent / 100) * circumference;
    progressRing.style.strokeDashoffset = offset;
    progressPercentEl.textContent = `${percent}%`;
  }

  // Wires Game Engine callbacks to HUD
  gameEngine.onScoreUpdate = (stats) => {
    scoreEl.textContent = stats.score.toLocaleString();
    repCountEl.textContent = stats.reps;
    streakEl.textContent = stats.streak;
    multiplierEl.textContent = `x${stats.multiplier.toFixed(1)}`;

    if (stats.combo > 1) {
      comboPillEl.classList.add('active');
      comboPillEl.textContent = `COMBO x${stats.multiplier.toFixed(1)}!`;
    } else {
      comboPillEl.classList.remove('active');
    }
  };

  gameEngine.onRepCompleted = (rep) => {
    // Punchy DOM bounce animation
    repCountEl.classList.remove('pulse-bump');
    void repCountEl.offsetWidth; // trigger reflow
    repCountEl.classList.add('pulse-bump');

    // Spawn Particles & Floating Score
    const cx = particleCanvas.width / 2;
    const cy = particleCanvas.height / 2;
    particleEngine.spawnBurst(cx, cy, 30, rep.quality === 'PERFECT' ? 'gold' : 'cyan');

    const text = `+${rep.earned} PTS`;
    const subtitle = rep.quality === 'PERFECT' ? '★ PERFECT ★' : rep.combo > 2 ? `COMBO x${rep.multiplier}!` : null;
    particleEngine.spawnFloatingText(text, cx, cy - 20, rep.quality === 'PERFECT' ? '#ffe600' : '#00f0ff', 32, subtitle);
  };

  gameEngine.onCountdownUpdate = (val) => {
    countdownOverlay.classList.remove('hidden');
    countdownText.textContent = val;
    countdownText.classList.remove('count-pulse');
    void countdownText.offsetWidth;
    countdownText.classList.add('count-pulse');
  };

  gameEngine.onTimeUpdate = (remaining) => {
    timerEl.textContent = `${remaining}s`;
    if (remaining <= 5) {
      timerContainerEl.classList.add('urgent');
    } else {
      timerContainerEl.classList.remove('urgent');
    }
  };

  gameEngine.onStateChange = (state) => {
    if (state === 'countdown') {
      countdownOverlay.classList.remove('hidden');
      startBtn.classList.add('hidden');
      pauseBtn.classList.remove('hidden');
      stopBtn.classList.remove('hidden');
    } else if (state === 'playing') {
      countdownOverlay.classList.add('hidden');
      pauseBtn.textContent = '⏸ PAUSE';
      timerContainerEl.classList.toggle('hidden', gameEngine.mode !== 'challenge_30s');
    } else if (state === 'paused') {
      pauseBtn.textContent = '▶ RESUME';
      feedbackEl.textContent = 'SESSION PAUSED';
    } else if (state === 'idle') {
      startBtn.classList.remove('hidden');
      pauseBtn.classList.add('hidden');
      stopBtn.classList.add('hidden');
      countdownOverlay.classList.add('hidden');
      timerContainerEl.classList.add('hidden');
    } else if (state === 'game_over') {
      pauseBtn.classList.add('hidden');
      stopBtn.classList.add('hidden');
      startBtn.classList.remove('hidden');
    }
  };

  gameEngine.onGameOver = (summary) => {
    gameOverModal.classList.remove('hidden');
    finalScoreEl.textContent = summary.score.toLocaleString();
    finalRepsEl.textContent = summary.reps;
    finalStreakEl.textContent = summary.maxStreak;
    finalCaloriesEl.textContent = summary.calories;

    rankGradeEl.textContent = summary.rank.grade;
    rankGradeEl.style.color = summary.rank.color;
    rankTitleEl.textContent = summary.rank.title;

    newRecordBadgeEl.classList.toggle('hidden', !summary.isHighScore);

    // Blast celebratory confetti on game over
    particleEngine.spawnConfetti(particleCanvas.width, particleCanvas.height, 120);
  };

  // Main Detection & Render Loop
  async function gameLoop(timestamp) {
    const dt = (timestamp - lastFrameTime) / 1000;
    lastFrameTime = timestamp;

    const ctx = skeletonCanvas.getContext('2d');
    ctx.clearRect(0, 0, skeletonCanvas.width, skeletonCanvas.height);
    particleCtx.clearRect(0, 0, particleCanvas.width, particleCanvas.height);

    // Estimate pose
    const pose = await poseDetector.detectPose();

    if (pose) {
      latestPoseResult = gameEngine.evaluateFrame(pose);

      if (latestPoseResult) {
        poseDetector.drawSkeleton(pose, latestPoseResult.quality);

        // Update live HUD feedback & progress
        if (gameEngine.state === 'playing') {
          feedbackEl.textContent = latestPoseResult.feedback || 'Looking good!';
          metricBadgeEl.textContent = latestPoseResult.metric || '';
          updateProgressRing(latestPoseResult.progress || 0);
        }
      } else {
        poseDetector.drawSkeleton(pose, 'GOOD');
      }
    } else if (gameEngine.state === 'playing') {
      feedbackEl.textContent = 'Step into camera frame';
      metricBadgeEl.textContent = 'NO POSE';
    }

    // Update and render particle engine
    particleEngine.update(dt);
    particleEngine.render(particleCtx);

    animationFrameId = requestAnimationFrame(gameLoop);
  }

  async function enableWebcam() {
    feedbackEl.textContent = 'Requesting camera access...';
    try {
      await poseDetector.startCamera();
      syncCanvasSizes();
      cameraBtn.textContent = '📷 CAMERA: ON';
      cameraBtn.classList.add('active');
      demoModeBtn.classList.remove('active');
      demoModeBtn.textContent = '🤖 DEMO MODE: OFF';
      feedbackEl.textContent = 'Camera connected! Position yourself in frame.';
      return true;
    } catch (err) {
      const msg = poseDetector.getCameraErrorMessage(err);
      console.warn('Camera error:', err);
      cameraBtn.textContent = '📷 ENABLE CAMERA';
      cameraBtn.classList.remove('active');
      feedbackEl.textContent = msg;
      return false;
    }
  }

  // Button Listeners
  cameraBtn.addEventListener('click', async () => {
    audioEngine.init();
    audioEngine.playClick();
    if (poseDetector.isStreaming) {
      poseDetector.stopCamera();
      cameraBtn.textContent = '📷 ENABLE CAMERA';
      cameraBtn.classList.remove('active');
      feedbackEl.textContent = 'Camera stopped.';
    } else {
      await enableWebcam();
    }
  });

  startBtn.addEventListener('click', async () => {
    audioEngine.init();
    audioEngine.playClick();

    // Start camera if not streaming and not simulating
    if (!poseDetector.isStreaming && !poseDetector.isSimulating) {
      const ok = await enableWebcam();
      if (!ok) {
        // Offer demo mode fallback only if user wants, or keep clear error visible
        return;
      }
    }

    gameEngine.startSession();
  });

  pauseBtn.addEventListener('click', () => {
    audioEngine.playClick();
    gameEngine.pause();
  });

  stopBtn.addEventListener('click', () => {
    audioEngine.playClick();
    gameEngine.endGame();
  });

  flipCamBtn.addEventListener('click', async () => {
    audioEngine.playClick();
    await poseDetector.toggleCamera();
    flipCamBtn.textContent = poseDetector.facingMode === 'user' ? '🔄 FLIP CAM' : '🤳 SELFIE CAM';
  });

  demoModeBtn.addEventListener('click', async () => {
    audioEngine.playClick();
    const isSim = poseDetector.toggleSimulation(null, gameEngine.currentExerciseId);
    if (isSim) {
      poseDetector.stopCamera();
      cameraBtn.textContent = '📷 ENABLE CAMERA';
      cameraBtn.classList.remove('active');
      demoModeBtn.classList.add('active');
      demoModeBtn.textContent = '🤖 DEMO MODE: ON';
      feedbackEl.textContent = 'Running synthetic demo poses';
      syncCanvasSizes();
    } else {
      demoModeBtn.classList.remove('active');
      demoModeBtn.textContent = '🤖 DEMO MODE: OFF';
      await enableWebcam();
    }
  });

  soundBtn.addEventListener('click', () => {
    audioEngine.init();
    const isMuted = !audioEngine.muted;
    audioEngine.setMuted(isMuted);
    soundBtn.textContent = isMuted ? '🔇 MUTED' : '🔊 SOUND: ON';
    soundBtn.classList.toggle('muted', isMuted);
  });

  modeFreeBtn.addEventListener('click', () => {
    audioEngine.playClick();
    gameEngine.setMode('free');
    modeFreeBtn.classList.add('active');
    mode30sBtn.classList.remove('active');
  });

  mode30sBtn.addEventListener('click', () => {
    audioEngine.playClick();
    gameEngine.setMode('challenge_30s');
    mode30sBtn.classList.add('active');
    modeFreeBtn.classList.remove('active');
  });

  playAgainBtn.addEventListener('click', () => {
    gameOverModal.classList.add('hidden');
    audioEngine.playClick();
    gameEngine.startSession();
  });

  changeExerciseBtn.addEventListener('click', () => {
    gameOverModal.classList.add('hidden');
    gameEngine.state = 'idle';
    gameEngine.onStateChange('idle');
  });

  // Modal Closers
  closeModalBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      audioEngine.playClick();
      guideModal.classList.add('hidden');
      leaderboardModal.classList.add('hidden');
      gameOverModal.classList.add('hidden');
    });
  });

  // Guide Modal
  guideBtn.addEventListener('click', () => {
    audioEngine.playClick();
    populateGuideContent();
    guideModal.classList.remove('hidden');
  });

  function populateGuideContent() {
    const list = document.getElementById('guide-exercise-list');
    list.innerHTML = '';
    Object.values(EXERCISES).forEach((ex) => {
      const item = document.createElement('div');
      item.className = 'guide-exercise-item';
      item.innerHTML = `
        <div class="guide-item-header">
          <span class="guide-item-icon">${ex.icon}</span>
          <h4>${ex.name} (${ex.category})</h4>
        </div>
        <p class="guide-item-desc">${ex.description}</p>
        <div class="guide-item-meta">
          <strong>Muscles:</strong> ${ex.muscles.join(', ')}<br/>
          <strong>Setup Cue:</strong> ${ex.cameraGuidance}
        </div>
      `;
      list.appendChild(item);
    });
  }

  // Leaderboard Modal
  leaderboardBtn.addEventListener('click', () => {
    audioEngine.playClick();
    populateLeaderboardContent();
    leaderboardModal.classList.remove('hidden');
  });

  function populateLeaderboardContent() {
    const container = document.getElementById('leaderboard-list');
    container.innerHTML = '';
    gameEngine.loadLeaderboards();

    const keys = Object.keys(gameEngine.leaderboards);
    if (keys.length === 0) {
      container.innerHTML = '<div class="empty-notice">No high scores logged yet. Crush your first workout!</div>';
      return;
    }

    keys.forEach((key) => {
      const [exId, mode] = key.split('_');
      const ex = EXERCISES[exId] || { name: exId, icon: '⚡' };
      const data = gameEngine.leaderboards[key];
      const row = document.createElement('div');
      row.className = 'leaderboard-row';
      row.innerHTML = `
        <div class="lb-ex-name">${ex.icon} ${ex.name} <span class="lb-mode">(${mode === '30s' ? '30s' : 'Free'})</span></div>
        <div class="lb-stats">
          <span class="lb-score">${data.score.toLocaleString()} PTS</span>
          <span class="lb-reps">${data.reps} REPS</span>
        </div>
      `;
      container.appendChild(row);
    });
  }

  // Keyboard Shortcuts (Space: pause, M: mute, D: demo)
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && gameEngine.state !== 'idle') {
      e.preventDefault();
      gameEngine.pause();
    } else if (e.code === 'KeyM') {
      soundBtn.click();
    } else if (e.code === 'KeyD') {
      demoModeBtn.click();
    }
  });

  // Kickoff App Initialization
  renderExerciseSelector();
  selectExercise('squats');
  syncCanvasSizes();

  // Load MoveNet asynchronously
  feedbackEl.textContent = 'Loading MoveNet AI model...';
  poseDetector
    .loadModel((statusMsg) => {
      feedbackEl.textContent = statusMsg;
    })
    .then((loaded) => {
      if (loaded) {
        feedbackEl.textContent = 'MoveNet Ready! Click START to play.';
      } else {
        feedbackEl.textContent = 'Ready! Click START or test with DEMO MODE.';
      }
    });

  // Start requestAnimationFrame loop
  animationFrameId = requestAnimationFrame(gameLoop);
});
