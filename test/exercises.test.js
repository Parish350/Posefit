/**
 * PoseFit Arcade - Exercise Evaluation & Math Tests
 */

const assert = require('assert');
const Geometry = require('../js/geometry');
const { EXERCISES } = require('../js/exercises');

console.log('🧪 Starting PoseFit Arcade Test Suite...\n');

// 1. Test Geometry Math
console.log('--- 1. Testing Geometry & Angles ---');
{
  const pA = { x: 0, y: 10 };
  const pB = { x: 0, y: 0 };
  const pC = { x: 10, y: 0 };

  const rightAngle = Geometry.calculateAngle(pA, pB, pC);
  assert.strictEqual(Math.round(rightAngle), 90, 'Right angle should equal 90 degrees');

  const pStraight = { x: 0, y: -10 };
  const straightAngle = Geometry.calculateAngle(pA, pB, pStraight);
  assert.strictEqual(Math.round(straightAngle), 180, 'Straight line angle should equal 180 degrees');

  const dist = Geometry.distance({ x: 0, y: 0 }, { x: 3, y: 4 });
  assert.strictEqual(dist, 5, '3-4-5 triangle distance should equal 5');

  console.log('✅ Geometry angle & distance math passed.');
}

// 2. Test All 10 Exercises Exist & Have Correct Schema
console.log('\n--- 2. Validating 10 Exercises Registry ---');
const expectedExercises = [
  'squats',
  'pushups',
  'jumping_jacks',
  'lunges',
  'situps',
  'high_knees',
  'bicep_curls',
  'shoulder_press',
  'side_lunges',
  'burpees',
];

assert.strictEqual(
  Object.keys(EXERCISES).length,
  10,
  `Should have exactly 10 exercises registered. Found: ${Object.keys(EXERCISES).length}`
);

expectedExercises.forEach((id) => {
  const ex = EXERCISES[id];
  assert.ok(ex, `Exercise '${id}' must exist`);
  assert.ok(ex.name, `Exercise '${id}' must have a name`);
  assert.ok(ex.category, `Exercise '${id}' must have a category`);
  assert.ok(Array.isArray(ex.muscles) && ex.muscles.length > 0, `Exercise '${id}' must have targeted muscles`);
  assert.strictEqual(typeof ex.initState, 'function', `Exercise '${id}' must have initState()`);
  assert.strictEqual(typeof ex.evaluate, 'function', `Exercise '${id}' must have evaluate()`);
  console.log(`  ✓ ${ex.icon} ${ex.name} [${ex.category}] valid`);
});

// 3. Test Squat Detection Lifecycle
console.log('\n--- 3. Testing Squat Rep State Machine ---');
{
  const squat = EXERCISES.squats;
  const state = squat.initState();

  // Helper to make mock pose keypoints
  function makePose(leftKneePos, rightKneePos) {
    return {
      keypoints: [
        { name: 'left_hip', x: 200, y: 200, score: 0.9 },
        { name: 'left_knee', x: leftKneePos.x, y: leftKneePos.y, score: 0.9 },
        { name: 'left_ankle', x: 200, y: 400, score: 0.9 },
        { name: 'right_hip', x: 250, y: 200, score: 0.9 },
        { name: 'right_knee', x: rightKneePos.x, y: rightKneePos.y, score: 0.9 },
        { name: 'right_ankle', x: 250, y: 400, score: 0.9 },
      ],
    };
  }

  // Phase 1: Standing tall (approx 180 degrees)
  const standingPose = makePose({ x: 200, y: 300 }, { x: 250, y: 300 });
  let res = squat.evaluate(standingPose, state);
  assert.strictEqual(res.repCompleted, false, 'Standing should not trigger rep complete');
  assert.strictEqual(state.stage, 'up', 'Initial state should be up');

  // Phase 2: Squat down to 90 degrees
  // Hip at (200, 200), Knee at (100, 200), Ankle at (100, 300) => 90 deg
  const downPose = {
    keypoints: [
      { name: 'left_hip', x: 200, y: 200, score: 0.9 },
      { name: 'left_knee', x: 100, y: 200, score: 0.9 },
      { name: 'left_ankle', x: 100, y: 300, score: 0.9 },
      { name: 'right_hip', x: 250, y: 200, score: 0.9 },
      { name: 'right_knee', x: 350, y: 200, score: 0.9 },
      { name: 'right_ankle', x: 350, y: 300, score: 0.9 },
    ],
  };
  res = squat.evaluate(downPose, state);
  assert.strictEqual(res.repCompleted, false, 'Bottom of squat should not trigger rep complete yet');
  assert.strictEqual(state.stage, 'down', 'State should transition to down');
  assert.strictEqual(res.progress, 100, 'Down position should register 100% rep depth');

  // Phase 3: Stand back up
  res = squat.evaluate(standingPose, state);
  assert.strictEqual(res.repCompleted, true, 'Standing back up should complete 1 full squat rep!');
  assert.strictEqual(res.quality, 'PERFECT', 'Deep 90-degree squat should receive PERFECT rating');
  assert.strictEqual(state.stage, 'up', 'State resets to up for next rep');

  console.log('✅ Squat full rep state machine passed.');
}

