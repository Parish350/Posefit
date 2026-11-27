/**
 * PoseFit Arcade - Game Engine, Scoring, Multipliers, & Leaderboards
 */

class GameEngine {
  constructor() {
    this.mode = 'free'; // 'free' or 'challenge_30s'
    this.state = 'idle'; // 'idle' | 'countdown' | 'playing' | 'paused' | 'game_over'
    this.currentExerciseId = 'squats';
    this.exerciseState = null;

    // Session stats
    this.score = 0;
    this.reps = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.combo = 1;
    this.multiplier = 1.0;
    this.perfectReps = 0;
    this.calories = 0.0;
    this.history = [];

    // Challenge Mode Timers
    this.timeLimit = 30; // seconds
    this.timeRemaining = 30;
    this.timerInterval = null;
    this.countdownValue = 3;
    this.countdownInterval = null;

    // Calorie MET multipliers (approx per rep)
    this.metValues = {
      squats: 0.32,
      pushups: 0.38,
      jumping_jacks: 0.22,
      lunges: 0.30,
      situps: 0.25,
      high_knees: 0.20,
      bicep_curls: 0.18,
      shoulder_press: 0.22,
      side_lunges: 0.28,
      burpees: 0.55,
    };

    // Callbacks for UI updates
    this.onStateChange = null;
    this.onScoreUpdate = null;
    this.onRepCompleted = null;
    this.onTimeUpdate = null;
    this.onCountdownUpdate = null;
    this.onGameOver = null;

    this.loadLeaderboards();
  }

  /**
   * Set current exercise
   */
  setExercise(exerciseId) {
    if (!EXERCISES[exerciseId]) return;
    this.currentExerciseId = exerciseId;
    this.resetExerciseState();
  }

  resetExerciseState() {
    const exercise = EXERCISES[this.currentExerciseId];
    if (exercise) {
      this.exerciseState = exercise.initState();
    }
  }

  /**
   * Set game mode
   */
  setMode(mode) {
    this.mode = mode === 'challenge_30s' ? 'challenge_30s' : 'free';
  }

  /**
   * Start a workout session
   */
  startSession() {
    this.resetStats();
    this.resetExerciseState();

    this.state = 'countdown';
    this.countdownValue = 3;

    if (this.onStateChange) this.onStateChange(this.state);
    if (this.onCountdownUpdate) this.onCountdownUpdate(this.countdownValue);

    audioEngine.playCountdownTick();

    clearInterval(this.countdownInterval);
    this.countdownInterval = setInterval(() => {
      this.countdownValue--;
      if (this.countdownValue > 0) {
        audioEngine.playCountdownTick();
        if (this.onCountdownUpdate) this.onCountdownUpdate(this.countdownValue);
      } else if (this.countdownValue === 0) {
        audioEngine.playCountdownGo();
        if (this.onCountdownUpdate) this.onCountdownUpdate('GO!');
      } else {
        clearInterval(this.countdownInterval);
        this.beginPlaying();
      }
    }, 1000);
  }

  beginPlaying() {
    this.state = 'playing';
    if (this.onStateChange) this.onStateChange(this.state);
    audioEngine.playGameStart();

    if (this.mode === 'challenge_30s') {
      this.timeRemaining = this.timeLimit;
      if (this.onTimeUpdate) this.onTimeUpdate(this.timeRemaining);

      clearInterval(this.timerInterval);
      this.timerInterval = setInterval(() => {
        if (this.state !== 'playing') return;

        this.timeRemaining--;
        if (this.onTimeUpdate) this.onTimeUpdate(this.timeRemaining);

        // Urgent warning audio for last 5 seconds
        if (this.timeRemaining <= 5 && this.timeRemaining > 0) {
          audioEngine.playUrgentTick();
        }

        if (this.timeRemaining <= 0) {
          this.endGame();
        }
      }, 1000);
    }
  }

