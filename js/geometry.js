/**
 * PoseFit Arcade - Geometry & Math Utilities
 * Vector mathematics, angle calculations, and keypoint smoothing
 */

const Geometry = {
  /**
   * Calculate angle at point B formed by line segments BA and BC (0 to 180 degrees)
   * @param {Object} a - Point A {x, y}
   * @param {Object} b - Vertex point B {x, y}
   * @param {Object} c - Point C {x, y}
   * @returns {number} Angle in degrees
   */
  calculateAngle(a, b, c) {
    if (!a || !b || !c) return 0;
    const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
    let angle = Math.abs((radians * 180.0) / Math.PI);
    if (angle > 180.0) {
      angle = 360.0 - angle;
    }
    return angle;
  },

  /**
   * Euclidean distance between two points
   */
  distance(p1, p2) {
    if (!p1 || !p2) return 0;
    const dx = p1.x - p2.x;
    const dy = p1.y - p2.y;
    return Math.sqrt(dx * dx + dy * dy);
  },

  /**
   * Midpoint between two points
   */
  midpoint(p1, p2) {
    if (!p1 || !p2) return { x: 0, y: 0 };
    return {
      x: (p1.x + p2.x) / 2,
      y: (p1.y + p2.y) / 2,
    };
  },

  /**
   * Check if confidence score meets the minimum threshold
   */
  isConfident(keypoint, threshold = 0.35) {
    return keypoint && keypoint.score !== undefined && keypoint.score >= threshold;
  },

  /**
   * Check if all specified keypoint names exist and meet confidence threshold
   */
  areConfident(pose, keypointNames, threshold = 0.35) {
    if (!pose || !pose.keypoints) return false;
    for (const name of keypointNames) {
      const kp = this.getKeypoint(pose, name);
      if (!this.isConfident(kp, threshold)) return false;
    }
    return true;
  },

  /**
   * Retrieve a keypoint by name from pose
   */
  getKeypoint(pose, name) {
    if (!pose || !pose.keypoints) return null;
    return pose.keypoints.find((k) => k.name === name) || null;
  },

  /**
   * Exponential moving average smoothing for keypoints to eliminate webcam jitter
   */
  smoothKeypoints(prevKeypoints, currentKeypoints, alpha = 0.65) {
    if (!prevKeypoints || prevKeypoints.length !== currentKeypoints.length) {
      return currentKeypoints.map((k) => ({ ...k }));
    }

    return currentKeypoints.map((curr, i) => {
      const prev = prevKeypoints[i];
      if (!prev || !curr) return curr;

      // If current confidence is low, keep more of the previous position
      const effectiveAlpha = curr.score && curr.score < 0.4 ? alpha * 0.5 : alpha;

      return {
        ...curr,
        x: prev.x + effectiveAlpha * (curr.x - prev.x),
        y: prev.y + effectiveAlpha * (curr.y - prev.y),
      };
    });
  },

  /**
   * Normalizes progress ratio between 0 and 1
   */
  clamp(value, min = 0, max = 1) {
    return Math.max(min, Math.min(max, value));
  },

  /**
   * Maps a value from inMin-inMax to outMin-outMax
   */
  mapRange(value, inMin, inMax, outMin, outMax) {
    const clamped = this.clamp((value - inMin) / (inMax - inMin), 0, 1);
    return outMin + clamped * (outMax - outMin);
  },
};

// Export for module/script usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Geometry;
}
