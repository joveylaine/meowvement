import { useCallback, useEffect, useRef, useState } from 'react';
import { getSavedCatAvatar } from './CatAvatar';

const CAT_PALETTES = {
  initials: { body: '#1E1C1A', accent: '#1E1C1A', belly: '#2E2A27', eye: '#F0B65A', earInner: '#E5989B' },
  void: { body: '#1E1C1A', accent: '#1E1C1A', belly: '#2E2A27', eye: '#F0B65A', earInner: '#E5989B' },
  tuxedo: { body: '#1E1C1A', accent: '#1E1C1A', belly: '#FFFFFF', eye: '#F0B65A', earInner: '#F4A29E' },
  ginger: { body: '#D97724', accent: '#9A4A0E', belly: '#FFF3E0', eye: '#1E1C1A', earInner: '#F4A29E' },
  calico: { body: '#FFFDF9', accent: '#D97724', belly: '#1E1C1A', eye: '#15803D', earInner: '#F4A29E' },
  siamese: { body: '#E8D8C3', accent: '#4A3525', belly: '#F5ECE0', eye: '#2563EB', earInner: '#D8A499' },
  russian: { body: '#6B7280', accent: '#4B5563', belly: '#9CA3AF', eye: '#10B981', earInner: '#E5989B' },
  cream: { body: '#F3D5A5', accent: '#D4A359', belly: '#FFFDF9', eye: '#78350F', earInner: '#F4A29E' },
};

const CARE_TIPS = [
  'Tip: Indoor cats live longer, safer lives away from street hazards.',
  'Tip: Spaying & neutering helps reduce stray overpopulation.',
  'Tip: Always provide fresh water and a quiet resting spot for new rescues.',
  'Tip: Microchipping & collars help lost cats reunite with their families.',
  'Tip: Slow blinks are a cat’s way of saying they trust you!',
];

const HIGH_SCORE_KEY = 'meowvement_stray_dash_best';

