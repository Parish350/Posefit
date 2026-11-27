/**
 * PoseFit Arcade - Web Audio Procedural Sound Engine
 * Zero external audio files required! Generates authentic retro arcade synthesis.
 */

class ArcadeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.7;
    this.voiceEnabled = true;
    this.synth = window.speechSynthesis || null;
    this.lastSpokenTime = 0;
  }

  /**
   * Lazily initialize AudioContext on user interaction
   */
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setMuted(muted) {
    this.muted = muted;
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  setVoiceEnabled(enabled) {
    this.voiceEnabled = enabled;
  }

  /**
   * Core tone generator helper
   */
  playTone(freq, type = 'sine', duration = 0.15, startTime = 0, gainLevel = 1.0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime + startTime);

      const finalGain = this.volume * gainLevel * 0.4;
      gain.gain.setValueAtTime(0.001, this.ctx.currentTime + startTime);
      gain.gain.exponentialRampToValueAtTime(finalGain, this.ctx.currentTime + startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + startTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(this.ctx.currentTime + startTime);
      osc.stop(this.ctx.currentTime + startTime + duration + 0.05);
    } catch (e) {
      console.warn('Audio play error:', e);
    }
  }

  /**
   * Sound effect: UI click / select
   */
  playClick() {
    this.playTone(880, 'triangle', 0.05, 0, 0.4);
  }

  /**
   * Sound effect: Game start / Coin insert
   */
  playGameStart() {
    if (this.muted) return;
    const notes = [440, 554, 659, 880];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 'square', 0.1, idx * 0.08, 0.5);
    });
  }

  /**
   * Sound effect: Countdown tick (3, 2, 1)
   */
  playCountdownTick() {
    this.playTone(440, 'sine', 0.1, 0, 0.6);
  }

  /**
   * Sound effect: Countdown GO!
   */
  playCountdownGo() {
    this.playTone(880, 'triangle', 0.35, 0, 0.9);
    this.playTone(1174, 'sine', 0.35, 0.05, 0.7);
  }

  /**
   * Sound effect: Standard rep complete
   */
  playRep(multiplier = 1) {
    if (this.muted) return;
    const baseFreq = 587.33; // D5
    const targetFreq = 880; // A5
    this.playTone(baseFreq, 'sine', 0.12, 0, 0.7);
    this.playTone(targetFreq, 'triangle', 0.2, 0.06, 0.85);

    if (multiplier > 1) {
      this.playTone(targetFreq * (1 + multiplier * 0.1), 'sine', 0.25, 0.12, 0.6);
    }
  }

  /**
   * Sound effect: PERFECT form rep bonus
   */
  playPerfect() {
    if (this.muted) return;
    const chord = [523.25, 659.25, 783.99, 1046.5]; // C Major
    chord.forEach((freq, i) => {
      this.playTone(freq, 'triangle', 0.25, i * 0.04, 0.6);
    });
  }

  /**
   * Sound effect: Combo multiplier increase
   */
  playComboUp(comboLevel) {
    if (this.muted) return;
    const baseNotes = [330, 392, 493, 587, 659, 783];
    const n1 = baseNotes[Math.min(comboLevel, baseNotes.length - 1)];
    const n2 = n1 * 1.5;
    this.playTone(n1, 'sawtooth', 0.12, 0, 0.4);
    this.playTone(n2, 'square', 0.22, 0.08, 0.5);
  }

  /**
   * Sound effect: Combo broken / Warning
   */
  playWarning() {
    this.playTone(220, 'sawtooth', 0.15, 0, 0.4);
    this.playTone(180, 'sawtooth', 0.2, 0.12, 0.4);
  }

  /**
   * Sound effect: Time running out (final 5 seconds)
   */
  playUrgentTick() {
    this.playTone(880, 'square', 0.08, 0, 0.7);
  }

  /**
   * Sound effect: Challenge time up buzzer
   */
  playTimeUp() {
    if (this.muted) return;
    this.playTone(300, 'sawtooth', 0.4, 0, 0.8);
    this.playTone(220, 'sawtooth', 0.6, 0.2, 0.9);
  }

  /**
   * Sound effect: Victory / Arcade Summary Fanfare
   */
  playVictory() {
    if (this.muted) return;
    const fanfare = [
      { f: 523.25, d: 0.12, t: 0 },
      { f: 523.25, d: 0.12, t: 0.14 },
      { f: 523.25, d: 0.12, t: 0.28 },
      { f: 659.25, d: 0.35, t: 0.42 },
      { f: 587.33, d: 0.2, t: 0.8 },
      { f: 783.99, d: 0.5, t: 1.05 },
    ];
    fanfare.forEach((n) => {
      this.playTone(n.f, 'triangle', n.d, n.t, 0.7);
    });
  }

  /**
   * Optional Speech coaching cues via browser SpeechSynthesis
   */
  speak(text, priority = false) {
    if (this.muted || !this.voiceEnabled || !this.synth) return;
    const now = Date.now();
    // Throttle speech so it doesn't speak over itself unless priority
    if (!priority && now - this.lastSpokenTime < 2800) return;
    this.lastSpokenTime = now;

    try {
      this.synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.15;
      utterance.pitch = 1.1;
      utterance.volume = this.volume;
      this.synth.speak(utterance);
    } catch (e) {
      // Ignore speech synthesis quirks gracefully
    }
  }
}

// Global instance
const audioEngine = new ArcadeAudio();
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ArcadeAudio, audioEngine };
}