// 4. Test Bicep Curl Lifecycle
console.log('\n--- 4. Testing Bicep Curl Rep State Machine ---');
{
  const curl = EXERCISES.bicep_curls;
  const state = curl.initState();

  // Extended arm: Shoulder (100, 100), Elbow (100, 200), Wrist (100, 300) => 180 deg
  const extendedPose = {
    keypoints: [
      { name: 'left_shoulder', x: 100, y: 100, score: 0.9 },
      { name: 'left_elbow', x: 100, y: 200, score: 0.9 },
      { name: 'left_wrist', x: 100, y: 300, score: 0.9 },
    ],
  };

  let res = curl.evaluate(extendedPose, state);
  assert.strictEqual(res.repCompleted, false);
  assert.strictEqual(state.stage, 'down');

  // Curled arm: Wrist curls up near shoulder: Shoulder (100, 100), Elbow (100, 200), Wrist (100, 110) => ~10 deg
  const curledPose = {
    keypoints: [
      { name: 'left_shoulder', x: 100, y: 100, score: 0.9 },
      { name: 'left_elbow', x: 100, y: 200, score: 0.9 },
      { name: 'left_wrist', x: 100, y: 110, score: 0.9 },
    ],
  };

  res = curl.evaluate(curledPose, state);
  assert.strictEqual(res.repCompleted, false);
  assert.strictEqual(state.stage, 'up');

  // Lower arm back down
  res = curl.evaluate(extendedPose, state);
  assert.strictEqual(res.repCompleted, true, 'Lowering arm should complete the bicep curl rep!');
  assert.strictEqual(res.quality, 'PERFECT');

  console.log('✅ Bicep curl rep state machine passed.');
}

// 5. Test Jumping Jacks State Machine
console.log('\n--- 5. Testing Jumping Jacks State Machine ---');
{
  const jj = EXERCISES.jumping_jacks;
  const state = jj.initState();

  // Closed position: arms down, feet together
  const closedPose = {
    keypoints: [
      { name: 'left_shoulder', x: 200, y: 150, score: 0.9 },
      { name: 'right_shoulder', x: 250, y: 150, score: 0.9 },
      { name: 'left_wrist', x: 190, y: 250, score: 0.9 },
      { name: 'right_wrist', x: 260, y: 250, score: 0.9 },
      { name: 'left_ankle', x: 210, y: 400, score: 0.9 },
      { name: 'right_ankle', x: 240, y: 400, score: 0.9 },
    ],
  };

  let res = jj.evaluate(closedPose, state);
  assert.strictEqual(res.repCompleted, false);
  assert.strictEqual(state.stage, 'closed');

  // Open position: arms overhead, feet spread wide
  const openPose = {
    keypoints: [
      { name: 'left_shoulder', x: 200, y: 150, score: 0.9 },
      { name: 'right_shoulder', x: 250, y: 150, score: 0.9 },
      { name: 'left_wrist', x: 150, y: 80, score: 0.9 }, // above shoulder
      { name: 'right_wrist', x: 300, y: 80, score: 0.9 }, // above shoulder
      { name: 'left_ankle', x: 120, y: 400, score: 0.9 }, // spread
      { name: 'right_ankle', x: 330, y: 400, score: 0.9 }, // spread
    ],
  };

  res = jj.evaluate(openPose, state);
  assert.strictEqual(res.repCompleted, false);
  assert.strictEqual(state.stage, 'open');

  // Return to closed
  res = jj.evaluate(closedPose, state);
  assert.strictEqual(res.repCompleted, true, 'Returning to closed should complete 1 jumping jack rep!');
  assert.strictEqual(state.stage, 'closed');

  console.log('✅ Jumping jacks rep state machine passed.');
}

// 6. Test Shoulder Press State Machine
console.log('\n--- 6. Testing Shoulder Press State Machine ---');
{
  const sp = EXERCISES.shoulder_press;
  const state = sp.initState();

  // Down position: wrists near shoulder level
  const downPose = {
    keypoints: [
      { name: 'left_shoulder', x: 180, y: 180, score: 0.9 },
      { name: 'right_shoulder', x: 260, y: 180, score: 0.9 },
      { name: 'left_elbow', x: 160, y: 200, score: 0.9 },
      { name: 'right_elbow', x: 280, y: 200, score: 0.9 },
      { name: 'left_wrist', x: 160, y: 170, score: 0.9 },
      { name: 'right_wrist', x: 280, y: 170, score: 0.9 },
    ],
  };

  let res = sp.evaluate(downPose, state);
  assert.strictEqual(res.repCompleted, false);

  // Overhead Pressed position: wrists extended high above shoulders
  const pressedPose = {
    keypoints: [
      { name: 'left_shoulder', x: 180, y: 180, score: 0.9 },
      { name: 'right_shoulder', x: 260, y: 180, score: 0.9 },
      { name: 'left_elbow', x: 180, y: 100, score: 0.9 },
      { name: 'right_elbow', x: 260, y: 100, score: 0.9 },
      { name: 'left_wrist', x: 180, y: 40, score: 0.9 },
      { name: 'right_wrist', x: 260, y: 40, score: 0.9 },
    ],
  };

  res = sp.evaluate(pressedPose, state);
  assert.strictEqual(res.repCompleted, false);
  assert.strictEqual(state.stage, 'up');

  // Lower back down
  res = sp.evaluate(downPose, state);
  assert.strictEqual(res.repCompleted, true, 'Lowering from press completes 1 shoulder press rep!');
  assert.strictEqual(state.stage, 'down');

  console.log('✅ Shoulder press rep state machine passed.');
}

console.log('\n=============================================');
console.log('🎉 ALL 6 TEST SUITES PASSED CLEANLY! (100%)');
console.log('=============================================\n');