export default function DashboardBannerGame({ userId }) {
  const canvasRef = useRef(null);
  const [mode, setMode] = useState('idle'); // 'idle' | 'playing' | 'gameover'
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(() => {
    const saved = Number(localStorage.getItem(HIGH_SCORE_KEY));
    return Number.isFinite(saved) ? saved : 0;
  });
  const [activeTip, setActiveTip] = useState('');

  const avatarId = getSavedCatAvatar(userId);
  const palette = CAT_PALETTES[avatarId] || CAT_PALETTES.void;

  const simRef = useRef({
    catY: 0,
    catVy: 0,
    isGrounded: true,
    runFrame: 0,
    groundOffset: 0,
    sceneryOffset: 0,
    hillOffset: 0,
    clouds: null,
    speed: 250,
    score: 0,
    nextObstacleIn: 1.1,
    nextTreatIn: 1.7,
    obstacles: [],
    treats: [],
    popups: [],
    lastTipMilestone: 0,
  });

  const startGame = useCallback(() => {
    const s = simRef.current;
    s.catY = 0;
    s.catVy = 0;
    s.isGrounded = true;
    s.runFrame = 0;
    s.sceneryOffset = 380;
    s.speed = 250;
    s.score = 0;
    s.nextObstacleIn = 0.9;
    s.nextTreatIn = 1.4;
    s.obstacles = [];
    s.treats = [];
    s.popups = [];
    s.lastTipMilestone = 0;
    setScore(0);
    setActiveTip('');
    setMode('playing');
  }, []);

  const triggerJump = useCallback(() => {
    const s = simRef.current;
    if (s.isGrounded) {
      s.catVy = 465;
      s.isGrounded = false;
    }
  }, []);

  const cutJumpShort = useCallback(() => {
    const s = simRef.current;
    if (!s.isGrounded && s.catVy > 180) {
      s.catVy = 180;
    }
  }, []);

  // Full-screen touch/click jump while actively playing (for phones & iPads)
  useEffect(() => {
    if (mode !== 'playing') return undefined;

    const prevUserSelect = document.body.style.userSelect;
    const prevWebkitUserSelect = document.body.style.webkitUserSelect;
    const prevTouchAction = document.body.style.touchAction;

    document.body.style.userSelect = 'none';
    document.body.style.webkitUserSelect = 'none';
    document.body.style.touchAction = 'manipulation';

    const onGlobalPointerDown = (e) => {
      if (e.target instanceof Element && e.target.closest('button, a, input, select, textarea, [role="button"]')) {
        return;
      }
      triggerJump();
    };

    const onGlobalPointerUp = () => {
      cutJumpShort();
    };

    window.addEventListener('pointerdown', onGlobalPointerDown);
    window.addEventListener('pointerup', onGlobalPointerUp);
    window.addEventListener('pointercancel', onGlobalPointerUp);

    return () => {
      document.body.style.userSelect = prevUserSelect;
      document.body.style.webkitUserSelect = prevWebkitUserSelect;
      document.body.style.touchAction = prevTouchAction;
      window.removeEventListener('pointerdown', onGlobalPointerDown);
      window.removeEventListener('pointerup', onGlobalPointerUp);
      window.removeEventListener('pointercancel', onGlobalPointerUp);
    };
  }, [mode, triggerJump, cutJumpShort]);

  // Keyboard support (active only during gameplay / gameover)
  useEffect(() => {
    if (mode === 'idle') return undefined;

    const onKeyDown = (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (e.repeat) return;
        if (mode === 'playing') triggerJump();
        else if (mode === 'gameover') startGame();
      } else if (e.code === 'Escape') {
        setMode('idle');
      }
    };

    const onKeyUp = (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (mode === 'playing') cutJumpShort();
      }
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [mode, triggerJump, cutJumpShort, startGame]);

  // Main Canvas Render & Physics Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');

    let animId;
    let lastTime = performance.now();

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(canvas);

    const drawSun = (w) => {
      const sunX = Math.max(64, w * 0.12);
      const sunY = 30;
      const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 34);
      glow.addColorStop(0, 'rgba(246, 196, 83, 0.52)');
      glow.addColorStop(1, 'rgba(246, 196, 83, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#F7C968';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 12, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawCloud = (x, y, scale = 1) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      ctx.fillStyle = '#E8DEC8';
      ctx.beginPath();
      ctx.arc(-12, 4, 11, 0, Math.PI * 2);
      ctx.arc(2, 3, 14, 0, Math.PI * 2);
      ctx.arc(17, 4, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.arc(-13, 1, 11, 0, Math.PI * 2);
      ctx.arc(0, -4, 15, 0, Math.PI * 2);
      ctx.arc(15, 0, 12, 0, Math.PI * 2);
      ctx.arc(25, 4, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const drawHills = (w, groundY, offset) => {
      ctx.fillStyle = '#E6DCC6';
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      const span = 260;
      const startX = -((offset % span) + span);
      for (let x = startX; x <= w + span; x += span) {
        ctx.quadraticCurveTo(x + span * 0.25, groundY - 24, x + span * 0.5, groundY - 11);
        ctx.quadraticCurveTo(x + span * 0.75, groundY + 2, x + span, groundY - 13);
      }
      ctx.lineTo(w, groundY);
      ctx.closePath();
      ctx.fill();
    };

    const drawBush = (x, groundY, scale = 1) => {
      ctx.fillStyle = '#A9BC8E';
      ctx.beginPath();
      ctx.arc(x - 8 * scale, groundY - 5 * scale, 7.5 * scale, 0, Math.PI * 2);
      ctx.arc(x, groundY - 9 * scale, 9.5 * scale, 0, Math.PI * 2);
      ctx.arc(x + 9 * scale, groundY - 5 * scale, 7 * scale, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawFence = (x, groundY) => {
      ctx.strokeStyle = '#9C8767';
      ctx.fillStyle = '#DFC9A4';
      ctx.lineWidth = 1.1;
      ctx.fillRect(x, groundY - 12, 46, 2.5);
      ctx.fillRect(x, groundY - 6, 46, 2.5);
      for (let i = 0; i <= 4; i++) {
        const px = x + i * 10.5;
        ctx.fillRect(px, groundY - 16, 4, 16);
        ctx.strokeRect(px, groundY - 16, 4, 16);
      }
    };

    const drawTree = (x, groundY) => {
      ctx.fillStyle = '#A3B68A';
      ctx.strokeStyle = '#3B322C';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(x, groundY - 31, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, groundY);
      ctx.lineTo(x, groundY - 26);
      ctx.moveTo(x, groundY - 21);
      ctx.lineTo(x + 4, groundY - 24);
      ctx.stroke();
    };

    const drawHouse = (x, groundY) => {
      const w = 56;
      const h = 35;
      const topY = groundY - h;

      // Sandstone walls
      ctx.fillStyle = '#E4D0AE';
      ctx.strokeStyle = '#3B322C';
      ctx.lineWidth = 1.4;
      ctx.lineJoin = 'round';
      ctx.fillRect(x, topY, w, h);
      ctx.strokeRect(x, topY, w, h);

      // Overhanging pitched roof in muted cedar-taupe
      ctx.fillStyle = '#B39268';
      ctx.beginPath();
      ctx.moveTo(x - 6, topY);
      ctx.lineTo(x + w / 2, topY - 19);
      ctx.lineTo(x + w + 6, topY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Left & Right 4-pane windows
      const drawPaneWindow = (wx, wy) => {
        const size = 11;
        ctx.fillStyle = '#FAF4E8';
        ctx.lineWidth = 1.1;
        ctx.fillRect(wx, wy, size, size);
        ctx.strokeRect(wx, wy, size, size);

        ctx.beginPath();
        ctx.moveTo(wx + size / 2, wy);
        ctx.lineTo(wx + size / 2, wy + size);
        ctx.moveTo(wx, wy + size / 2);
        ctx.lineTo(wx + size, wy + size / 2);
        ctx.stroke();
      };

      drawPaneWindow(x + 7, topY + 10);
      drawPaneWindow(x + 38, topY + 10);

      // Centered wooden door
      const dw = 12;
      const dh = 21;
      const dx = x + (w - dw) / 2;
      const dy = groundY - dh;
      ctx.fillStyle = '#C98A42';
      ctx.lineWidth = 1.2;
      ctx.fillRect(dx, dy, dw, dh);
      ctx.strokeRect(dx, dy, dw, dh);

      // Tiny doorknob
      ctx.fillStyle = '#3B322C';
      ctx.beginPath();
      ctx.arc(dx + 9.2, dy + 11, 1, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawFlower = (x, groundY, color) => {
      ctx.strokeStyle = '#6E8B57';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x, groundY);
      ctx.lineTo(x, groundY - 9);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, groundY - 10, 3.2, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawCat = (x, groundY, jumpHeight, legPhase, isJumping) => {
      const shadowRadius = Math.max(6, 15 - jumpHeight * 0.11);
      ctx.fillStyle = 'rgba(59, 50, 44, 0.16)';
      ctx.beginPath();
      ctx.ellipse(x + 2, groundY + 1, shadowRadius, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      const y = groundY - jumpHeight;
      ctx.save();
      ctx.translate(x, y);

      // Tail
      ctx.strokeStyle = palette.body;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, -14);
      const tailWag = isJumping ? -10 : Math.sin(legPhase * 1.4) * 5;
      ctx.quadraticCurveTo(-24, -23 + tailWag, -20, -31 + tailWag);
      ctx.stroke();

      // Legs
      ctx.strokeStyle = palette.body;
      ctx.lineWidth = 3.5;
      const swing = isJumping ? 5 : Math.sin(legPhase) * 6;
      ctx.beginPath();
      ctx.moveTo(-8, -6);
      ctx.lineTo(-10 - swing, 0);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(8, -6);
      ctx.lineTo(10 + swing, 0);
      ctx.stroke();

      // Body
      ctx.fillStyle = palette.body;
      ctx.beginPath();
      ctx.ellipse(0, -13, 15, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Belly / Patch
      ctx.fillStyle = palette.belly;
      ctx.beginPath();
      ctx.ellipse(6, -11, 6, 5.5, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Collar + Tiny Golden Bell
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(6, -18);
      ctx.lineTo(12, -13);
      ctx.stroke();

      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(13, -13, 2.3, 0, Math.PI * 2);
      ctx.fill();

      // Head
      ctx.fillStyle = palette.body;
      ctx.beginPath();
      ctx.arc(13, -22, 9.2, 0, Math.PI * 2);
      ctx.fill();

      // Outer Ears
      ctx.fillStyle = palette.accent;
      ctx.beginPath();
      ctx.moveTo(7, -28);
      ctx.lineTo(9, -36);
      ctx.lineTo(14, -29);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(14, -29);
      ctx.lineTo(19, -36);
      ctx.lineTo(20, -27);
      ctx.closePath();
      ctx.fill();

      // Inner Ears
      ctx.fillStyle = palette.earInner;
      ctx.beginPath();
      ctx.moveTo(8.5, -28.5);
      ctx.lineTo(9.7, -33.5);
      ctx.lineTo(12.5, -29);
      ctx.closePath();
      ctx.fill();

      // Eye + Catchlight
      ctx.fillStyle = palette.eye;
      ctx.beginPath();
      ctx.arc(16.5, -22.5, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.arc(17, -23.1, 0.65, 0, Math.PI * 2);
      ctx.fill();

      // Outline for light coats
      if (avatarId === 'calico' || avatarId === 'cream' || avatarId === 'siamese') {
        ctx.strokeStyle = 'rgba(35, 30, 27, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, -13, 15, 9.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawObstacle = (obs, groundY) => {
      if (obs.type === 'box') {
        ctx.fillStyle = '#D49A5A';
        ctx.strokeStyle = '#4A3118';
        ctx.lineWidth = 1.5;
        ctx.fillRect(obs.x, groundY - obs.h, obs.w, obs.h);
        ctx.strokeRect(obs.x, groundY - obs.h, obs.w, obs.h);
        ctx.fillStyle = '#B87D3E';
        ctx.fillRect(obs.x + 1, groundY - obs.h + 1, obs.w - 2, 4);
        ctx.fillStyle = '#F3D5A5';
        ctx.fillRect(obs.x + obs.w * 0.36, groundY - obs.h, obs.w * 0.28, 8);
      } else if (obs.type === 'cone') {
        ctx.fillStyle = '#9A3412';
        ctx.fillRect(obs.x - 1, groundY - 3, obs.w + 2, 3);
        ctx.fillStyle = '#F97316';
        ctx.strokeStyle = '#7C2D12';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(obs.x + 2, groundY - 2);
        ctx.lineTo(obs.x + obs.w / 2, groundY - obs.h);
        ctx.lineTo(obs.x + obs.w - 2, groundY - 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFDF9';
        ctx.fillRect(obs.x + obs.w * 0.27, groundY - obs.h * 0.56, obs.w * 0.46, 5);
      } else {
        ctx.fillStyle = '#60A5FA';
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(obs.x + obs.w / 2, groundY - 2, obs.w / 2, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#DBEAFE';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(obs.x + obs.w * 0.28, groundY - 2.5);
        ctx.lineTo(obs.x + obs.w * 0.62, groundY - 2.5);
        ctx.stroke();
      }
    };

    const drawTreat = (t, timeSec) => {
      const bob = Math.sin(timeSec * 5 + t.x * 0.05) * 3;
      ctx.save();
      ctx.translate(t.x, t.y + bob);

      ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(-14, -4.5);
      ctx.lineTo(-14, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.arc(4.5, -1, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const step = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      const timeSec = now / 1000;
      lastTime = now;

      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const groundY = h - 22;
      const s = simRef.current;

      if (!s.clouds && w > 0) {
        s.clouds = [
          { x: w * 0.14, y: 24, scale: 0.92, speed: 15 },
          { x: w * 0.41, y: 17, scale: 0.72, speed: 10 },
          { x: w * 0.68, y: 27, scale: 1.05, speed: 18 },
          { x: w * 0.91, y: 20, scale: 0.82, speed: 12 },
        ];
      }

      const grad = ctx.createLinearGradient(0, 0, 0, groundY);
      grad.addColorStop(0, '#F9F2E2');
      grad.addColorStop(1, '#F1E4CA');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, groundY);

      // Soften sky & background scenery during gameplay so the cat & obstacles stand out
      ctx.save();
      ctx.globalAlpha = mode === 'idle' ? 1 : 0.6;
      drawSun(w);

      if (s.clouds) {
        const speedMult = mode === 'playing' ? 1.65 : 1;
        s.clouds.forEach((c) => {
          c.x -= c.speed * speedMult * dt;
          if (c.x < -60) c.x = w + 60;
          drawCloud(c.x, c.y, c.scale);
        });
      }

      drawHills(w, groundY, s.hillOffset);
      ctx.restore();

      ctx.fillStyle = '#A9BE8C';
      ctx.fillRect(0, groundY, w, 4);

      ctx.fillStyle = '#E2D4B7';
      ctx.fillRect(0, groundY + 4, w, h - groundY - 4);

      ctx.strokeStyle = '#6B5D4D';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();

      if (mode === 'idle') {
        drawBush(w * 0.27, groundY, 0.85);
        drawTree(w * 0.34, groundY);
        drawHouse(w * 0.51, groundY);
        drawBush(w * 0.63, groundY, 0.9);
        drawTree(w * 0.70, groundY);
        drawFlower(w * 0.22, groundY, '#E6A83A');
        drawFlower(w * 0.44, groundY, '#E07A5F');
        drawFlower(w * 0.78, groundY, '#E6A83A');

        ctx.fillStyle = '#C7B695';
        for (let gx = 16; gx < w; gx += 46) {
          ctx.fillRect(gx, groundY + 10, 8, 2);
          ctx.fillRect(gx + 20, groundY + 15, 5, 2);
        }

        s.runFrame += dt * 6;
        drawCat(Math.min(w * 0.39, 270), groundY, 0, s.runFrame, false);
      } else {
        if (mode === 'playing') {
          s.speed = Math.min(460, s.speed + dt * 7);
          s.score += dt * 14;
          const displayScore = Math.floor(s.score);
          setScore(displayScore);

          s.hillOffset += s.speed * 0.14 * dt;
          s.sceneryOffset += s.speed * 0.34 * dt;
          s.groundOffset = (s.groundOffset + s.speed * dt) % 44;

          const milestone = Math.floor(displayScore / 100);
          if (milestone > s.lastTipMilestone && milestone > 0) {
            s.lastTipMilestone = milestone;
            setActiveTip(CARE_TIPS[(milestone - 1) % CARE_TIPS.length]);
          }

          if (!s.isGrounded) {
            s.catVy -= 1280 * dt;
            s.catY += s.catVy * dt;
            if (s.catY <= 0) {
              s.catY = 0;
              s.catVy = 0;
              s.isGrounded = true;
            }
          } else {
            s.runFrame += dt * (s.speed / 22);
          }

          s.nextObstacleIn -= dt;
          if (s.nextObstacleIn <= 0) {
            const roll = Math.random();
            if (roll < 0.42) {
              s.obstacles.push({ type: 'box', x: w + 20, w: 26, h: 24 });
            } else if (roll < 0.76) {
              s.obstacles.push({ type: 'cone', x: w + 20, w: 22, h: 28 });
            } else {
              s.obstacles.push({ type: 'puddle', x: w + 20, w: 34, h: 8 });
            }
            const minGap = Math.max(0.72, 1.35 - (s.speed - 250) / 380);
            s.nextObstacleIn = minGap + Math.random() * 0.55;
          }

          s.nextTreatIn -= dt;
          if (s.nextTreatIn <= 0) {
            s.treats.push({
              x: w + 30,
              y: groundY - (35 + Math.random() * 25),
            });
            s.nextTreatIn = 1.8 + Math.random() * 1.4;
          }

          const catX = 68;
          const catBottom = groundY - s.catY;
          const catBox = {
            left: catX - 10,
            right: catX + 12,
            top: catBottom - 26,
            bottom: catBottom - 2,
          };

          s.obstacles.forEach((obs) => {
            obs.x -= s.speed * dt;
          });
          s.obstacles = s.obstacles.filter((obs) => obs.x + obs.w > -20);

          for (const obs of s.obstacles) {
            const obsBox = {
              left: obs.x + 3,
              right: obs.x + obs.w - 3,
              top: groundY - obs.h + 3,
              bottom: groundY,
            };
            const hit =
              catBox.right > obsBox.left &&
              catBox.left < obsBox.right &&
              catBox.bottom > obsBox.top &&
              catBox.top < obsBox.bottom;

            if (hit) {
              const finalScore = Math.floor(s.score);
              setScore(finalScore);
              setBestScore((prev) => {
                const updated = Math.max(prev, finalScore);
                localStorage.setItem(HIGH_SCORE_KEY, String(updated));
                return updated;
              });
              setMode('gameover');
              break;
            }
          }

          s.treats.forEach((t) => {
            t.x -= s.speed * dt;
          });
          s.treats = s.treats.filter((t) => {
            const picked =
              Math.abs(t.x - catX) < 22 && Math.abs(t.y - (catBottom - 16)) < 22;
            if (picked) {
              s.score += 15;
              s.popups.push({ x: t.x, y: t.y - 6, alpha: 1 });
              return false;
            }
            return t.x > -20;
          });

          s.popups.forEach((p) => {
            p.y -= 28 * dt;
            p.alpha -= 1.5 * dt;
          });
          s.popups = s.popups.filter((p) => p.alpha > 0);
        }

        // Reduced-opacity background props so foreground cat & obstacles stay crisp
        ctx.save();
        ctx.globalAlpha = 0.38;
        const propSpan = 920;
        const propStart = -((s.sceneryOffset % propSpan) + propSpan);
        for (let px = propStart; px <= w + propSpan; px += propSpan) {
          drawTree(px + 90, groundY);
          drawBush(px + 150, groundY, 0.85);
          drawHouse(px + 210, groundY);
          drawFence(px + 280, groundY);
          drawTree(px + 470, groundY);
          drawBush(px + 650, groundY, 0.9);
          drawTree(px + 720, groundY);
        }
        ctx.restore();

        ctx.fillStyle = '#BBA987';
        for (let gx = -s.groundOffset; gx < w; gx += 44) {
          ctx.fillRect(gx + 10, groundY + 9, 7, 2);
          ctx.fillRect(gx + 28, groundY + 15, 5, 2);
        }

        // Full-opacity foreground gameplay elements
        s.treats.forEach((t) => drawTreat(t, timeSec));
        s.obstacles.forEach((obs) => drawObstacle(obs, groundY));
        drawCat(68, groundY, s.catY, s.runFrame, !s.isGrounded);

        s.popups.forEach((p) => {
          ctx.fillStyle = `rgba(180, 83, 9, ${p.alpha})`;
          ctx.font = 'bold 12px sans-serif';
          ctx.fillText('+15', p.x, p.y);
        });
      }

      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(animId);
      observer.disconnect();
    };
  }, [mode, palette, avatarId]);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: 142,
        borderRadius: 16,
        overflow: 'hidden',
        border: '1px solid var(--border)',
        marginBottom: 18,
        userSelect: 'none',
        WebkitUserSelect: 'none',
        touchAction: 'manipulation',
        cursor: mode === 'playing' ? 'pointer' : 'default',
      }}
    >
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: '100%', display: 'block' }}
        aria-label="Meowvement Stray Dash mini-game banner"
      />

      {/* Idle State Overlay */}
      {mode === 'idle' && (
        <div
          style={{
            position: 'absolute',
            right: 12,
            bottom: 10,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          {bestScore > 0 && (
            <span
              style={{
                background: 'rgba(255, 253, 249, 0.92)',
                border: '1px solid var(--border)',
                borderRadius: 999,
                padding: '4px 10px',
                fontSize: 11.5,
                fontWeight: 700,
                color: '#5C4D3C',
              }}
            >
              Best: {bestScore}
            </span>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              startGame();
            }}
            style={{
              background: '#231E1B',
              color: '#FFFDF9',
              border: '1.5px solid #E6A83A',
              borderRadius: 999,
              padding: '5px 13px',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 3px 10px rgba(35, 30, 27, 0.18)',
            }}
          >
            Play Stray Dash
          </button>
        </div>
      )}

      {/* Active Gameplay HUD */}
      {mode === 'playing' && (
        <div
          style={{
            position: 'absolute',
            top: 8,
            left: 12,
            right: 12,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            pointerEvents: 'none',
          }}
        >
          <span
            style={{
              background: 'rgba(255, 253, 249, 0.9)',
              border: '1px solid var(--border)',
              borderRadius: 999,
              padding: '3px 10px',
              fontSize: 11,
              fontWeight: 600,
              color: '#4A3F35',
              maxWidth: '62%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {activeTip || 'Tap anywhere or press Space to jump'}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, pointerEvents: 'auto' }}>
            <span
              style={{
                background: '#231E1B',
                color: '#F6D388',
                borderRadius: 999,
                padding: '3px 10px',
                fontSize: 11.5,
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {String(score).padStart(4, '0')}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMode('idle');
              }}
              aria-label="Exit mini-game"
              style={{
                background: 'rgba(255, 253, 249, 0.92)',
                border: '1px solid var(--border)',
                borderRadius: 999,
                width: 24,
                height: 24,
                lineHeight: 1,
                fontWeight: 700,
                cursor: 'pointer',
                color: '#231E1B',
              }}
            >
              &times;
            </button>
          </div>
        </div>
      )}

      {/* Game Over Overlay */}
      {mode === 'gameover' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(35, 30, 27, 0.28)',
            backdropFilter: 'blur(2px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 12,
          }}
        >
          <div
            style={{
              background: '#FFFDF9',
              border: '1.5px solid #E6A83A',
              borderRadius: 14,
              padding: '10px 18px',
              textAlign: 'center',
              boxShadow: '0 8px 24px rgba(35, 30, 27, 0.18)',
            }}
          >
            <div style={{ fontWeight: 800, fontSize: 14, color: '#231E1B' }}>
              Bumped an obstacle!
            </div>
            <div style={{ fontSize: 12, color: '#6E645C', margin: '2px 0 8px' }}>
              Score: <strong>{score}</strong> &bull; Best: <strong>{bestScore}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
              <button type="button" className="btn small" onClick={startGame}>
                Play Again
              </button>
              <button
                type="button"
                className="btn small secondary"
                onClick={() => setMode('idle')}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}