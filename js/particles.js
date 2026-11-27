/**
 * PoseFit Arcade - Particle & Floating Juice Effects
 * High-performance 2D canvas effects for retro arcade hits, combos, and confetti
 */

class ParticleSystem {
  constructor() {
    this.particles = [];
    this.floatingTexts = [];
  }

  /**
   * Spawn a burst of neon sparks at coordinates
   */
  spawnBurst(x, y, count = 25, colorType = 'neon') {
    const palette =
      colorType === 'gold'
        ? ['#ffd700', '#ffea00', '#ffaa00', '#ffffff']
        : colorType === 'cyan'
        ? ['#00f0ff', '#00bfff', '#7000ff', '#ffffff']
        : ['#ff007f', '#00f0ff', '#ffe600', '#00ff66', '#ffffff'];

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 7;
      const size = 3 + Math.random() * 5;
      const life = 0.5 + Math.random() * 0.5;

      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        size,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: 1,
        life,
        maxLife: life,
        shape: Math.random() > 0.5 ? 'circle' : 'star',
      });
    }
  }

  /**
   * Spawn floating arcade text e.g. "+150 PERFECT!", "COMBO x3!"
   */
  spawnFloatingText(text, x, y, color = '#00f0ff', fontSize = 28, subtitle = null) {
    this.floatingTexts.push({
      text,
      subtitle,
      x,
      y,
      vy: -2.2,
      alpha: 1.0,
      scale: 1.4,
      targetScale: 1.0,
      color,
      life: 1.2,
      maxLife: 1.2,
    });
  }

  /**
   * Confetti celebration blast
   */
  spawnConfetti(canvasWidth, canvasHeight, count = 100) {
    const colors = ['#00f0ff', '#ff007f', '#ffe600', '#00ff66', '#bf00ff', '#ffffff'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * canvasWidth,
        y: -10 - Math.random() * 50,
        vx: (Math.random() - 0.5) * 4,
        vy: 3 + Math.random() * 5,
        size: 5 + Math.random() * 7,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        life: 2.5 + Math.random() * 1.5,
        maxLife: 4,
        shape: 'rect',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2,
      });
    }
  }

  /**
   * Update particle physics
   */
  update(dt = 0.016) {
    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.12; // Gravity
      p.life -= dt;
      p.alpha = Math.max(0, p.life / p.maxLife);

      if (p.shape === 'rect' && p.rotation !== undefined) {
        p.rotation += p.vRot;
      }

      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // Update floating texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const t = this.floatingTexts[i];
      t.y += t.vy;
      t.vy *= 0.96;
      t.life -= dt;
      t.scale += (t.targetScale - t.scale) * 0.15;
      t.alpha = Math.max(0, t.life / t.maxLife);

      if (t.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  /**
   * Render all particles and texts onto target canvas context
   */
  render(ctx) {
    if (this.particles.length === 0 && this.floatingTexts.length === 0) return;

    ctx.save();

    // Render particles
    for (const p of this.particles) {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;

      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'rect') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation || 0);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      } else {
        // Spark diamond
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - p.size);
        ctx.lineTo(p.x + p.size * 0.6, p.y);
        ctx.lineTo(p.x, p.y + p.size);
        ctx.lineTo(p.x - p.size * 0.6, p.y);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Render floating texts with arcade stroke and glow
    for (const t of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = t.alpha;
      ctx.translate(t.x, t.y);
      ctx.scale(t.scale, t.scale);

      ctx.font = '900 28px "Segoe UI", "Orbitron", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Outer glow and stroke
      ctx.shadowColor = t.color;
      ctx.shadowBlur = 15;
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#0a0a14';
      ctx.strokeText(t.text, 0, 0);

      // Inner text
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, 0, 0);

      // Optional subtitle e.g. "PERFECT!"
      if (t.subtitle) {
        ctx.font = '700 16px "Segoe UI", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#ffffff';
        ctx.fillText(t.subtitle, 0, 22);
      }

      ctx.restore();
    }

    ctx.restore();
  }

  clear() {
    this.particles = [];
    this.floatingTexts = [];
  }
}

// Global instance
const particleEngine = new ParticleSystem();
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ParticleSystem, particleEngine };
}
