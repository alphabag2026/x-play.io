import { useEffect, useRef, useCallback } from "react";

// ─── Canvas Particle System ────────────────────────────────────────────────────
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  life: number;
  maxLife: number;
}

interface GlowOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  phase: number;
}

const COLORS = ["#7c5cbf", "#4f8ef7", "#a78bfa", "#7dd3fc", "#c084fc"];

export function DynamicHeroBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);
  const orbsRef = useRef<GlowOrb[]>([]);
  const mouseRef = useRef({ x: -1, y: -1 });
  const timeRef = useRef(0);

  const initParticles = useCallback((w: number, h: number) => {
    const particles: Particle[] = [];
    for (let i = 0; i < 80; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.3 - 0.15,
        size: Math.random() * 2.5 + 0.5,
        alpha: Math.random() * 0.6 + 0.1,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        life: Math.random() * 200,
        maxLife: 200 + Math.random() * 200,
      });
    }
    particlesRef.current = particles;

    const orbs: GlowOrb[] = [];
    for (let i = 0; i < 4; i++) {
      orbs.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.2,
        radius: 120 + Math.random() * 180,
        color: COLORS[i % COLORS.length],
        alpha: 0.06 + Math.random() * 0.06,
        phase: Math.random() * Math.PI * 2,
      });
    }
    orbsRef.current = orbs;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
      if (particlesRef.current.length === 0) {
        initParticles(canvas.width, canvas.height);
      }
    };
    resize();
    window.addEventListener("resize", resize);

    const handleMouse = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    canvas.addEventListener("mousemove", handleMouse);

    const animate = () => {
      if (!canvas || !ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      timeRef.current += 0.016;
      const t = timeRef.current;

      ctx.clearRect(0, 0, w, h);

      // Draw animated glow orbs
      for (const orb of orbsRef.current) {
        orb.x += orb.vx + Math.sin(t * 0.5 + orb.phase) * 0.3;
        orb.y += orb.vy + Math.cos(t * 0.4 + orb.phase) * 0.2;
        if (orb.x < -orb.radius) orb.x = w + orb.radius;
        if (orb.x > w + orb.radius) orb.x = -orb.radius;
        if (orb.y < -orb.radius) orb.y = h + orb.radius;
        if (orb.y > h + orb.radius) orb.y = -orb.radius;

        const pulseAlpha = orb.alpha * (0.7 + 0.3 * Math.sin(t * 0.8 + orb.phase));
        const gradient = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.radius);
        gradient.addColorStop(0, hexToRgba(orb.color, pulseAlpha));
        gradient.addColorStop(0.5, hexToRgba(orb.color, pulseAlpha * 0.4));
        gradient.addColorStop(1, hexToRgba(orb.color, 0));
        ctx.fillStyle = gradient;
        ctx.fillRect(orb.x - orb.radius, orb.y - orb.radius, orb.radius * 2, orb.radius * 2);
      }

      // Draw and update particles
      for (const p of particlesRef.current) {
        p.life++;
        if (p.life > p.maxLife) {
          p.x = Math.random() * w;
          p.y = h + 10;
          p.life = 0;
          p.maxLife = 200 + Math.random() * 200;
          p.alpha = Math.random() * 0.6 + 0.1;
        }

        // Mouse interaction
        const mx = mouseRef.current.x;
        const my = mouseRef.current.y;
        if (mx > 0 && my > 0) {
          const dx = p.x - mx;
          const dy = p.y - my;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 150) {
            const force = (150 - dist) / 150 * 0.02;
            p.vx += dx / dist * force;
            p.vy += dy / dist * force;
          }
        }

        p.x += p.vx;
        p.y += p.vy;

        // Dampen velocity
        p.vx *= 0.999;
        p.vy *= 0.999;

        // Wrap around
        if (p.x < 0) p.x = w;
        if (p.x > w) p.x = 0;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;

        // Fade based on life
        const lifeRatio = p.life / p.maxLife;
        const fadeAlpha = lifeRatio < 0.1 ? lifeRatio * 10 : lifeRatio > 0.8 ? (1 - lifeRatio) * 5 : 1;
        const finalAlpha = p.alpha * fadeAlpha;

        // Draw particle with glow
        ctx.save();
        ctx.globalAlpha = finalAlpha;
        ctx.shadowBlur = p.size * 4;
        ctx.shadowColor = p.color;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw connection lines between nearby particles
      ctx.save();
      for (let i = 0; i < particlesRef.current.length; i++) {
        for (let j = i + 1; j < particlesRef.current.length; j++) {
          const a = particlesRef.current[i];
          const b = particlesRef.current[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            const lineAlpha = (1 - dist / 120) * 0.12;
            ctx.strokeStyle = hexToRgba("#7c5cbf", lineAlpha);
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      ctx.restore();

      // Animated grid lines
      ctx.save();
      ctx.globalAlpha = 0.03;
      ctx.strokeStyle = "#7c5cbf";
      ctx.lineWidth = 0.5;
      const gridSize = 60;
      const offsetX = (t * 8) % gridSize;
      const offsetY = (t * 5) % gridSize;
      for (let x = -gridSize + offsetX; x < w + gridSize; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = -gridSize + offsetY; y < h + gridSize; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.restore();

      // Scanning line effect
      if (h <= 0 || w <= 0) { animRef.current = requestAnimationFrame(animate); return; }
      const scanY = (t * 40) % h;
      ctx.save();
      const scanGrad = ctx.createLinearGradient(0, scanY - 20, 0, scanY + 20);
      scanGrad.addColorStop(0, "rgba(124, 92, 191, 0)");
      scanGrad.addColorStop(0.5, "rgba(124, 92, 191, 0.04)");
      scanGrad.addColorStop(1, "rgba(124, 92, 191, 0)");
      ctx.fillStyle = scanGrad;
      ctx.fillRect(0, scanY - 20, w, 40);
      ctx.restore();

      animRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("mousemove", handleMouse);
      cancelAnimationFrame(animRef.current);
    };
  }, [initParticles]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-auto"
      style={{ zIndex: 1 }}
    />
  );
}

// ─── Sheet Panel Dynamic Background ────────────────────────────────────────────
export function DynamicSheetBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // Floating dots
    const dots: { x: number; y: number; vy: number; size: number; alpha: number; color: string; phase: number }[] = [];
    for (let i = 0; i < 40; i++) {
      dots.push({
        x: Math.random() * 500,
        y: Math.random() * 2000,
        vy: -(Math.random() * 0.3 + 0.1),
        size: Math.random() * 2 + 0.5,
        alpha: Math.random() * 0.4 + 0.1,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        phase: Math.random() * Math.PI * 2,
      });
    }

    const animate = () => {
      if (!canvas || !ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      timeRef.current += 0.016;
      const t = timeRef.current;

      ctx.clearRect(0, 0, w, h);

      // Subtle moving gradient orbs
      for (let i = 0; i < 3; i++) {
        const ox = w * 0.5 + Math.sin(t * 0.3 + i * 2.1) * w * 0.3;
        const oy = h * (0.2 + i * 0.3) + Math.cos(t * 0.2 + i * 1.5) * 80;
        const r = 100 + Math.sin(t * 0.5 + i) * 30;
        const a = 0.04 + Math.sin(t * 0.6 + i * 0.8) * 0.02;
        const gradient = ctx.createRadialGradient(ox, oy, 0, ox, oy, r);
        gradient.addColorStop(0, hexToRgba(COLORS[i], a));
        gradient.addColorStop(1, hexToRgba(COLORS[i], 0));
        ctx.fillStyle = gradient;
        ctx.fillRect(ox - r, oy - r, r * 2, r * 2);
      }

      // Floating dots
      for (const d of dots) {
        d.y += d.vy;
        d.x += Math.sin(t * 0.5 + d.phase) * 0.2;
        if (d.y < -10) {
          d.y = h + 10;
          d.x = Math.random() * w;
        }

        const pulse = 0.6 + 0.4 * Math.sin(t * 2 + d.phase);
        ctx.save();
        ctx.globalAlpha = d.alpha * pulse;
        ctx.shadowBlur = d.size * 3;
        ctx.shadowColor = d.color;
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Horizontal scan line
      if (h <= 0 || w <= 0) { animRef.current = requestAnimationFrame(animate); return; }
      const scanY = (t * 25) % h;
      ctx.save();
      const scanGrad = ctx.createLinearGradient(0, scanY - 15, 0, scanY + 15);
      scanGrad.addColorStop(0, "rgba(79, 142, 247, 0)");
      scanGrad.addColorStop(0.5, "rgba(79, 142, 247, 0.03)");
      scanGrad.addColorStop(1, "rgba(79, 142, 247, 0)");
      ctx.fillStyle = scanGrad;
      ctx.fillRect(0, scanY - 15, w, 30);
      ctx.restore();

      animRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 0 }}
    />
  );
}

// ─── Utility ───────────────────────────────────────────────────────────────────
function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
