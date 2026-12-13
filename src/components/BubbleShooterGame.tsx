import React, { useEffect, useRef, useState, useCallback } from 'react';
import { soundManager } from '../audio';
import {
  ActiveBubble,
  FallingBubble,
  FloatingText,
  GameStats,
  GridPos,
  Particle,
  ShooterState,
  TrajectoryPoint,
} from '../types';

interface BubbleShooterGameProps {
  onScoreUpdate: (stats: GameStats) => void;
  isMuted: boolean;
  onGameOver: (finalScore: number, isWin: boolean) => void;
  onSwapRequestRef?: React.MutableRefObject<(() => void) | null>;
  onResetRequestRef?: React.MutableRefObject<(() => void) | null>;
}

// Game Constants
const CANVAS_WIDTH = 380;
const CANVAS_HEIGHT = 580;
const BUBBLE_RADIUS = 19;
const ROW_HEIGHT = Math.round(BUBBLE_RADIUS * Math.sqrt(3)); // ~33px
const COLS_EVEN = 10;
const COLS_ODD = 9;
const MAX_ROWS = 14;
const DEADLINE_Y = 460;
const SHOTS_PER_CEILING_DROP = 6;

const COLORS = [
  '#e74c3c', // Red
  '#3498db', // Blue
  '#2ecc71', // Green
  '#f1c40f', // Yellow
  '#9b59b6', // Purple
];

