/**
 * PoseFit Arcade - Workout Routine Library & Types
 * Supports rep-based steps, timed interval steps, and rest transitions.
 */

const ROUTINE_TYPES = [
  'All',
  'Cardio',
  'Strength',
  'Core',
  'Full Body',
  'Mobility',
];

const ROUTINES = [
  {
    id: 'hiit_cardio',
    name: 'HIIT Cardio Blast',
    type: 'Cardio',
    difficulty: 'Intense',
    icon: '🔥',
    description: 'High-energy timed intervals to spike your heart rate and burn calories fast.',
    steps: [
      { exerciseId: 'jumping_jacks', durationSec: 30, label: 'Jumping Jacks (30s)' },
      { exerciseId: 'high_knees', durationSec: 30, label: 'High Knees (30s)' },
      { type: 'rest', durationSec: 10, label: 'Quick Breather (10s)' },
      { exerciseId: 'burpees', durationSec: 30, label: 'Burpees (30s)' },
      { exerciseId: 'jumping_jacks', durationSec: 30, label: 'Jumping Jacks Finisher (30s)' },
    ],
  },
  {
    id: 'lower_power',
    name: 'Lower Body Power',
    type: 'Strength',
    difficulty: 'Medium',
    icon: '🦵',
    description: 'Sculpt quads, glutes, and hamstrings with progressive rep targets.',
    steps: [
      { exerciseId: 'squats', targetReps: 12, label: 'Squats ×12' },
      { exerciseId: 'lunges', targetReps: 10, label: 'Lunges ×10' },
      { exerciseId: 'side_lunges', targetReps: 10, label: 'Side Lunges ×10' },
      { exerciseId: 'squats', targetReps: 15, label: 'Squat Burnout ×15' },
    ],
  },
  {
    id: 'upper_pump',
    name: 'Upper Body Pump',
    type: 'Strength',
    difficulty: 'Medium',
    icon: '💪',
    description: 'Target chest, biceps, and shoulders in one focused circuit.',
    steps: [
      { exerciseId: 'pushups', targetReps: 10, label: 'Push-ups ×10' },
      { exerciseId: 'bicep_curls', targetReps: 12, label: 'Bicep Curls ×12' },
      { exerciseId: 'shoulder_press', targetReps: 12, label: 'Shoulder Press ×12' },
      { exerciseId: 'pushups', targetReps: 10, label: 'Push-ups Finisher ×10' },
    ],
  },
  {
    id: 'core_conditioning',
    name: 'Core & Conditioning',
    type: 'Core',
    difficulty: 'Hard',
    icon: '⚡',
    description: 'Alternate abdominal work with explosive conditioning.',
    steps: [
      { exerciseId: 'situps', targetReps: 12, label: 'Sit-ups ×12' },
      { exerciseId: 'high_knees', durationSec: 30, label: 'High Knees (30s)' },
      { exerciseId: 'burpees', targetReps: 8, label: 'Burpees ×8' },
      { exerciseId: 'situps', targetReps: 12, label: 'Sit-ups Finisher ×12' },
    ],
  },
  {
    id: 'full_body_express',
    name: 'Full Body Express',
    type: 'Full Body',
    difficulty: 'Medium',
    icon: '🌟',
    description: 'A balanced 4-move circuit hitting every major muscle group.',
    steps: [
      { exerciseId: 'squats', targetReps: 10, label: 'Squats ×10' },
      { exerciseId: 'pushups', targetReps: 8, label: 'Push-ups ×8' },
      { exerciseId: 'jumping_jacks', targetReps: 20, label: 'Jumping Jacks ×20' },
      { exerciseId: 'burpees', targetReps: 6, label: 'Burpees ×6' },
    ],
  },
  {
    id: 'morning_warmup',
    name: 'Morning Warm-Up',
    type: 'Mobility',
    difficulty: 'Easy',
    icon: '☀️',
    description: 'Loosen joints, wake up your posture, and build light momentum.',
    steps: [
      { exerciseId: 'jumping_jacks', durationSec: 20, label: 'Jumping Jacks (20s)' },
      { exerciseId: 'side_lunges', targetReps: 8, label: 'Side Lunges ×8' },
      { exerciseId: 'high_knees', durationSec: 20, label: 'High Knees (20s)' },
      { exerciseId: 'shoulder_press', targetReps: 10, label: 'Shoulder Press ×10' },
    ],
  },
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ROUTINE_TYPES, ROUTINES };
}
