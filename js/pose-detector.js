/**
 * PoseFit Arcade - MoveNet Pose Detector & Skeleton Canvas Engine
 * Manages Webcam stream, MoveNet SinglePose model, skeleton rendering, and demo simulation
 */

class PoseDetector {
  constructor() {
    this.video = null;
    this.canvas = null;
    this.ctx = null;
    this.detector = null;
    this.isModelLoaded = false;
    this.isStreaming = false;
    this.isSimulating = false;
    this.currentStream = null;
    this.facingMode = 'user';
    this.mirrored = true;
    this.minConfidence = 0.35;
    this.previousKeypoints = null;

    // Simulation animation state
    this.simTime = 0;
    this.simExercise = 'squats';

    // MoveNet Skeleton connection pairs (keypoint indices)
    this.connections = [
      // Face
      ['nose', 'left_eye'],
      ['left_eye', 'left_ear'],
      ['nose', 'right_eye'],
      ['right_eye', 'right_ear'],
      // Shoulders & Arms
      ['left_shoulder', 'right_shoulder'],
      ['left_shoulder', 'left_elbow'],
      ['left_elbow', 'left_wrist'],
      ['right_shoulder', 'right_elbow'],
      ['right_elbow', 'right_wrist'],
      // Torso
      ['left_shoulder', 'left_hip'],
      ['right_shoulder', 'right_hip'],
      ['left_hip', 'right_hip'],
      // Legs
      ['left_hip', 'left_knee'],
      ['left_knee', 'left_ankle'],
      ['right_hip', 'right_knee'],
      ['right_knee', 'right_ankle'],
    ];
  }

  /**
   * Initialize canvas and video elements
   */
  init(videoEl, canvasEl) {
    this.video = videoEl;
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
  }

  /**
   * Load TensorFlow.js MoveNet detector
   */
  async loadModel(onProgress = null) {
    if (this.isModelLoaded && this.detector) return true;

    try {
      if (onProgress) onProgress('Initializing AI engine...');

      // Ensure TF backend is ready
      if (typeof tf !== 'undefined') {
        await tf.ready();
      }

      if (typeof poseDetection === 'undefined') {
        throw new Error('poseDetection library not found on page.');
      }

      if (onProgress) onProgress('Loading MoveNet model...');

      const detectorConfig = {
        modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
        enableSmoothing: true,
        minPoseScore: 0.25,
      };

      this.detector = await poseDetection.createDetector(
        poseDetection.SupportedModels.MoveNet,
        detectorConfig
      );

      this.isModelLoaded = true;
      if (onProgress) onProgress('AI Model Ready!');
      return true;
    } catch (err) {
      console.warn('MoveNet load warning:', err.message);
      if (onProgress) onProgress('Simulation Ready (Model offline)');
      return false;
    }
  }

