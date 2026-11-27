/**
 * PoseFit Arcade - Exercise Form Evaluators & State Machines
 * 10 Full-Featured Exercises with MoveNet Keypoint Detection
 */

if (typeof Geometry === 'undefined' && typeof require !== 'undefined') {
  globalThis.Geometry = require('./geometry');
}

const EXERCISES = {
  // -------------------------------------------------------------
  // 1. SQUATS
  // -------------------------------------------------------------
  squats: {
    id: 'squats',
    name: 'Squats',
    category: 'Lower Body',
    icon: '🏋️‍♂️',
    description: 'Lower hips until thighs are parallel to ground, then drive back up.',
    muscles: ['Quadriceps', 'Glutes', 'Hamstrings', 'Core'],
    cameraGuidance: 'Step back so your hips, knees, and ankles are clearly visible.',
    requiredKeypoints: ['left_hip', 'right_hip', 'left_knee', 'right_knee', 'left_ankle', 'right_ankle'],
    initState() {
      return {
        stage: 'up', // 'up' or 'down'
        minAngleReached: 180,
        repStartTime: 0,
        goodRepsCount: 0,
      };
    },
    evaluate(pose, state) {
      const leftHip = Geometry.getKeypoint(pose, 'left_hip');
      const leftKnee = Geometry.getKeypoint(pose, 'left_knee');
      const leftAnkle = Geometry.getKeypoint(pose, 'left_ankle');

      const rightHip = Geometry.getKeypoint(pose, 'right_hip');
      const rightKnee = Geometry.getKeypoint(pose, 'right_knee');
      const rightAnkle = Geometry.getKeypoint(pose, 'right_ankle');

      const leftConf = Geometry.isConfident(leftHip) && Geometry.isConfident(leftKnee) && Geometry.isConfident(leftAnkle);
      const rightConf = Geometry.isConfident(rightHip) && Geometry.isConfident(rightKnee) && Geometry.isConfident(rightAnkle);

      if (!leftConf && !rightConf) {
        return {
          repCompleted: false,
          phase: state.stage,
          progress: 0,
          feedback: 'Step back to show legs & hips',
          quality: 'FAIR',
        };
      }

      // Pick the leg with best confidence or average them
      let kneeAngle;
      if (leftConf && rightConf) {
        const leftAngle = Geometry.calculateAngle(leftHip, leftKnee, leftAnkle);
        const rightAngle = Geometry.calculateAngle(rightHip, rightKnee, rightAnkle);
        kneeAngle = (leftAngle + rightAngle) / 2;
      } else if (leftConf) {
        kneeAngle = Geometry.calculateAngle(leftHip, leftKnee, leftAnkle);
      } else {
        kneeAngle = Geometry.calculateAngle(rightHip, rightKnee, rightAnkle);
      }

      let repCompleted = false;
      let feedback = 'Bend knees to squat down';
      let quality = 'GOOD';

      // Normalized progress: 165° is standing (0%), 95° is full squat (100%)
      const progress = Geometry.clamp((165 - kneeAngle) / (165 - 95), 0, 1);

      if (state.stage === 'up') {
        if (kneeAngle <= 100) {
          state.stage = 'down';
          state.minAngleReached = kneeAngle;
          state.repStartTime = Date.now();
        } else if (kneeAngle < 140) {
          state.stage = 'descending';
          state.minAngleReached = kneeAngle;
          state.repStartTime = Date.now();
        }
      } else if (state.stage === 'descending' || state.stage === 'down') {
        if (kneeAngle < state.minAngleReached) {
          state.minAngleReached = kneeAngle;
        }

        if (kneeAngle <= 100) {
          state.stage = 'down';
          feedback = 'Drive back up through heels!';
        } else {
          feedback = 'Squat lower (hips below parallel)';
        }

        // Return to standing
        if (kneeAngle >= 155) {
          if (state.minAngleReached <= 105) {
            repCompleted = true;
            if (state.minAngleReached <= 90) {
              quality = 'PERFECT';
              feedback = 'Flawless deep squat!';
            } else {
              quality = 'GOOD';
              feedback = 'Solid squat rep!';
            }
          } else {
            feedback = 'Squat deeper next time!';
          }
          state.stage = 'up';
          state.minAngleReached = 180;
        }
      }

      return {
        repCompleted,
        phase: state.stage,
        progress: Math.round(progress * 100),
        feedback,
        quality,
        metric: `${Math.round(kneeAngle)}°`,
        targetMetric: '< 100°',
      };
    },
  },

  // -------------------------------------------------------------
  // 2. PUSH-UPS
  // -------------------------------------------------------------
  pushups: {
    id: 'pushups',
    name: 'Push-ups',
    category: 'Upper Body',
    icon: '💪',
    description: 'Plank position, lower chest towards ground, press fully back up.',
    muscles: ['Chest', 'Triceps', 'Shoulders', 'Core'],
    cameraGuidance: 'Place camera at side angle near ground height for best tracking.',
    requiredKeypoints: ['left_shoulder', 'left_elbow', 'left_wrist', 'left_hip'],
    initState() {
      return {
        stage: 'up',
        minAngleReached: 180,
      };
    },
    evaluate(pose, state) {
      const leftShoulder = Geometry.getKeypoint(pose, 'left_shoulder');
      const leftElbow = Geometry.getKeypoint(pose, 'left_elbow');
      const leftWrist = Geometry.getKeypoint(pose, 'left_wrist');

      const rightShoulder = Geometry.getKeypoint(pose, 'right_shoulder');
      const rightElbow = Geometry.getKeypoint(pose, 'right_elbow');
      const rightWrist = Geometry.getKeypoint(pose, 'right_wrist');

      const leftValid = Geometry.isConfident(leftShoulder) && Geometry.isConfident(leftElbow) && Geometry.isConfident(leftWrist);
      const rightValid = Geometry.isConfident(rightShoulder) && Geometry.isConfident(rightElbow) && Geometry.isConfident(rightWrist);

      if (!leftValid && !rightValid) {
        return {
          repCompleted: false,
          phase: state.stage,
          progress: 0,
          feedback: 'Show shoulders, elbows & hands',
          quality: 'FAIR',
        };
      }

      const elbowAngle = leftValid
        ? Geometry.calculateAngle(leftShoulder, leftElbow, leftWrist)
        : Geometry.calculateAngle(rightShoulder, rightElbow, rightWrist);

      let repCompleted = false;
      let feedback = 'Lower chest toward floor';
      let quality = 'GOOD';

      // 160° is plank/up (0%), 90° is down (100%)
      const progress = Geometry.clamp((160 - elbowAngle) / (160 - 90), 0, 1);

      if (state.stage === 'up') {
        if (elbowAngle < 135) {
          state.stage = 'down';
          state.minAngleReached = elbowAngle;
        }
      } else if (state.stage === 'down') {
        if (elbowAngle < state.minAngleReached) {
          state.minAngleReached = elbowAngle;
        }

        if (elbowAngle <= 95) {
          feedback = 'Push up strong!';
        } else {
          feedback = 'Go lower to 90 degrees';
        }

        if (elbowAngle >= 150) {
          if (state.minAngleReached <= 100) {
            repCompleted = true;
            quality = state.minAngleReached <= 85 ? 'PERFECT' : 'GOOD';
            feedback = quality === 'PERFECT' ? 'Excellent chest depth!' : 'Good push-up!';
          }
          state.stage = 'up';
          state.minAngleReached = 180;
        }
      }

      return {
        repCompleted,
        phase: state.stage,
        progress: Math.round(progress * 100),
        feedback,
        quality,
        metric: `${Math.round(elbowAngle)}°`,
        targetMetric: '< 90°',
      };
    },
  },

  // -------------------------------------------------------------
  // 3. JUMPING JACKS
  // -------------------------------------------------------------
  jumping_jacks: {
    id: 'jumping_jacks',
    name: 'Jumping Jacks',
    category: 'Cardio',
    icon: '⭐',
    description: 'Jump feet wide while raising hands overhead, then return together.',
    muscles: ['Full Body', 'Cardio', 'Calves', 'Deltoids'],
    cameraGuidance: 'Full body head-to-toe should be in frame.',
    requiredKeypoints: ['left_wrist', 'right_wrist', 'left_shoulder', 'right_shoulder', 'left_ankle', 'right_ankle'],
    initState() {
      return {
        stage: 'closed', // 'closed' or 'open'
        maxSpread: 0,
      };
    },
    evaluate(pose, state) {
      const leftWrist = Geometry.getKeypoint(pose, 'left_wrist');
      const rightWrist = Geometry.getKeypoint(pose, 'right_wrist');
      const leftShoulder = Geometry.getKeypoint(pose, 'left_shoulder');
      const rightShoulder = Geometry.getKeypoint(pose, 'right_shoulder');
      const leftAnkle = Geometry.getKeypoint(pose, 'left_ankle');
      const rightAnkle = Geometry.getKeypoint(pose, 'right_ankle');

      if (
        !Geometry.isConfident(leftWrist) ||
        !Geometry.isConfident(rightWrist) ||
        !Geometry.isConfident(leftShoulder) ||
        !Geometry.isConfident(rightShoulder)
      ) {
        return {
          repCompleted: false,
          phase: state.stage,
          progress: 0,
          feedback: 'Keep hands and feet visible',
          quality: 'FAIR',
        };
      }

      const shoulderWidth = Math.max(20, Geometry.distance(leftShoulder, rightShoulder));
      const ankleDist =
        Geometry.isConfident(leftAnkle) && Geometry.isConfident(rightAnkle)
          ? Geometry.distance(leftAnkle, rightAnkle)
          : shoulderWidth * 1.5;

      const handsSpread = Geometry.distance(leftWrist, rightWrist);
      const avgWristY = (leftWrist.y + rightWrist.y) / 2;
      const avgShoulderY = (leftShoulder.y + rightShoulder.y) / 2;

      // Arms are overhead if wrists are above shoulders
      const armsUp = avgWristY < avgShoulderY - 20;
      const feetWide = ankleDist > shoulderWidth * 1.35;

      let repCompleted = false;
      let feedback = 'Jump feet out & clap overhead';
      let quality = 'GOOD';

      // Progress based on hands above shoulders
      const progress = armsUp && feetWide ? 1 : armsUp || feetWide ? 0.6 : 0.1;

      if (state.stage === 'closed') {
        if (armsUp && feetWide) {
          state.stage = 'open';
          feedback = 'Snap back to center!';
        }
      } else if (state.stage === 'open') {
        feedback = 'Bring hands & feet back in';
        if (!armsUp && avgWristY > avgShoulderY) {
          repCompleted = true;
          quality = feetWide ? 'GOOD' : 'PERFECT';
          feedback = 'Awesome jack!';
          state.stage = 'closed';
        }
      }

      return {
        repCompleted,
        phase: state.stage,
        progress: Math.round(progress * 100),
        feedback,
        quality,
        metric: state.stage.toUpperCase(),
        targetMetric: 'OPEN & CLOSE',
      };
    },
  },

  // -------------------------------------------------------------
  // 4. LUNGES
  // -------------------------------------------------------------
  lunges: {
    id: 'lunges',
    name: 'Lunges',
    category: 'Lower Body',
    icon: '🦵',
    description: 'Step forward into a 90-degree knee bend, lower rear knee, return.',
    muscles: ['Quadriceps', 'Glutes', 'Hamstrings', 'Calves'],
    cameraGuidance: 'Stand at a 45-degree angle so both legs are tracked.',
    requiredKeypoints: ['left_hip', 'right_hip', 'left_knee', 'right_knee', 'left_ankle', 'right_ankle'],
    initState() {
      return {
        stage: 'stand',
        minAngle: 180,
      };
    },
    evaluate(pose, state) {
      const lHip = Geometry.getKeypoint(pose, 'left_hip');
      const lKnee = Geometry.getKeypoint(pose, 'left_knee');
      const lAnkle = Geometry.getKeypoint(pose, 'left_ankle');
      const rHip = Geometry.getKeypoint(pose, 'right_hip');
      const rKnee = Geometry.getKeypoint(pose, 'right_knee');
      const rAnkle = Geometry.getKeypoint(pose, 'right_ankle');

      const lOk = Geometry.isConfident(lHip) && Geometry.isConfident(lKnee) && Geometry.isConfident(lAnkle);
      const rOk = Geometry.isConfident(rHip) && Geometry.isConfident(rKnee) && Geometry.isConfident(rAnkle);

      if (!lOk && !rOk) {
        return {
          repCompleted: false,
          phase: state.stage,
          progress: 0,
          feedback: 'Step back to show legs & feet',
          quality: 'FAIR',
        };
      }

      const lAngle = lOk ? Geometry.calculateAngle(lHip, lKnee, lAnkle) : 180;
      const rAngle = rOk ? Geometry.calculateAngle(rHip, rKnee, rAnkle) : 180;

      // The bending knee in a lunge has the smaller angle
      const leadKneeAngle = Math.min(lAngle, rAngle);

      let repCompleted = false;
      let feedback = 'Step forward and drop hips';
      let quality = 'GOOD';

      const progress = Geometry.clamp((160 - leadKneeAngle) / (160 - 95), 0, 1);

      if (state.stage === 'stand') {
        if (leadKneeAngle < 135) {
          state.stage = 'lunge';
          state.minAngle = leadKneeAngle;
        }
      } else if (state.stage === 'lunge') {
        if (leadKneeAngle < state.minAngle) state.minAngle = leadKneeAngle;

        if (leadKneeAngle <= 100) {
          feedback = 'Push back up to standing!';
        } else {
          feedback = 'Lower back knee closer to ground';
        }

        if (leadKneeAngle >= 155) {
          if (state.minAngle <= 110) {
            repCompleted = true;
            quality = state.minAngle <= 95 ? 'PERFECT' : 'GOOD';
            feedback = quality === 'PERFECT' ? 'Perfect 90° lunge!' : 'Good lunge!';
          }
          state.stage = 'stand';
          state.minAngle = 180;
        }
      }

      return {
        repCompleted,
        phase: state.stage,
        progress: Math.round(progress * 100),
        feedback,
        quality,
        metric: `${Math.round(leadKneeAngle)}°`,
        targetMetric: '< 100°',
      };
    },
  },

  // -------------------------------------------------------------
  // 5. SIT-UPS / CRUNCHES
  // -------------------------------------------------------------
  situps: {
    id: 'situps',
    name: 'Sit-ups',
    category: 'Core',
    icon: '⚡',
    description: 'Lie flat, engage core to curl torso up towards knees, lower slowly.',
    muscles: ['Abdominals', 'Obliques', 'Hip Flexors'],
    cameraGuidance: 'Place device on floor or low table with side view of mat.',
    requiredKeypoints: ['left_shoulder', 'left_hip', 'left_knee'],
    initState() {
      return {
        stage: 'down',
        minAngle: 180,
      };
    },
    evaluate(pose, state) {
      const lShoulder = Geometry.getKeypoint(pose, 'left_shoulder');
      const lHip = Geometry.getKeypoint(pose, 'left_hip');
      const lKnee = Geometry.getKeypoint(pose, 'left_knee');

      const rShoulder = Geometry.getKeypoint(pose, 'right_shoulder');
      const rHip = Geometry.getKeypoint(pose, 'right_hip');
      const rKnee = Geometry.getKeypoint(pose, 'right_knee');

      const lOk = Geometry.isConfident(lShoulder) && Geometry.isConfident(lHip) && Geometry.isConfident(lKnee);
      const rOk = Geometry.isConfident(rShoulder) && Geometry.isConfident(rHip) && Geometry.isConfident(rKnee);

      if (!lOk && !rOk) {
        return {
          repCompleted: false,
          phase: state.stage,
          progress: 0,
          feedback: 'Show shoulders, hips and knees',
          quality: 'FAIR',
        };
      }

      const torsoAngle = lOk
        ? Geometry.calculateAngle(lShoulder, lHip, lKnee)
        : Geometry.calculateAngle(rShoulder, rHip, rKnee);

      let repCompleted = false;
      let feedback = 'Crunch torso up towards knees';
      let quality = 'GOOD';

      // 130° is lying down (0%), 65° is sitting up (100%)
      const progress = Geometry.clamp((130 - torsoAngle) / (130 - 65), 0, 1);

      if (state.stage === 'down') {
        if (torsoAngle < 100) {
          state.stage = 'up';
          state.minAngle = torsoAngle;
        }
      } else if (state.stage === 'up') {
        if (torsoAngle < state.minAngle) state.minAngle = torsoAngle;

        if (torsoAngle <= 75) {
          feedback = 'Lower shoulders back down with control';
        } else {
          feedback = 'Lift torso higher!';
        }

        if (torsoAngle >= 120) {
          if (state.minAngle <= 80) {
            repCompleted = true;
            quality = state.minAngle <= 65 ? 'PERFECT' : 'GOOD';
            feedback = quality === 'PERFECT' ? 'Max core contraction!' : 'Great sit-up!';
          }
          state.stage = 'down';
          state.minAngle = 180;
        }
      }

      return {
        repCompleted,
        phase: state.stage,
        progress: Math.round(progress * 100),
        feedback,
        quality,
        metric: `${Math.round(torsoAngle)}°`,
        targetMetric: '< 75°',
      };
    },
  },

  // -------------------------------------------------------------
  // 6. HIGH KNEES
  // -------------------------------------------------------------
  high_knees: {
    id: 'high_knees',
    name: 'High Knees',
    category: 'Cardio',
    icon: '🏃‍♂️',
    description: 'Sprint in place driving alternating knees up to waist level.',
    muscles: ['Hip Flexors', 'Quads', 'Calves', 'Cardiovascular'],
    cameraGuidance: 'Full body view, stay centered in front of camera.',
    requiredKeypoints: ['left_hip', 'right_hip', 'left_knee', 'right_knee'],
    initState() {
      return {
        stage: 'neutral',
        lastLegUp: null,
      };
    },
    evaluate(pose, state) {
      const lHip = Geometry.getKeypoint(pose, 'left_hip');
      const rHip = Geometry.getKeypoint(pose, 'right_hip');
      const lKnee = Geometry.getKeypoint(pose, 'left_knee');
      const rKnee = Geometry.getKeypoint(pose, 'right_knee');

      if (!Geometry.isConfident(lHip) || !Geometry.isConfident(rHip) || !Geometry.isConfident(lKnee) || !Geometry.isConfident(rKnee)) {
        return {
          repCompleted: false,
          phase: state.stage,
          progress: 0,
          feedback: 'Show hips and knees',
          quality: 'FAIR',
        };
      }

      const avgHipY = (lHip.y + rHip.y) / 2;
      const leftLift = avgHipY - lKnee.y;
      const rightLift = avgHipY - rKnee.y;

      let repCompleted = false;
      let feedback = 'Drive knees up to hip height!';
      let quality = 'GOOD';

      // If knee Y is close to hip Y (offset < 40px in screen space), that knee is high!
      const leftHigh = lKnee.y <= avgHipY + 35;
      const rightHigh = rKnee.y <= avgHipY + 35;

      const progress = Math.max(
        0,
        Math.min(1, Math.max(leftLift + 60, rightLift + 60) / 100)
      );

      if (leftHigh && state.lastLegUp !== 'left') {
        state.lastLegUp = 'left';
        repCompleted = true;
        quality = lKnee.y < avgHipY ? 'PERFECT' : 'GOOD';
        feedback = 'Left knee high! Now right!';
      } else if (rightHigh && state.lastLegUp !== 'right') {
        state.lastLegUp = 'right';
        repCompleted = true;
        quality = rKnee.y < avgHipY ? 'PERFECT' : 'GOOD';
        feedback = 'Right knee high! Now left!';
      }

      return {
        repCompleted,
        phase: state.lastLegUp || 'ready',
        progress: Math.round(progress * 100),
        feedback,
        quality,
        metric: state.lastLegUp ? `${state.lastLegUp.toUpperCase()} UP` : 'PUMP KNEES',
        targetMetric: 'HIP LEVEL',
      };
    },
  },

  // -------------------------------------------------------------
  // 7. BICEP CURLS
  // -------------------------------------------------------------
  bicep_curls: {
    id: 'bicep_curls',
    name: 'Bicep Curls',
    category: 'Upper Body',
    icon: '🔥',
    description: 'Keep elbows tucked, curl wrists up to shoulders, lower smoothly.',
    muscles: ['Biceps', 'Brachialis', 'Forearms'],
    cameraGuidance: 'Upper body / torso clearly visible facing camera.',
    requiredKeypoints: ['left_shoulder', 'left_elbow', 'left_wrist'],
    initState() {
      return {
        stage: 'down',
        minAngle: 180,
      };
    },
    evaluate(pose, state) {
      const lS = Geometry.getKeypoint(pose, 'left_shoulder');
      const lE = Geometry.getKeypoint(pose, 'left_elbow');
      const lW = Geometry.getKeypoint(pose, 'left_wrist');

      const rS = Geometry.getKeypoint(pose, 'right_shoulder');
      const rE = Geometry.getKeypoint(pose, 'right_elbow');
      const rW = Geometry.getKeypoint(pose, 'right_wrist');

      const lOk = Geometry.isConfident(lS) && Geometry.isConfident(lE) && Geometry.isConfident(lW);
      const rOk = Geometry.isConfident(rS) && Geometry.isConfident(rE) && Geometry.isConfident(rW);

      if (!lOk && !rOk) {
        return {
          repCompleted: false,
          phase: state.stage,
          progress: 0,
          feedback: 'Show arms & shoulders clearly',
          quality: 'FAIR',
        };
      }

      const lAngle = lOk ? Geometry.calculateAngle(lS, lE, lW) : 180;
      const rAngle = rOk ? Geometry.calculateAngle(rS, rE, rW) : 180;

      // Track the arm curling the most (or average if both)
      const elbowAngle = Math.min(lAngle, rAngle);

      let repCompleted = false;
      let feedback = 'Curl hands up towards shoulders';
      let quality = 'GOOD';

      // 150° is extended (0%), 45° is curled (100%)
      const progress = Geometry.clamp((150 - elbowAngle) / (150 - 45), 0, 1);

      if (state.stage === 'down') {
        if (elbowAngle < 120) {
          state.stage = 'up';
          state.minAngle = elbowAngle;
        }
      } else if (state.stage === 'up') {
        if (elbowAngle < state.minAngle) state.minAngle = elbowAngle;

        if (elbowAngle <= 55) {
          feedback = 'Squeeze at top, now lower fully';
        } else {
          feedback = 'Curl higher to shoulders!';
        }

        if (elbowAngle >= 145) {
          if (state.minAngle <= 65) {
            repCompleted = true;
            quality = state.minAngle <= 45 ? 'PERFECT' : 'GOOD';
            feedback = quality === 'PERFECT' ? 'Full peak contraction!' : 'Good curl!';
          }
          state.stage = 'down';
          state.minAngle = 180;
        }
      }

      return {
        repCompleted,
        phase: state.stage,
        progress: Math.round(progress * 100),
        feedback,
        quality,
        metric: `${Math.round(elbowAngle)}°`,
        targetMetric: '< 55°',
      };
    },
  },

  // -------------------------------------------------------------
  // 8. SHOULDER PRESSES
  // -------------------------------------------------------------
  shoulder_press: {
    id: 'shoulder_press',
    name: 'Shoulder Press',
    category: 'Upper Body',
    icon: '🚀',
    description: 'Start with hands at shoulder level, press arms straight overhead.',
    muscles: ['Deltoids', 'Triceps', 'Upper Trapezius', 'Core'],
    cameraGuidance: 'Frame upper body and leave clearance overhead for hands.',
    requiredKeypoints: ['left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow', 'left_wrist', 'right_wrist'],
    initState() {
      return {
        stage: 'down',
        maxHeightReached: 0,
      };
    },
    evaluate(pose, state) {
      const lS = Geometry.getKeypoint(pose, 'left_shoulder');
      const rS = Geometry.getKeypoint(pose, 'right_shoulder');
      const lW = Geometry.getKeypoint(pose, 'left_wrist');
      const rW = Geometry.getKeypoint(pose, 'right_wrist');
      const lE = Geometry.getKeypoint(pose, 'left_elbow');
      const rE = Geometry.getKeypoint(pose, 'right_elbow');

      if (!Geometry.isConfident(lS) || !Geometry.isConfident(rS) || !Geometry.isConfident(lW) || !Geometry.isConfident(rW)) {
        return {
          repCompleted: false,
          phase: state.stage,
          progress: 0,
          feedback: 'Show shoulders, elbows and hands',
          quality: 'FAIR',
        };
      }

      const avgShoulderY = (lS.y + rS.y) / 2;
      const avgWristY = (lW.y + rW.y) / 2;

      // When arms are extended overhead, wrists are well above shoulders (wristY < shoulderY - 80)
      const pressHeight = avgShoulderY - avgWristY;
      let leftElbowAngle = 180;
      let rightElbowAngle = 180;
      if (Geometry.isConfident(lE)) leftElbowAngle = Geometry.calculateAngle(lS, lE, lW);
      if (Geometry.isConfident(rE)) rightElbowAngle = Geometry.calculateAngle(rS, rE, rW);
      const avgArmAngle = (leftElbowAngle + rightElbowAngle) / 2;

      let repCompleted = false;
      let feedback = 'Press arms straight overhead';
      let quality = 'GOOD';

      // 0px overhead difference is 0%, 120px overhead is 100%
      const progress = Geometry.clamp(pressHeight / 120, 0, 1);

      if (state.stage === 'down') {
        if (pressHeight > 60) {
          state.stage = 'up';
          state.maxHeightReached = pressHeight;
        }
      } else if (state.stage === 'up') {
        if (pressHeight > state.maxHeightReached) state.maxHeightReached = pressHeight;

        if (avgArmAngle > 150 && pressHeight > 100) {
          feedback = 'Lock out at top, then lower to ears';
        }

        if (pressHeight < 35) {
          if (state.maxHeightReached > 90) {
            repCompleted = true;
            quality = state.maxHeightReached > 120 && avgArmAngle > 155 ? 'PERFECT' : 'GOOD';
            feedback = quality === 'PERFECT' ? 'Strong overhead press!' : 'Good rep!';
          }
          state.stage = 'down';
          state.maxHeightReached = 0;
        }
      }

      return {
        repCompleted,
        phase: state.stage,
        progress: Math.round(progress * 100),
        feedback,
        quality,
        metric: `${Math.round(avgArmAngle)}°`,
        targetMetric: '> 155°',
      };
    },
  },

  // -------------------------------------------------------------
  // 9. SIDE LUNGES
  // -------------------------------------------------------------
  side_lunges: {
    id: 'side_lunges',
    name: 'Side Lunges',
    category: 'Lower Body',
    icon: '↔️',
    description: 'Step wide to one side, sink into hip while other leg stays straight.',
    muscles: ['Adductors', 'Glutes', 'Quads', 'Hamstrings'],
    cameraGuidance: 'Full body view, allow ample lateral space to step side-to-side.',
    requiredKeypoints: ['left_hip', 'right_hip', 'left_knee', 'right_knee', 'left_ankle', 'right_ankle'],
    initState() {
      return {
        stage: 'center',
        activeSide: null,
        minAngle: 180,
      };
    },
    evaluate(pose, state) {
      const lHip = Geometry.getKeypoint(pose, 'left_hip');
      const rHip = Geometry.getKeypoint(pose, 'right_hip');
      const lKnee = Geometry.getKeypoint(pose, 'left_knee');
      const rKnee = Geometry.getKeypoint(pose, 'right_knee');
      const lAnkle = Geometry.getKeypoint(pose, 'left_ankle');
      const rAnkle = Geometry.getKeypoint(pose, 'right_ankle');

      const lOk = Geometry.isConfident(lHip) && Geometry.isConfident(lKnee) && Geometry.isConfident(lAnkle);
      const rOk = Geometry.isConfident(rHip) && Geometry.isConfident(rKnee) && Geometry.isConfident(rAnkle);

      if (!lOk || !rOk) {
        return {
          repCompleted: false,
          phase: state.stage,
          progress: 0,
          feedback: 'Show both legs and feet clearly',
          quality: 'FAIR',
        };
      }

      const lAngle = Geometry.calculateAngle(lHip, lKnee, lAnkle);
      const rAngle = Geometry.calculateAngle(rHip, rKnee, rAnkle);

      const bendingSide = lAngle < rAngle ? 'left' : 'right';
      const bendAngle = Math.min(lAngle, rAngle);
      const straightAngle = Math.max(lAngle, rAngle);

      let repCompleted = false;
      let feedback = 'Step wide to one side & sink hips';
      let quality = 'GOOD';

      const progress = Geometry.clamp((160 - bendAngle) / (160 - 105), 0, 1);

      if (state.stage === 'center') {
        if (bendAngle < 135 && straightAngle > 150) {
          state.stage = 'lunge';
          state.activeSide = bendingSide;
          state.minAngle = bendAngle;
        }
      } else if (state.stage === 'lunge') {
        if (bendAngle < state.minAngle) state.minAngle = bendAngle;

        if (bendAngle <= 110) {
          feedback = 'Push back up to center!';
        } else {
          feedback = 'Sink hips lower on bent knee';
        }

        if (bendAngle >= 155) {
          if (state.minAngle <= 115) {
            repCompleted = true;
            quality = state.minAngle <= 100 ? 'PERFECT' : 'GOOD';
            feedback = quality === 'PERFECT' ? 'Deep lateral stretch!' : 'Nice side lunge!';
          }
          state.stage = 'center';
          state.activeSide = null;
          state.minAngle = 180;
        }
      }

      return {
        repCompleted,
        phase: state.stage,
        progress: Math.round(progress * 100),
        feedback,
        quality,
        metric: `${Math.round(bendAngle)}°`,
        targetMetric: '< 110°',
      };
    },
  },

  // -------------------------------------------------------------
  // 10. BURPEES
  // -------------------------------------------------------------
  burpees: {
    id: 'burpees',
    name: 'Burpees',
    category: 'Full Body',
    icon: '💥',
    description: 'Drop from standing into a plank, snap feet forward, jump up!',
    muscles: ['Full Body', 'Cardio', 'Chest', 'Core', 'Legs'],
    cameraGuidance: 'Full body view with floor visible and head room for the jump.',
    requiredKeypoints: ['nose', 'left_shoulder', 'left_hip', 'left_ankle', 'left_wrist'],
    initState() {
      return {
        stage: 'stand', // 'stand' -> 'plank' -> 'jump'
        plankVerified: false,
      };
    },
    evaluate(pose, state) {
      const nose = Geometry.getKeypoint(pose, 'nose');
      const shoulder = Geometry.getKeypoint(pose, 'left_shoulder') || Geometry.getKeypoint(pose, 'right_shoulder');
      const hip = Geometry.getKeypoint(pose, 'left_hip') || Geometry.getKeypoint(pose, 'right_hip');
      const ankle = Geometry.getKeypoint(pose, 'left_ankle') || Geometry.getKeypoint(pose, 'right_ankle');
      const wrist = Geometry.getKeypoint(pose, 'left_wrist') || Geometry.getKeypoint(pose, 'right_wrist');

      if (!Geometry.isConfident(shoulder) || !Geometry.isConfident(hip)) {
        return {
          repCompleted: false,
          phase: state.stage,
          progress: 0,
          feedback: 'Stay in camera view',
          quality: 'FAIR',
        };
      }

      // Torso vertical vs horizontal check
      const dy = Math.abs(shoulder.y - hip.y);
      const dx = Math.abs(shoulder.x - hip.x);
      const isHorizontalPlank = dy < 90 || (wrist && Math.abs(wrist.y - shoulder.y) < 60 && hip.y < shoulder.y + 100);
      const isUpright = dy > 130 && shoulder.y < hip.y;
      const handsOverhead = wrist && nose && wrist.y < nose.y;

      let repCompleted = false;
      let feedback = 'Drop down to plank position';
      let quality = 'GOOD';
      let progress = 0;

      if (state.stage === 'stand') {
        progress = 20;
        feedback = 'Drop down hands to floor!';
        if (isHorizontalPlank) {
          state.stage = 'plank';
          state.plankVerified = true;
          feedback = 'Plank hit! Now snap in & jump!';
        }
      } else if (state.stage === 'plank') {
        progress = 60;
        feedback = 'Snap feet under hips and jump!';
        if (isUpright) {
          state.stage = 'jump';
        }
      } else if (state.stage === 'jump') {
        progress = 90;
        feedback = 'Explosive jump with hands up!';
        if (handsOverhead || isUpright) {
          repCompleted = true;
          quality = handsOverhead ? 'PERFECT' : 'GOOD';
          feedback = quality === 'PERFECT' ? 'Beast mode burpee!' : 'Solid burpee!';
          state.stage = 'stand';
          state.plankVerified = false;
        }
      }

      return {
        repCompleted,
        phase: state.stage.toUpperCase(),
        progress,
        feedback,
        quality,
        metric: state.stage.toUpperCase(),
        targetMetric: 'PLANK -> JUMP',
      };
    },
  },
};

// Export for module/script usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { EXERCISES };
}