export const BubbleShooterGame: React.FC<BubbleShooterGameProps> = ({
  onScoreUpdate,
  isMuted,
  onGameOver,
  onSwapRequestRef,
  onResetRequestRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Core Game State Refs to avoid react closure lag in requestAnimationFrame
  const gridRef = useRef<(string | null)[][]>([]);
  const shooterRef = useRef<ShooterState>({
    x: CANVAS_WIDTH / 2,
    y: 530,
    angle: -Math.PI / 2,
  });
  const currentBubbleRef = useRef<ActiveBubble | null>(null);
  const nextBubbleRef = useRef<{ x: number; y: number; color: string } | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const fallingBubblesRef = useRef<FallingBubble[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  const nextFloatingIdRef = useRef(1);

  const statsRef = useRef<GameStats>({
    score: 0,
    highScore: 0,
    poppedCount: 0,
    droppedCount: 0,
    shotsCount: 0,
    combo: 0,
  });

  const shotsBeforeDropRef = useRef(SHOTS_PER_CEILING_DROP);
  const isGameOverRef = useRef(false);
  const isPausedRef = useRef(false);
  const animFrameIdRef = useRef<number | null>(null);
  const shakeOffsetRef = useRef({ x: 0, y: 0, duration: 0 });

  const [shotsLeftDisplay, setShotsLeftDisplay] = useState(SHOTS_PER_CEILING_DROP);
  const [currentScoreDisplay, setCurrentScoreDisplay] = useState(0);

  // Sync mute state to audio manager
  useEffect(() => {
    soundManager.setMuted(isMuted);
  }, [isMuted]);

  // Bubble coordinate math (Hex Grid)
  const getBubbleCoord = useCallback((r: number, c: number) => {
    const isOdd = r % 2 === 1;
    const x = isOdd
      ? c * BUBBLE_RADIUS * 2 + BUBBLE_RADIUS * 2
      : c * BUBBLE_RADIUS * 2 + BUBBLE_RADIUS;
    const y = r * ROW_HEIGHT + BUBBLE_RADIUS;
    return { x, y };
  }, []);

  // Pick random color from currently existing colors in the grid to avoid unwinnable shots
  const getRandomColor = useCallback((fromPresentOnly = false): string => {
    if (fromPresentOnly && gridRef.current.length > 0) {
      const colorsInGrid = new Set<string>();
      for (let r = 0; r < MAX_ROWS; r++) {
        const cols = r % 2 === 1 ? COLS_ODD : COLS_EVEN;
        for (let c = 0; c < cols; c++) {
          const col = gridRef.current[r]?.[c];
          if (col) colorsInGrid.add(col);
        }
      }
      if (colorsInGrid.size > 0) {
        const arr = Array.from(colorsInGrid);
        return arr[Math.floor(Math.random() * arr.length)];
      }
    }
    return COLORS[Math.floor(Math.random() * COLORS.length)];
  }, []);

  // Grid initialization
  const initGrid = useCallback(() => {
    const newGrid: (string | null)[][] = [];
    for (let r = 0; r < MAX_ROWS; r++) {
      newGrid[r] = [];
      const cols = r % 2 === 1 ? COLS_ODD : COLS_EVEN;
      for (let c = 0; c < cols; c++) {
        if (r < 5) {
          newGrid[r][c] = COLORS[Math.floor(Math.random() * COLORS.length)];
        } else {
          newGrid[r][c] = null;
        }
      }
    }
    gridRef.current = newGrid;
  }, []);

  // Shooter initialization
  const initShooter = useCallback(() => {
    shooterRef.current = {
      x: CANVAS_WIDTH / 2,
      y: 530,
      angle: -Math.PI / 2,
    };
    currentBubbleRef.current = {
      x: shooterRef.current.x,
      y: shooterRef.current.y,
      color: getRandomColor(true),
      vx: 0,
      vy: 0,
      isShooting: false,
    };
    nextBubbleRef.current = {
      x: 72,
      y: shooterRef.current.y,
      color: getRandomColor(true),
    };
  }, [getRandomColor]);

  // Swap current bubble with next bubble
  const swapBubbles = useCallback(() => {
    if (isGameOverRef.current || currentBubbleRef.current?.isShooting) return;
    if (currentBubbleRef.current && nextBubbleRef.current) {
      const temp = currentBubbleRef.current.color;
      currentBubbleRef.current.color = nextBubbleRef.current.color;
      nextBubbleRef.current.color = temp;
      soundManager.play('swap');
    }
  }, []);

  // Check Hex neighbors
  const getNeighbors = useCallback((r: number, c: number): GridPos[] => {
    const isOdd = r % 2 === 1;
    const offsets = isOdd
      ? [
          { r: 0, c: -1 },
          { r: 0, c: 1 },
          { r: -1, c: 0 },
          { r: -1, c: 1 },
          { r: 1, c: 0 },
          { r: 1, c: 1 },
        ]
      : [
          { r: 0, c: -1 },
          { r: 0, c: 1 },
          { r: -1, c: -1 },
          { r: -1, c: 0 },
          { r: 1, c: -1 },
          { r: 1, c: 0 },
        ];

    const neighbors: GridPos[] = [];
    for (const o of offsets) {
      const nr = r + o.r;
      const nc = c + o.c;
      const maxCols = nr % 2 === 1 ? COLS_ODD : COLS_EVEN;
      if (nr >= 0 && nr < MAX_ROWS && nc >= 0 && nc < maxCols) {
        neighbors.push({ r: nr, c: nc });
      }
    }
    return neighbors;
  }, []);

  // Ceiling push down
  const dropCeiling = useCallback(() => {
    shakeOffsetRef.current = { x: 0, y: 0, duration: 15 };
    soundManager.play('warning');

    for (let r = MAX_ROWS - 1; r > 0; r--) {
      const cols = r % 2 === 1 ? COLS_ODD : COLS_EVEN;
      const prevCols = (r - 1) % 2 === 1 ? COLS_ODD : COLS_EVEN;
      for (let c = 0; c < cols; c++) {
        gridRef.current[r][c] = c < prevCols ? gridRef.current[r - 1][c] : null;
      }
    }
    gridRef.current[0] = [];
    for (let c = 0; c < COLS_EVEN; c++) {
      gridRef.current[0][c] = COLORS[Math.floor(Math.random() * COLORS.length)];
    }

    // Check if pushed past deadline
    for (let r = 0; r < MAX_ROWS; r++) {
      const cols = r % 2 === 1 ? COLS_ODD : COLS_EVEN;
      for (let c = 0; c < cols; c++) {
        if (gridRef.current[r][c]) {
          const { y } = getBubbleCoord(r, c);
          if (y + BUBBLE_RADIUS >= DEADLINE_Y) {
            isGameOverRef.current = true;
            soundManager.play('gameover');
            onGameOver(statsRef.current.score, false);
            return;
          }
        }
      }
    }
  }, [getBubbleCoord, onGameOver]);

  // Create explosion particles
  const addParticles = useCallback((x: number, y: number, color: string) => {
    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4.2 + 1.8;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        alpha: 1,
        size: Math.random() * 4.5 + 2.5,
      });
    }
  }, []);

  // Add floating floating score indicator
  const addFloatingText = useCallback((x: number, y: number, text: string, color = '#fbbf24') => {
    floatingTextsRef.current.push({
      id: nextFloatingIdRef.current++,
      x,
      y,
      text,
      color,
      alpha: 1,
      scale: 1,
    });
  }, []);

  // Drop floating disconnected bubbles
  const dropFloatingBubbles = useCallback(() => {
    const connected = new Set<string>();
    const queue: GridPos[] = [];

    // All bubbles on top row (r=0) are grounded
    for (let c = 0; c < COLS_EVEN; c++) {
      if (gridRef.current[0]?.[c]) {
        queue.push({ r: 0, c });
        connected.add(`0,${c}`);
      }
    }

    // Traverse grounded bubbles
    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (const n of getNeighbors(curr.r, curr.c)) {
        const key = `${n.r},${n.c}`;
        if (gridRef.current[n.r]?.[n.c] && !connected.has(key)) {
          connected.add(key);
          queue.push(n);
        }
      }
    }

    let dropCount = 0;
    for (let r = 0; r < MAX_ROWS; r++) {
      const cols = r % 2 === 1 ? COLS_ODD : COLS_EVEN;
      for (let c = 0; c < cols; c++) {
        const bubbleColor = gridRef.current[r]?.[c];
        if (bubbleColor && !connected.has(`${r},${c}`)) {
          const coord = getBubbleCoord(r, c);
          fallingBubblesRef.current.push({
            x: coord.x,
            y: coord.y,
            color: bubbleColor,
            vx: (Math.random() - 0.5) * 4.5,
            vy: Math.random() * -3 - 1,
            rotation: 0,
            vRot: (Math.random() - 0.5) * 0.25,
            alpha: 1,
          });
          gridRef.current[r][c] = null;
          dropCount++;
        }
      }
    }

    if (dropCount > 0) {
      soundManager.play('drop');
      const comboMult = statsRef.current.combo > 0 ? statsRef.current.combo : 1;
      const dropBonus = dropCount * 60 * comboMult;
      statsRef.current.score += dropBonus;
      statsRef.current.droppedCount += dropCount;

      addFloatingText(
        CANVAS_WIDTH / 2,
        250,
        `+${dropBonus} 掉落 ${dropCount} 顆!`,
        '#38bdf8'
      );
      setCurrentScoreDisplay(statsRef.current.score);
      onScoreUpdate({ ...statsRef.current });
    }
  }, [getBubbleCoord, getNeighbors, addFloatingText, onScoreUpdate]);

  // Match check via BFS
  const checkMatches = useCallback(
    (startR: number, startC: number, targetColor: string): number => {
      const matched: GridPos[] = [];
      const queue: GridPos[] = [{ r: startR, c: startC }];
      const visited = new Set<string>();
      visited.add(`${startR},${startC}`);

      while (queue.length > 0) {
        const curr = queue.shift()!;
        matched.push(curr);

        for (const n of getNeighbors(curr.r, curr.c)) {
          const key = `${n.r},${n.c}`;
          if (!visited.has(key) && gridRef.current[n.r]?.[n.c] === targetColor) {
            visited.add(key);
            queue.push(n);
          }
        }
      }

      if (matched.length >= 3) {
        statsRef.current.combo += 1;
        soundManager.play('pop', statsRef.current.combo);

        const centerCoord = getBubbleCoord(startR, startC);
        const comboMultiplier = statsRef.current.combo;
        const popPoints = matched.length * 20 * comboMultiplier;

        statsRef.current.score += popPoints;
        statsRef.current.poppedCount += matched.length;

        addFloatingText(
          centerCoord.x,
          centerCoord.y,
          comboMultiplier > 1 ? `+${popPoints} (${comboMultiplier}連擊!)` : `+${popPoints}`,
          '#facc15'
        );

        matched.forEach((cell) => {
          const coord = getBubbleCoord(cell.r, cell.c);
          addParticles(coord.x, coord.y, gridRef.current[cell.r][cell.c]!);
          gridRef.current[cell.r][cell.c] = null;
        });

        dropFloatingBubbles();
        setCurrentScoreDisplay(statsRef.current.score);
        onScoreUpdate({ ...statsRef.current });
        return matched.length;
      }

      // No match: reset combo
      statsRef.current.combo = 0;
      return 0;
    },
    [getNeighbors, getBubbleCoord, addParticles, dropFloatingBubbles, addFloatingText, onScoreUpdate]
  );

  // Snap bubble to nearest hex cell
  const snapBubble = useCallback(
    (bubble: ActiveBubble) => {
      let bestR = 0;
      let bestC = 0;
      let minDist = Infinity;

      for (let r = 0; r < MAX_ROWS; r++) {
        const cols = r % 2 === 1 ? COLS_ODD : COLS_EVEN;
        for (let c = 0; c < cols; c++) {
          if (!gridRef.current[r][c]) {
            const coord = getBubbleCoord(r, c);
            const dist = Math.hypot(coord.x - bubble.x, coord.y - bubble.y);
            if (dist < minDist) {
              minDist = dist;
              bestR = r;
              bestC = c;
            }
          }
        }
      }

      gridRef.current[bestR][bestC] = bubble.color;
      const matched = checkMatches(bestR, bestC, bubble.color);

      // Decrement ceiling drops counter if no match was made
      if (matched === 0) {
        shotsBeforeDropRef.current -= 1;
        if (shotsBeforeDropRef.current <= 0) {
          shotsBeforeDropRef.current = SHOTS_PER_CEILING_DROP;
          dropCeiling();
        }
      }
      setShotsLeftDisplay(shotsBeforeDropRef.current);

      // Check deadline trigger
      for (let r = 0; r < MAX_ROWS; r++) {
        const cols = r % 2 === 1 ? COLS_ODD : COLS_EVEN;
        for (let c = 0; c < cols; c++) {
          if (gridRef.current[r][c]) {
            const { y } = getBubbleCoord(r, c);
            if (y + BUBBLE_RADIUS >= DEADLINE_Y) {
              isGameOverRef.current = true;
              soundManager.play('gameover');
              onGameOver(statsRef.current.score, false);
              return;
            }
          }
        }
      }

      // Check win condition (all bubbles cleared)
      let bubblesRemaining = 0;
      for (let r = 0; r < MAX_ROWS; r++) {
        const cols = r % 2 === 1 ? COLS_ODD : COLS_EVEN;
        for (let c = 0; c < cols; c++) {
          if (gridRef.current[r][c]) bubblesRemaining++;
        }
      }

      if (bubblesRemaining === 0) {
        isGameOverRef.current = true;
        statsRef.current.score += 1500;
        setCurrentScoreDisplay(statsRef.current.score);
        onScoreUpdate({ ...statsRef.current });
        soundManager.play('victory');
        onGameOver(statsRef.current.score, true);
        return;
      }

      // Reload shooter
      currentBubbleRef.current = {
        x: shooterRef.current.x,
        y: shooterRef.current.y,
        color: nextBubbleRef.current?.color || getRandomColor(true),
        vx: 0,
        vy: 0,
        isShooting: false,
      };
      nextBubbleRef.current = {
        x: 72,
        y: shooterRef.current.y,
        color: getRandomColor(true),
      };
    },
    [getBubbleCoord, checkMatches, dropCeiling, getRandomColor, onGameOver, onScoreUpdate]
  );

  // Dynamic Trajectory Raycast with Wall Bounces
  const calculateTrajectory = useCallback((): TrajectoryPoint[] => {
    const points: TrajectoryPoint[] = [{ x: shooterRef.current.x, y: shooterRef.current.y }];
    let currX = shooterRef.current.x;
    let currY = shooterRef.current.y;
    let vx = Math.cos(shooterRef.current.angle);
    let vy = Math.sin(shooterRef.current.angle);

    const step = 4;
    let maxSteps = 280;

    while (maxSteps-- > 0) {
      currX += vx * step;
      currY += vy * step;

      // Left and right side bounces
      if (currX <= BUBBLE_RADIUS) {
        currX = BUBBLE_RADIUS;
        vx *= -1;
        points.push({ x: currX, y: currY });
      } else if (currX >= CANVAS_WIDTH - BUBBLE_RADIUS) {
        currX = CANVAS_WIDTH - BUBBLE_RADIUS;
        vx *= -1;
        points.push({ x: currX, y: currY });
      }

      // Ceiling hit
      if (currY <= BUBBLE_RADIUS) {
        points.push({ x: currX, y: currY });
        break;
      }

      // Bubble obstacle collision check
      let collided = false;
      for (let r = 0; r < MAX_ROWS; r++) {
        const cols = r % 2 === 1 ? COLS_ODD : COLS_EVEN;
        for (let c = 0; c < cols; c++) {
          if (gridRef.current[r]?.[c]) {
            const coord = getBubbleCoord(r, c);
            const dist = Math.hypot(currX - coord.x, currY - coord.y);
            if (dist < BUBBLE_RADIUS * 1.85) {
              collided = true;
              break;
            }
          }
        }
        if (collided) break;
      }

      if (collided) {
        points.push({ x: currX, y: currY });
        break;
      }
    }

    return points;
  }, [getBubbleCoord]);

  // Render a 3D glossy bubble
  const drawBubble = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      color: string,
      radius = BUBBLE_RADIUS,
      alpha = 1
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;

      // Soft ambient drop shadow
      ctx.beginPath();
      ctx.arc(x + 1.5, y + 2.5, radius * 0.95, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fill();

      // Main sphere with 3D radial gradient
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);

      const grad = ctx.createRadialGradient(
        x - radius * 0.32,
        y - radius * 0.32,
        radius * 0.08,
        x,
        y,
        radius
      );
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, color);
      grad.addColorStop(0.85, '#0f172a');
      grad.addColorStop(1, '#020617');
      ctx.fillStyle = grad;
      ctx.fill();

      // Sharp primary reflection glint
      ctx.beginPath();
      ctx.arc(x - radius * 0.35, y - radius * 0.35, radius * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.fill();

      // Subtle bottom bounce highlight
      ctx.beginPath();
      ctx.arc(x + radius * 0.2, y + radius * 0.35, radius * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.fill();

      ctx.restore();
    },
    []
  );

  // Main Draw Frame
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      ctx.save();
      // Screen shake if ceiling dropping
      if (shakeOffsetRef.current.duration > 0) {
        shakeOffsetRef.current.duration--;
        const shake = (Math.random() - 0.5) * 6;
        ctx.translate(shake, (Math.random() - 0.5) * 4);
      }

      // Background subtle grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.lineWidth = 1;
      for (let x = 0; x < CANVAS_WIDTH; x += 38) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_HEIGHT);
        ctx.stroke();
      }

      // Danger Deadline
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, DEADLINE_Y);
      ctx.lineTo(CANVAS_WIDTH, DEADLINE_Y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(239, 68, 68, 0.75)';
      ctx.font = 'bold 10px -apple-system, sans-serif';
      ctx.fillText('DEADLINE 警戒線', 10, DEADLINE_Y - 6);

      // Trajectory Prediction Guide Line with wall bounces
      if (
        currentBubbleRef.current &&
        !currentBubbleRef.current.isShooting &&
        !isGameOverRef.current
      ) {
        const trajectory = calculateTrajectory();
        ctx.save();
        ctx.strokeStyle = currentBubbleRef.current.color;
        ctx.setLineDash([4, 6]);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(trajectory[0].x, trajectory[0].y);
        for (let i = 1; i < trajectory.length; i++) {
          ctx.lineTo(trajectory[i].x, trajectory[i].y);
        }
        ctx.stroke();

        // End targeting reticle dot
        const targetPt = trajectory[trajectory.length - 1];
        ctx.setLineDash([]);
        ctx.fillStyle = currentBubbleRef.current.color;
        ctx.beginPath();
        ctx.arc(targetPt.x, targetPt.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(targetPt.x, targetPt.y, 8, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      // Grid Bubbles
      for (let r = 0; r < MAX_ROWS; r++) {
        const cols = r % 2 === 1 ? COLS_ODD : COLS_EVEN;
        for (let c = 0; c < cols; c++) {
          const color = gridRef.current[r]?.[c];
          if (color) {
            const coord = getBubbleCoord(r, c);
            drawBubble(ctx, coord.x, coord.y, color);
          }
        }
      }

      // Falling disconnected bubbles
      fallingBubblesRef.current.forEach((fb) => {
        drawBubble(ctx, fb.x, fb.y, fb.color, BUBBLE_RADIUS, fb.alpha);
      });

      // Shooter Base Mechanism (Vintage Arcade Dial)
      ctx.save();
      ctx.translate(shooterRef.current.x, shooterRef.current.y);

      // Wheel base
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#3b82f6';
      ctx.stroke();

      // Gear teeth accents
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.3)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 26, Math.sin(ang) * 26);
        ctx.lineTo(Math.cos(ang) * 33, Math.sin(ang) * 33);
        ctx.stroke();
      }

      // Pointer Arrow
      ctx.rotate(shooterRef.current.angle);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(14, -6);
      ctx.lineTo(46, -4);
      ctx.lineTo(56, 0);
      ctx.lineTo(46, 4);
      ctx.lineTo(14, 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // Current loaded bubble
      if (currentBubbleRef.current) {
        drawBubble(
          ctx,
          currentBubbleRef.current.x,
          currentBubbleRef.current.y,
          currentBubbleRef.current.color
        );
      }

      // Next bubble preview
      if (nextBubbleRef.current && !currentBubbleRef.current?.isShooting) {
        ctx.save();
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 11px -apple-system, sans-serif';
        ctx.fillText('NEXT', nextBubbleRef.current.x - 14, nextBubbleRef.current.y - 25);

        // Preview circle bracket
        ctx.beginPath();
        ctx.arc(
          nextBubbleRef.current.x,
          nextBubbleRef.current.y,
          BUBBLE_RADIUS * 0.95 + 3,
          0,
          Math.PI * 2
        );
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        drawBubble(
          ctx,
          nextBubbleRef.current.x,
          nextBubbleRef.current.y,
          nextBubbleRef.current.color,
          BUBBLE_RADIUS * 0.88
        );
        ctx.restore();
      }

      // Explosion Particles
      particlesRef.current.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Floating Score & Combo Texts
      floatingTextsRef.current.forEach((ft) => {
        ctx.save();
        ctx.globalAlpha = ft.alpha;
        ctx.fillStyle = ft.color;
        ctx.font = 'bold 15px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
        ctx.shadowBlur = 4;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      });

      ctx.restore();
    },
    [calculateTrajectory, drawBubble, getBubbleCoord]
  );

  // Main Physics Engine Loop
  const update = useCallback(() => {
    if (isGameOverRef.current || isPausedRef.current) return;

    const currentBubble = currentBubbleRef.current;

    if (currentBubble && currentBubble.isShooting) {
      currentBubble.x += currentBubble.vx;
      currentBubble.y += currentBubble.vy;

      // Left / Right Wall Bounce
      if (currentBubble.x - BUBBLE_RADIUS <= 0) {
        currentBubble.x = BUBBLE_RADIUS;
        currentBubble.vx *= -1;
        soundManager.play('bounce');
      } else if (currentBubble.x + BUBBLE_RADIUS >= CANVAS_WIDTH) {
        currentBubble.x = CANVAS_WIDTH - BUBBLE_RADIUS;
        currentBubble.vx *= -1;
        soundManager.play('bounce');
      }

      // Ceiling Collision
      if (currentBubble.y - BUBBLE_RADIUS <= 0) {
        snapBubble(currentBubble);
      } else {
        // Hex Grid Collision
        let collided = false;
        for (let r = 0; r < MAX_ROWS; r++) {
          const cols = r % 2 === 1 ? COLS_ODD : COLS_EVEN;
          for (let c = 0; c < cols; c++) {
            if (gridRef.current[r]?.[c]) {
              const coord = getBubbleCoord(r, c);
              const dist = Math.hypot(currentBubble.x - coord.x, currentBubble.y - coord.y);
              if (dist < BUBBLE_RADIUS * 1.82) {
                collided = true;
                break;
              }
            }
          }
          if (collided) break;
        }
        if (collided) {
          snapBubble(currentBubble);
        }
      }
    }

    // Update Particles
    for (let i = particlesRef.current.length - 1; i >= 0; i--) {
      const p = particlesRef.current[i];
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= 0.038;
      if (p.alpha <= 0) particlesRef.current.splice(i, 1);
    }

    // Update Falling Disconnected Bubbles
    for (let i = fallingBubblesRef.current.length - 1; i >= 0; i--) {
      const fb = fallingBubblesRef.current[i];
      fb.x += fb.vx;
      fb.y += fb.vy;
      fb.vy += 0.45; // Gravity
      fb.rotation += fb.vRot;
      if (fb.y > CANVAS_HEIGHT + 50) {
        fallingBubblesRef.current.splice(i, 1);
      }
    }

    // Update Floating Texts
    for (let i = floatingTextsRef.current.length - 1; i >= 0; i--) {
      const ft = floatingTextsRef.current[i];
      ft.y -= 1.1;
      ft.alpha -= 0.022;
      if (ft.alpha <= 0) floatingTextsRef.current.splice(i, 1);
    }

    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) draw(ctx);
    }

    animFrameIdRef.current = requestAnimationFrame(update);
  }, [draw, getBubbleCoord, snapBubble]);

  // Aiming logic
  const aimAt = useCallback((clientX: number, clientY: number) => {
    if (isGameOverRef.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;

    const mouseX = (clientX - rect.left) * scaleX;
    const mouseY = (clientY - rect.top) * scaleY;

    // Constrain shooting upward within 180 degrees (no shooting down into floor)
    let angle = Math.atan2(mouseY - shooterRef.current.y, mouseX - shooterRef.current.x);
    if (angle > -0.16) angle = -0.16;
    if (angle < -Math.PI + 0.16) angle = -Math.PI + 0.16;
    shooterRef.current.angle = angle;
  }, []);

  // Fire bubble
  const shootBubble = useCallback(() => {
    if (isGameOverRef.current || currentBubbleRef.current?.isShooting) return;
    if (currentBubbleRef.current) {
      const speed = 12.5;
      currentBubbleRef.current.vx = Math.cos(shooterRef.current.angle) * speed;
      currentBubbleRef.current.vy = Math.sin(shooterRef.current.angle) * speed;
      currentBubbleRef.current.isShooting = true;
      statsRef.current.shotsCount += 1;
      soundManager.play('shoot');
    }
  }, []);

  // Reset Game
  const resetGame = useCallback(() => {
    statsRef.current = {
      score: 0,
      highScore: parseInt((localStorage.getItem('pearl_cannon_high_score') ?? localStorage.getItem('puzzle_bobble_high_score') ?? '0'), 10),
      poppedCount: 0,
      droppedCount: 0,
      shotsCount: 0,
      combo: 0,
    };
    shotsBeforeDropRef.current = SHOTS_PER_CEILING_DROP;
    setShotsLeftDisplay(SHOTS_PER_CEILING_DROP);
    setCurrentScoreDisplay(0);
    isGameOverRef.current = false;
    particlesRef.current = [];
    fallingBubblesRef.current = [];
    floatingTextsRef.current = [];

    initGrid();
    initShooter();
    onScoreUpdate({ ...statsRef.current });

    if (animFrameIdRef.current) {
      cancelAnimationFrame(animFrameIdRef.current);
    }
    animFrameIdRef.current = requestAnimationFrame(update);
  }, [initGrid, initShooter, onScoreUpdate, update]);

  // Expose swap and reset to parent ref
  useEffect(() => {
    if (onSwapRequestRef) onSwapRequestRef.current = swapBubbles;
    if (onResetRequestRef) onResetRequestRef.current = resetGame;
  }, [swapBubbles, resetGame, onSwapRequestRef, onResetRequestRef]);

  // Spacebar to swap bubble
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        swapBubbles();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [swapBubbles]);

  // Start game on mount
  useEffect(() => {
    const savedHighScore = parseInt(
      (localStorage.getItem('pearl_cannon_high_score') ?? localStorage.getItem('puzzle_bobble_high_score') ?? '0'),
      10
    );
    statsRef.current.highScore = savedHighScore;
    onScoreUpdate({ ...statsRef.current });

    initGrid();
    initShooter();

    animFrameIdRef.current = requestAnimationFrame(update);

    return () => {
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, [initGrid, initShooter, onScoreUpdate, update]);

  return (
    <div className="relative flex flex-col items-center">
      {/* Top Floating Game HUD Bar inside canvas area */}
      <div className="w-full max-w-[380px] flex items-center justify-between px-3 py-1.5 mb-2 bg-slate-900/80 border border-slate-700/60 rounded-xl backdrop-blur-md text-xs font-semibold text-slate-300 shadow-lg">
        <div className="flex items-center gap-1.5">
          <span className="text-slate-400">當前分數:</span>
          <span className="text-amber-400 font-mono text-sm font-bold">
            {currentScoreDisplay}
          </span>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-800/80 px-2.5 py-0.5 rounded-full border border-sky-500/30">
          <span className="text-sky-400">壓迫倒數:</span>
          <span className="text-sky-300 font-mono font-bold">{shotsLeftDisplay} 發</span>
        </div>
      </div>

      {/* Arcade Canvas Frame */}
      <div
        id="game-container"
        className="relative w-[380px] max-w-full rounded-2xl overflow-hidden border-4 border-blue-500/80 shadow-[0_15px_40px_rgba(0,0,0,0.8),0_0_30px_rgba(59,130,246,0.25)] bg-[#070b14] touch-none select-none"
      >
        <canvas
          id="gameCanvas"
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="block w-full h-auto cursor-crosshair"
          onMouseMove={(e) => aimAt(e.clientX, e.clientY)}
          onClick={(e) => {
            aimAt(e.clientX, e.clientY);
            shootBubble();
          }}
          onTouchMove={(e) => {
            if (e.touches.length > 0) {
              aimAt(e.touches[0].clientX, e.touches[0].clientY);
            }
          }}
          onTouchEnd={() => {
            shootBubble();
          }}
        />
      </div>
    </div>
  );
};