  /**
   * Start webcam video stream with automatic constraint fallback
   */
  async startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Webcam API (getUserMedia) not supported in this browser or context.');
    }

    if (this.currentStream) {
      this.stopCamera();
    }

    const preferredConstraints = {
      audio: false,
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        facingMode: { ideal: this.facingMode },
      },
    };

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia(preferredConstraints);
    } catch (err) {
      // Fallback to generic video constraint if facingMode/resolution fails on desktop webcams
      if (err.name === 'OverconstrainedError' || err.name === 'ConstraintNotSatisfiedError') {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
      } else {
        throw err;
      }
    }

    this.currentStream = stream;

    return new Promise((resolve, reject) => {
      const onReady = async () => {
        this.video.onloadedmetadata = null;
        try {
          await this.video.play();
        } catch (playErr) {
          console.warn('Video play warning:', playErr);
        }
        this.canvas.width = this.video.videoWidth || 640;
        this.canvas.height = this.video.videoHeight || 480;
        this.isStreaming = true;
        this.isSimulating = false;
        resolve(true);
      };

      this.video.onloadedmetadata = onReady;
      this.video.onerror = (e) => reject(new Error('Video element failed to load stream.'));
      this.video.srcObject = stream;

      if (this.video.readyState >= 1) {
        onReady();
      }
    });
  }

  /**
   * Convert getUserMedia error into a clear user-facing message
   */
  getCameraErrorMessage(err) {
    if (!err) return 'Unable to access camera.';
    switch (err.name) {
      case 'NotAllowedError':
      case 'PermissionDeniedError':
        return 'Camera permission denied. Allow camera access in your browser address bar.';
      case 'NotFoundError':
      case 'DevicesNotFoundError':
        return 'No webcam found. Connect a camera or use Demo Mode.';
      case 'NotReadableError':
      case 'TrackStartError':
        return 'Camera is in use by another app (Zoom, Teams, etc.). Close it and retry.';
      default:
        return err.message || 'Unable to start camera.';
    }
  }

  /**
   * Stop webcam stream
   */
  stopCamera() {
    if (this.currentStream) {
      this.currentStream.getTracks().forEach((track) => track.stop());
      this.currentStream = null;
    }
    this.isStreaming = false;
    if (this.video) {
      this.video.srcObject = null;
    }
  }

  /**
   * Switch between front and rear cameras
   */
  async toggleCamera() {
    this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
    this.mirrored = this.facingMode === 'user';
    if (this.isStreaming) {
      await this.startCamera();
    }
  }

  /**
   * Toggle Simulated Demo Mode
   */
  toggleSimulation(enabled = null, exerciseId = 'squats') {
    this.isSimulating = enabled !== null ? enabled : !this.isSimulating;
    this.simExercise = exerciseId;
    if (this.isSimulating) {
      this.canvas.width = 640;
      this.canvas.height = 480;
    }
    return this.isSimulating;
  }

  setSimExercise(exerciseId) {
    this.simExercise = exerciseId;
  }

  /**
   * Estimate single pose from current video frame or simulation
   */
  async detectPose() {
    if (this.isSimulating) {
      return this.generateSimulatedPose();
    }

    if (!this.detector || !this.video || !this.isStreaming || this.video.readyState < 2) {
      return null;
    }

    try {
      const poses = await this.detector.estimatePoses(this.video, {
        maxPoses: 1,
        flipHorizontal: this.mirrored,
      });

      if (poses && poses.length > 0) {
        const rawPose = poses[0];
        // Apply keypoint smoothing
        const smoothedKeypoints = Geometry.smoothKeypoints(
          this.previousKeypoints,
          rawPose.keypoints,
          0.65
        );
        this.previousKeypoints = smoothedKeypoints;
        return {
          ...rawPose,
          keypoints: smoothedKeypoints,
        };
      }
    } catch (e) {
      // Model inference frame drop / error
    }

    return null;
  }

  /**
   * Generates realistic simulated body pose coordinates for zero-camera demonstration
   */
  generateSimulatedPose() {
    this.simTime += 0.04;
    const t = this.simTime;
    const w = this.canvas.width || 640;
    const h = this.canvas.height || 480;

    const cx = w * 0.5;
    const cy = h * 0.45;

    // Rep cycle oscillation between 0 and 1
    const cycle = (Math.sin(t * 1.8) + 1) / 2; // 0 to 1 smooth wave

    // Base standing coordinates
    const keypoints = [
      { name: 'nose', x: cx, y: cy - 140, score: 0.95 },
      { name: 'left_eye', x: cx - 12, y: cy - 150, score: 0.95 },
      { name: 'right_eye', x: cx + 12, y: cy - 150, score: 0.95 },
      { name: 'left_ear', x: cx - 25, y: cy - 145, score: 0.92 },
      { name: 'right_ear', x: cx + 25, y: cy - 145, score: 0.92 },
      { name: 'left_shoulder', x: cx - 55, y: cy - 90, score: 0.95 },
      { name: 'right_shoulder', x: cx + 55, y: cy - 90, score: 0.95 },
      { name: 'left_elbow', x: cx - 75, y: cy - 20, score: 0.9 },
      { name: 'right_elbow', x: cx + 75, y: cy - 20, score: 0.9 },
      { name: 'left_wrist', x: cx - 80, y: cy + 40, score: 0.9 },
      { name: 'right_wrist', x: cx + 80, y: cy + 40, score: 0.9 },
      { name: 'left_hip', x: cx - 35, y: cy + 50, score: 0.95 },
      { name: 'right_hip', x: cx + 35, y: cy + 50, score: 0.95 },
      { name: 'left_knee', x: cx - 40, y: cy + 130, score: 0.95 },
      { name: 'right_knee', x: cx + 40, y: cy + 130, score: 0.95 },
      { name: 'left_ankle', x: cx - 45, y: cy + 210, score: 0.95 },
      { name: 'right_ankle', x: cx + 45, y: cy + 210, score: 0.95 },
    ];

    const get = (name) => keypoints.find((k) => k.name === name);

    // Dynamic exercise-specific pose deformations for realistic test cycles
    switch (this.simExercise) {
      case 'squats': {
        const squatDepth = cycle * 70; // Drops hips down
        get('left_hip').y += squatDepth;
        get('right_hip').y += squatDepth;
        get('left_shoulder').y += squatDepth * 0.8;
        get('right_shoulder').y += squatDepth * 0.8;
        get('nose').y += squatDepth * 0.8;
        get('left_knee').x -= cycle * 20;
        get('right_knee').x += cycle * 20;
        get('left_knee').y += squatDepth * 0.35;
        get('right_knee').y += squatDepth * 0.35;
        break;
      }
      case 'jumping_jacks': {
        const armAngle = cycle * Math.PI * 0.7; // Arms up overhead
        const handSpread = 80 + cycle * 120;
        get('left_wrist').x = cx - handSpread;
        get('right_wrist').x = cx + handSpread;
        get('left_wrist').y = cy - 80 - cycle * 130;
        get('right_wrist').y = cy - 80 - cycle * 130;
        const legSpread = 45 + cycle * 75;
        get('left_ankle').x = cx - legSpread;
        get('right_ankle').x = cx + legSpread;
        break;
      }
      case 'pushups': {
        // Laying horizontal plank
        const pushDepth = cycle * 50;
        get('nose').x = cx + 140;
        get('nose').y = cy + 20 + pushDepth;
        get('left_shoulder').x = cx + 100;
        get('left_shoulder').y = cy + 30 + pushDepth;
        get('right_shoulder').x = cx + 100;
        get('right_shoulder').y = cy + 30 + pushDepth;
        get('left_elbow').x = cx + 80;
        get('left_elbow').y = cy + (cycle > 0.5 ? 10 : 60);
        get('left_wrist').x = cx + 90;
        get('left_wrist').y = cy + 80;
        get('right_wrist').x = cx + 90;
        get('right_wrist').y = cy + 80;
        get('left_hip').x = cx;
        get('left_hip').y = cy + 35 + pushDepth * 0.6;
        get('right_hip').x = cx;
        get('right_hip').y = cy + 35 + pushDepth * 0.6;
        get('left_ankle').x = cx - 140;
        get('left_ankle').y = cy + 60;
        get('right_ankle').x = cx - 140;
        get('right_ankle').y = cy + 60;
        break;
      }
      case 'bicep_curls': {
        const curl = cycle * 110;
        get('left_wrist').y = cy + 40 - curl;
        get('left_wrist').x = cx - 55;
        get('right_wrist').y = cy + 40 - curl;
        get('right_wrist').x = cx + 55;
        get('left_elbow').y = cy + 10;
        get('right_elbow').y = cy + 10;
        break;
      }
      case 'shoulder_press': {
        const press = cycle * 130;
        get('left_elbow').y = cy - 30 - press * 0.5;
        get('right_elbow').y = cy - 30 - press * 0.5;
        get('left_wrist').y = cy - 40 - press;
        get('right_wrist').y = cy - 40 - press;
        get('left_wrist').x = cx - 65;
        get('right_wrist').x = cx + 65;
        break;
      }
      case 'high_knees': {
        const leg = Math.sin(t * 3.5) > 0 ? 'left' : 'right';
        const lift = Math.abs(Math.sin(t * 3.5)) * 95;
        if (leg === 'left') {
          get('left_knee').y = cy + 130 - lift;
          get('left_ankle').y = cy + 210 - lift;
        } else {
          get('right_knee').y = cy + 130 - lift;
          get('right_ankle').y = cy + 210 - lift;
        }
        break;
      }
      case 'lunges': {
        const lunge = cycle * 60;
        get('left_hip').y += lunge * 0.7;
        get('right_hip').y += lunge * 0.7;
        get('left_knee').y += lunge * 0.3;
        get('left_knee').x = cx - 20;
        get('right_knee').y += lunge * 0.8;
        get('right_knee').x = cx + 70;
        get('right_ankle').x = cx + 90;
        break;
      }
      case 'side_lunges': {
        const sideShift = cycle * 50;
        get('left_hip').x -= sideShift * 0.5;
        get('right_hip').x -= sideShift * 0.5;
        get('left_knee').x -= sideShift;
        get('left_knee').y += sideShift * 0.7;
        get('left_ankle').x -= sideShift * 0.8;
        break;
      }
      case 'situps': {
        const crunch = cycle * 55;
        get('left_shoulder').x = cx - 50 + crunch;
        get('left_shoulder').y = cy + 70 - crunch * 0.7;
        get('right_shoulder').x = cx - 50 + crunch;
        get('right_shoulder').y = cy + 70 - crunch * 0.7;
        get('nose').x = cx - 40 + crunch;
        get('nose').y = cy + 45 - crunch * 0.7;
        get('left_hip').x = cx + 40;
        get('left_hip').y = cy + 80;
        get('right_hip').x = cx + 40;
        get('right_hip').y = cy + 80;
        get('left_knee').x = cx + 90;
        get('left_knee').y = cy + 40;
        get('right_knee').x = cx + 90;
        get('right_knee').y = cy + 40;
        break;
      }
      case 'burpees': {
        const phase = (t * 0.8) % 3;
        if (phase < 1) {
          // Standing
        } else if (phase < 2) {
          // Plank
          get('left_shoulder').y = cy + 70;
          get('right_shoulder').y = cy + 70;
          get('left_hip').y = cy + 75;
          get('right_hip').y = cy + 75;
          get('left_wrist').y = cy + 90;
          get('right_wrist').y = cy + 90;
        } else {
          // Jump
          get('nose').y = cy - 180;
          get('left_wrist').y = cy - 200;
          get('right_wrist').y = cy - 200;
          get('left_ankle').y = cy + 180;
          get('right_ankle').y = cy + 180;
        }
        break;
      }
    }

    return {
      score: 0.95,
      keypoints,
    };
  }

  /**
   * Render skeletal overlay onto canvas with arcade neon glow
   */
  drawSkeleton(pose, formQuality = 'GOOD') {
    if (!this.ctx || !pose || !pose.keypoints) return;
    const ctx = this.ctx;

    // Determine glow color based on form rating
    let boneColor = '#00f0ff'; // Neon Cyan (Good)
    let jointColor = '#ffe600'; // Neon Gold

    if (formQuality === 'PERFECT') {
      boneColor = '#00ff66'; // Electric Green
      jointColor = '#ffffff';
    } else if (formQuality === 'FAIR') {
      boneColor = '#ffaa00'; // Orange Warning
      jointColor = '#ff0055';
    }

    ctx.save();

    // Draw connection bones
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = boneColor;
    ctx.shadowColor = boneColor;
    ctx.shadowBlur = 12;

    for (const [p1Name, p2Name] of this.connections) {
      const p1 = Geometry.getKeypoint(pose, p1Name);
      const p2 = Geometry.getKeypoint(pose, p2Name);

      if (Geometry.isConfident(p1, this.minConfidence) && Geometry.isConfident(p2, this.minConfidence)) {
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
    }

    // Draw glowing joints
    for (const kp of pose.keypoints) {
      if (Geometry.isConfident(kp, this.minConfidence)) {
        ctx.beginPath();
        ctx.arc(kp.x, kp.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = jointColor;
        ctx.shadowColor = jointColor;
        ctx.shadowBlur = 10;
        ctx.fill();

        // Inner core
        ctx.beginPath();
        ctx.arc(kp.x, kp.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 0;
        ctx.fill();
      }
    }

    ctx.restore();
  }
}

// Global instance
const poseDetector = new PoseDetector();
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PoseDetector, poseDetector };
}