  pause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      if (this.onStateChange) this.onStateChange(this.state);
    } else if (this.state === 'paused') {
      this.state = 'playing';
      if (this.onStateChange) this.onStateChange(this.state);
    }
  }

  /**
   * Reset active scoring metrics
   */
  resetStats() {
    this.score = 0;
    this.reps = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.combo = 1;
    this.multiplier = 1.0;
    this.perfectReps = 0;
    this.calories = 0.0;
    this.timeRemaining = this.timeLimit;
    clearInterval(this.timerInterval);
    clearInterval(this.countdownInterval);
  }

  /**
   * Process a single video pose frame against current exercise
   */
  evaluateFrame(pose) {
    if (this.state !== 'playing' || !pose) {
      return {
        repCompleted: false,
        phase: 'READY',
        progress: 0,
        feedback: 'Position yourself in frame',
        quality: 'GOOD',
      };
    }

    const exercise = EXERCISES[this.currentExerciseId];
    if (!exercise) return null;

    if (!this.exerciseState) {
      this.resetExerciseState();
    }

    const result = exercise.evaluate(pose, this.exerciseState);

    if (result.repCompleted) {
      this.recordRep(result.quality);
    }

    return result;
  }

  /**
   * Scoring logic when rep is completed
   */
  recordRep(quality = 'GOOD') {
    this.reps++;
    this.streak++;
    if (this.streak > this.maxStreak) {
      this.maxStreak = this.streak;
    }

    // Update combo level & multiplier
    if (this.streak >= 15) {
      this.combo = 5;
      this.multiplier = 3.0;
    } else if (this.streak >= 10) {
      this.combo = 4;
      this.multiplier = 2.5;
    } else if (this.streak >= 6) {
      this.combo = 3;
      this.multiplier = 2.0;
    } else if (this.streak >= 3) {
      this.combo = 2;
      this.multiplier = 1.5;
    } else {
      this.combo = 1;
      this.multiplier = 1.0;
    }

    // Base point calculations
    let basePts = 100;
    if (quality === 'PERFECT') {
      basePts += 50;
      this.perfectReps++;
    } else if (quality === 'FAIR') {
      basePts = 75;
    }

    const earned = Math.round(basePts * this.multiplier);
    this.score += earned;

    // Calorie burned calculation
    const met = this.metValues[this.currentExerciseId] || 0.3;
    this.calories += met;

    // Audio feedback
    if (quality === 'PERFECT') {
      audioEngine.playPerfect();
    } else {
      audioEngine.playRep(this.multiplier);
    }

    if (this.streak === 3 || this.streak === 6 || this.streak === 10 || this.streak === 15) {
      audioEngine.playComboUp(this.combo);
    }

    if (this.onRepCompleted) {
      this.onRepCompleted({
        reps: this.reps,
        earned,
        quality,
        streak: this.streak,
        combo: this.combo,
        multiplier: this.multiplier,
        score: this.score,
        calories: this.calories.toFixed(1),
      });
    }

    if (this.onScoreUpdate) {
      this.onScoreUpdate({
        score: this.score,
        reps: this.reps,
        streak: this.streak,
        combo: this.combo,
        multiplier: this.multiplier,
        calories: this.calories.toFixed(1),
      });
    }
  }

  /**
   * Finish challenge and display game over summary
   */
  endGame() {
    clearInterval(this.timerInterval);
    this.state = 'game_over';
    audioEngine.playTimeUp();

    setTimeout(() => {
      audioEngine.playVictory();
    }, 700);

    const rank = this.calculateRank();
    const isHighScore = this.saveHighScore(this.score, this.reps);

    const summary = {
      exerciseName: EXERCISES[this.currentExerciseId].name,
      mode: this.mode,
      score: this.score,
      reps: this.reps,
      maxStreak: this.maxStreak,
      perfectReps: this.perfectReps,
      calories: this.calories.toFixed(1),
      rank,
      isHighScore,
    };

    if (this.onStateChange) this.onStateChange(this.state);
    if (this.onGameOver) this.onGameOver(summary);
  }

  /**
   * Arcade letter grade ranking (S+, S, A, B, C, D)
   */
  calculateRank() {
    if (this.mode === 'challenge_30s') {
      if (this.reps >= 22) return { grade: 'S+', title: 'GODLIKE', color: '#ffe600' };
      if (this.reps >= 18) return { grade: 'S', title: 'CHAMPION', color: '#ff00ff' };
      if (this.reps >= 14) return { grade: 'A', title: 'WARRIOR', color: '#00f0ff' };
      if (this.reps >= 10) return { grade: 'B', title: 'ATHLETE', color: '#00ff66' };
      if (this.reps >= 6) return { grade: 'C', title: 'CONTENDER', color: '#ffaa00' };
      return { grade: 'D', title: 'ROOKIE', color: '#aaaaaa' };
    } else {
      if (this.score >= 5000) return { grade: 'S+', title: 'LEGEND', color: '#ffe600' };
      if (this.score >= 3000) return { grade: 'S', title: 'MASTER', color: '#ff00ff' };
      if (this.score >= 1500) return { grade: 'A', title: 'ELITE', color: '#00f0ff' };
      if (this.score >= 800) return { grade: 'B', title: 'PRO', color: '#00ff66' };
      return { grade: 'C', title: 'GOOD EFFORT', color: '#ffaa00' };
    }
  }

  /**
   * High score persistence in localStorage
   */
  loadLeaderboards() {
    try {
      const stored = localStorage.getItem('posefit_leaderboard');
      this.leaderboards = stored ? JSON.parse(stored) : {};
    } catch (e) {
      this.leaderboards = {};
    }
  }

  saveHighScore(score, reps) {
    const key = `${this.currentExerciseId}_${this.mode}`;
    const prevBest = this.leaderboards[key] || { score: 0, reps: 0 };

    let isNewRecord = false;
    if (score > prevBest.score) {
      isNewRecord = true;
      this.leaderboards[key] = {
        score,
        reps,
        date: new Date().toLocaleDateString(),
      };
      try {
        localStorage.setItem('posefit_leaderboard', JSON.stringify(this.leaderboards));
      } catch (e) {
        // LocalStorage access issues handled safely
      }
    }
    return isNewRecord;
  }

  getHighScore(exerciseId, mode) {
    const key = `${exerciseId}_${mode}`;
    return this.leaderboards[key] || { score: 0, reps: 0 };
  }
}

// Global instance
const gameEngine = new GameEngine();
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GameEngine, gameEngine };
}
