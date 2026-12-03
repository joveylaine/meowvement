import { useCallback, useEffect, useRef, useState } from 'react';
import { getSavedCatAvatar } from './CatAvatar';

const CAT_PALETTES = {
  initials: { body: '#1E1C1A', accent: '#1E1C1A', belly: '#2E2A27', eye: '#F0B65A' },
  void: { body: '#1E1C1A', accent: '#1E1C1A', belly: '#2E2A27', eye: '#F0B65A' },
  tuxedo: { body: '#1E1C1A', accent: '#1E1C1A', belly: '#FFFFFF', eye: '#F0B65A' },
  ginger: { body: '#D97724', accent: '#9A4A0E', belly: '#FFF3E0', eye: '#1E1C1A' },
  calico: { body: '#FFFDF9', accent: '#D97724', belly: '#1E1C1A', eye: '#15803D' },
  siamese: { body: '#E8D8C3', accent: '#4A3525', belly: '#F5ECE0', eye: '#2563EB' },
  russian: { body: '#6B7280', accent: '#4B5563', belly: '#9CA3AF', eye: '#10B981' },
  cream: { body: '#F3D5A5', accent: '#D4A359', belly: '#FFFDF9', eye: '#78350F' },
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

  // Mutable simulation state inside ref for smooth 60fps animation
  const simRef = useRef({
    catY: 0,
    catVy: 0,
    isGrounded: true,
    runFrame: 0,
    groundOffset: 0,
    cloudOffset: 0,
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
      s.catVy = 460;
      s.isGrounded = false;
    }
  }, []);

  const cutJumpShort = useCallback(() => {
    const s = simRef.current;
    if (!s.isGrounded && s.catVy > 180) {
      s.catVy = 180;
    }
  }, []);

  // Keyboard support (only active while playing or on game over so normal browsing is unaffected)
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

    const drawCloud = (x, y, scale = 1) => {
      ctx.fillStyle = 'rgba(255, 253, 249, 0.85)';
      ctx.beginPath();
      ctx.arc(x, y, 12 * scale, 0, Math.PI * 2);
      ctx.arc(x + 12 * scale, y - 4 * scale, 15 * scale, 0, Math.PI * 2);
      ctx.arc(x + 26 * scale, y, 11 * scale, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawTree = (x, groundY) => {
      // Trunk
      ctx.fillStyle = '#7C5A3C';
      ctx.fillRect(x - 3, groundY - 22, 6, 22);
      // Foliage
      ctx.fillStyle = '#8FA876';
      ctx.beginPath();
      ctx.arc(x, groundY - 28, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3B322C';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    };

    const drawHouse = (x, groundY) => {
      // House body
      ctx.fillStyle = '#FFFDF9';
      ctx.strokeStyle = '#3B322C';
      ctx.lineWidth = 1.5;
      ctx.fillRect(x, groundY - 38, 44, 38);
      ctx.strokeRect(x, groundY - 38, 44, 38);

      // Roof
      ctx.fillStyle = '#3B322C';
      ctx.beginPath();
      ctx.moveTo(x - 5, groundY - 38);
      ctx.lineTo(x + 22, groundY - 58);
      ctx.lineTo(x + 49, groundY - 38);
      ctx.closePath();
      ctx.fill();

      // Door
      ctx.fillStyle = '#E6A83A';
      ctx.fillRect(x + 16, groundY - 20, 12, 20);
      ctx.strokeRect(x + 16, groundY - 20, 12, 20);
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

    const drawCat = (x, y, legPhase, isJumping) => {
      ctx.save();
      ctx.translate(x, y);

      // Tail
      ctx.strokeStyle = palette.body;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, -14);
      const tailWag = isJumping ? -10 : Math.sin(legPhase * 1.4) * 5;
      ctx.quadraticCurveTo(-24, -22 + tailWag, -20, -30 + tailWag);
      ctx.stroke();

      // Legs
      ctx.strokeStyle = palette.body;
      ctx.lineWidth = 3.5;
      const swing = isJumping ? 5 : Math.sin(legPhase) * 6;
      // Back legs
      ctx.beginPath();
      ctx.moveTo(-8, -6);
      ctx.lineTo(-10 - swing, 0);
      ctx.stroke();
      // Front legs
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

      // Head
      ctx.fillStyle = palette.body;
      ctx.beginPath();
      ctx.arc(13, -22, 9, 0, Math.PI * 2);
      ctx.fill();

      // Ears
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

      // Eye
      ctx.fillStyle = palette.eye;
      ctx.beginPath();
      ctx.arc(16.5, -22.5, 1.7, 0, Math.PI * 2);
      ctx.fill();

      // Outline for light coats (Calico / Cream)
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
        ctx.fillStyle = '#C89255';
        ctx.strokeStyle = '#5C3D1E';
        ctx.lineWidth = 1.5;
        ctx.fillRect(obs.x, groundY - obs.h, obs.w, obs.h);
        ctx.strokeRect(obs.x, groundY - obs.h, obs.w, obs.h);
        // Box tape line
        ctx.fillStyle = '#E8C391';
        ctx.fillRect(obs.x + obs.w * 0.35, groundY - obs.h, obs.w * 0.3, 6);
      } else if (obs.type === 'cone') {
        ctx.fillStyle = '#EA580C';
        ctx.strokeStyle = '#7C2D12';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(obs.x + 2, groundY);
        ctx.lineTo(obs.x + obs.w / 2, groundY - obs.h);
        ctx.lineTo(obs.x + obs.w - 2, groundY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // White reflective stripe
        ctx.fillStyle = '#FFFDF9';
        ctx.fillRect(obs.x + obs.w * 0.26, groundY - obs.h * 0.55, obs.w * 0.48, 5);
      } else {
        // Puddle
        ctx.fillStyle = '#60A5FA';
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(obs.x + obs.w / 2, groundY - 2, obs.w / 2, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    };

    const drawTreat = (t) => {
      ctx.save();
      ctx.translate(t.x, t.y);
      // Golden fish treat
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tail fin
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(-14, -4);
      ctx.lineTo(-14, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const step = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const groundY = h - 22;
      const s = simRef.current;

      // Sky gradient matching Meowvement banner
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#F6EFE0');
      grad.addColorStop(1, '#EFE4CE');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Update & draw clouds
      s.cloudOffset = (s.cloudOffset + (mode === 'playing' ? 24 : 10) * dt) % (w + 140);
      drawCloud(w * 0.18 - s.cloudOffset * 0.4 + 60, 26, 0.9);
      drawCloud(w * 0.62 - s.cloudOffset * 0.3 + 90, 22, 1.05);

      // Ground strip
      ctx.fillStyle = '#DFD1B5';
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.strokeStyle = '#C7B695';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();

      if (mode === 'idle') {
        // Serene Meowvement banner illustration
        drawTree(w * 0.34, groundY);
        drawHouse(w * 0.52, groundY);
        drawTree(w * 0.68, groundY);
        drawFlower(w * 0.24, groundY, '#E6A83A');
        drawFlower(w * 0.44, groundY, '#E07A5F');
        drawFlower(w * 0.77, groundY, '#E6A83A');

        s.runFrame += dt * 6;
        drawCat(Math.min(w * 0.38, 260), groundY, s.runFrame, false);
      } else {
        if (mode === 'playing') {
          // Physics & speed ramp
          s.speed = Math.min(460, s.speed + dt * 7);
          s.score += dt * 14;
          const displayScore = Math.floor(s.score);
          setScore(displayScore);

          // Check 100-point tip milestone
          const milestone = Math.floor(displayScore / 100);
          if (milestone > s.lastTipMilestone && milestone > 0) {
            s.lastTipMilestone = milestone;
            setActiveTip(CARE_TIPS[(milestone - 1) % CARE_TIPS.length]);
          }

          // Cat vertical physics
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

          // Scroll ground ticks
          s.groundOffset = (s.groundOffset + s.speed * dt) % 40;

          // Spawn obstacles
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

          // Spawn floating fish treats
          s.nextTreatIn -= dt;
          if (s.nextTreatIn <= 0) {
            s.treats.push({
              x: w + 30,
              y: groundY - (34 + Math.random() * 26),
            });
            s.nextTreatIn = 1.8 + Math.random() * 1.4;
          }

          // Move obstacles & check collisions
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

          // Move treats & check pickup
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

          // Floating +15 popups
          s.popups.forEach((p) => {
            p.y -= 28 * dt;
            p.alpha -= 1.5 * dt;
          });
          s.popups = s.popups.filter((p) => p.alpha > 0);
        }

        // Draw scrolling ground pebbles
        ctx.fillStyle = '#B8A684';
        for (let gx = -s.groundOffset; gx < w; gx += 40) {
          ctx.fillRect(gx + 10, groundY + 7, 6, 2);
          ctx.fillRect(gx + 26, groundY + 13, 4, 2);
        }

        // Draw treats, obstacles, popups, and cat
        s.treats.forEach(drawTreat);
        s.obstacles.forEach((obs) => drawObstacle(obs, groundY));
        drawCat(68, groundY - s.catY, s.runFrame, !s.isGrounded);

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

  const handlePointerDown = () => {
    if (mode === 'playing') triggerJump();
  };

  const handlePointerUp = () => {
    if (mode === 'playing') cutJumpShort();
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      style={{
        position: 'relative',
        width: '100%',
        height: 138,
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

      {/* Idle State Overlay: Clean Play Trigger */}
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
                background: 'rgba(255, 253, 249, 0.9)',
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
        <>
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
                background: 'rgba(255, 253, 249, 0.88)',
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
              {activeTip || 'Tap screen or press Space to jump'}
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
                onPointerDown={(e) => e.stopPropagation()}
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
        </>
      )}

      {/* Game Over Overlay */}
      {mode === 'gameover' && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(35, 30, 27, 0.52)',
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
              borderRadius: 12,
              padding: '10px 16px',
              textAlign: 'center',
              boxShadow: '0 8px 24px rgba(0,0,0,0.22)',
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