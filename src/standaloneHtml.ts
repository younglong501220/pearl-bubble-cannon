export const STANDALONE_HTML_CONTENT = `<!DOCTYPE html>
<html lang="zh-TW">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>彩珠泡泡砲 Pearl Bubble Cannon</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
    }
    body {
      background: radial-gradient(circle at 50% 30%, #1e293b 0%, #0f172a 100%);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang TC", "Microsoft JhengHei", sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      color: #f8fafc;
      padding: 12px;
      overflow-x: hidden;
    }
    .header-panel {
      display: flex;
      justify-content: space-between;
      align-items: center;
      width: 380px;
      max-width: 100%;
      margin-bottom: 8px;
      padding: 6px 12px;
      background: rgba(30, 41, 59, 0.7);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 10px;
      font-size: 0.95rem;
      font-weight: bold;
    }
    .score-badge {
      color: #fbbf24;
      font-size: 1.15rem;
      font-family: monospace;
    }
    .stats-label {
      color: #94a3b8;
      font-size: 0.8rem;
    }
    #game-container {
      position: relative;
      width: 380px;
      max-width: 100%;
      background: #090d16;
      border: 3px solid #3b82f6;
      border-radius: 14px;
      box-shadow: 0 20px 40px rgba(0,0,0,0.8), 0 0 25px rgba(59, 130, 246, 0.3);
      overflow: hidden;
      touch-action: none;
    }
    canvas {
      display: block;
      width: 100%;
      height: auto;
      cursor: crosshair;
    }
    .modal-overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(15, 23, 42, 0.88);
      backdrop-filter: blur(6px);
      display: none;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      z-index: 20;
      text-align: center;
      padding: 20px;
    }
    .modal-overlay h1 {
      font-size: 2.2rem;
      color: #ef4444;
      margin-bottom: 8px;
      text-shadow: 0 2px 10px rgba(239, 68, 68, 0.5);
    }
    .modal-overlay.victory h1 {
      color: #10b981;
      text-shadow: 0 2px 10px rgba(16, 185, 129, 0.5);
    }
    .modal-overlay p {
      font-size: 1.1rem;
      color: #cbd5e1;
      margin-bottom: 16px;
    }
    .btn-action {
      padding: 10px 28px;
      font-size: 1rem;
      font-weight: 700;
      color: #fff;
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      border: none;
      border-radius: 8px;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(16, 185, 129, 0.4);
      transition: all 0.15s ease;
    }
    .btn-action:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(16, 185, 129, 0.6);
    }
    .controls-hint {
      margin-top: 10px;
      font-size: 0.8rem;
      color: #64748b;
      text-align: center;
    }
    .action-bar {
      display: flex;
      gap: 8px;
      width: 380px;
      max-width: 100%;
      margin-top: 8px;
    }
    .tool-btn {
      flex: 1;
      background: #1e293b;
      border: 1px solid #334155;
      color: #cbd5e1;
      padding: 8px;
      border-radius: 8px;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      transition: background 0.15s;
    }
    .tool-btn:hover {
      background: #334155;
      color: #fff;
    }
  </style>
</head>
<body>

  <div class="header-panel">
    <div>
      <span class="stats-label">分數 / SCORE</span><br>
      <span id="score" class="score-badge">0</span>
    </div>
    <div style="text-align: center;">
      <span class="stats-label">下降倒數 / SHOTS</span><br>
      <span id="shots-left" style="color:#38bdf8; font-family:monospace; font-size:1.1rem;">6</span>
    </div>
    <div style="text-align: right;">
      <span class="stats-label">最高分 / BEST</span><br>
      <span id="best-score" class="score-badge" style="color:#a78bfa;">0</span>
    </div>
  </div>

  <div id="game-container">
    <canvas id="gameCanvas" width="380" height="580"></canvas>
    <div id="game-over-screen" class="modal-overlay">
      <h1 id="modal-title">GAME OVER</h1>
      <p>最終得分: <span id="final-score" style="color:#fbbf24; font-weight:bold;">0</span></p>
      <button id="restart-btn" class="btn-action">再玩一次 / PLAY AGAIN</button>
    </div>
  </div>

  <div class="action-bar">
    <button id="swap-btn" class="tool-btn">🔄 交換泡泡 (Space)</button>
    <button id="mute-btn" class="tool-btn">🔊 音效: 開</button>
    <button id="reset-btn" class="tool-btn">↻ 重新開始</button>
  </div>

  <div class="controls-hint">
    🎯 滑鼠或觸控瞄準，點擊發射 ｜ 💡 連接 3 顆消除，掉落斷連泡泡獲取加倍積分！
  </div>

<script>
// --- 音效引擎 (Web Audio API) ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let soundEnabled = true;

function playSound(type, combo = 1) {
  if (!soundEnabled) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const now = audioCtx.currentTime;

  try {
    if (type === 'shoot') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.type = 'square';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.12);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'bounce') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.05);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'pop') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      const baseFreq = 540 + Math.min(combo * 60, 500);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 2, now + 0.12);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'drop') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.22);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    } else if (type === 'swap') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(650, now + 0.08);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    }
  } catch(e) {}
}

// --- 遊戲常數與設定 ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const bestScoreEl = document.getElementById('best-score');
const shotsLeftEl = document.getElementById('shots-left');
const gameOverScreen = document.getElementById('game-over-screen');
const modalTitle = document.getElementById('modal-title');
const finalScoreEl = document.getElementById('final-score');
const restartBtn = document.getElementById('restart-btn');
const resetBtn = document.getElementById('reset-btn');
const swapBtn = document.getElementById('swap-btn');
const muteBtn = document.getElementById('mute-btn');

const BUBBLE_RADIUS = 19;
const ROW_HEIGHT = Math.round(BUBBLE_RADIUS * Math.sqrt(3));
const COLS_EVEN = 10;
const COLS_ODD = 9;
const MAX_ROWS = 14;
const DEADLINE_Y = 460;
const SHOTS_PER_CEILING_DROP = 6;

const COLORS = [
  '#e74c3c', // 紅
  '#3498db', // 藍
  '#2ecc71', // 綠
  '#f1c40f', // 黃
  '#9b59b6'  // 紫
];

let grid = [];
let shooter = { x: canvas.width / 2, y: 530, angle: -Math.PI / 2 };
let currentBubble = null;
let nextBubble = null;
let particles = [];
let fallingBubbles = [];
let floatingTexts = [];
let score = 0;
let bestScore = parseInt((localStorage.getItem('pearl_cannon_best') ?? localStorage.getItem('puzzle_bobble_best')) || '0', 10);
bestScoreEl.innerText = bestScore;

let isGameOver = false;
let shotsBeforeDrop = SHOTS_PER_CEILING_DROP;
let combo = 0;

function getRandomColor(availableOnly = false) {
  if (availableOnly) {
    const presentColors = new Set();
    for (let r = 0; r < MAX_ROWS; r++) {
      for (let c = 0; c < (r % 2 === 1 ? COLS_ODD : COLS_EVEN); c++) {
        if (grid[r] && grid[r][c]) presentColors.add(grid[r][c]);
      }
    }
    if (presentColors.size > 0) {
      const arr = Array.from(presentColors);
      return arr[Math.floor(Math.random() * arr.length)];
    }
  }
  return COLORS[Math.floor(Math.random() * COLORS.length)];
}

function getBubbleCoord(r, c) {
  const isOdd = (r % 2 === 1);
  const x = isOdd 
    ? (c * BUBBLE_RADIUS * 2) + BUBBLE_RADIUS * 2
    : (c * BUBBLE_RADIUS * 2) + BUBBLE_RADIUS;
  const y = r * ROW_HEIGHT + BUBBLE_RADIUS;
  return { x, y };
}

function initGrid() {
  grid = [];
  for (let r = 0; r < MAX_ROWS; r++) {
    grid[r] = [];
    const cols = (r % 2 === 1) ? COLS_ODD : COLS_EVEN;
    for (let c = 0; c < cols; c++) {
      if (r < 5) {
        grid[r][c] = getRandomColor(false);
      } else {
        grid[r][c] = null;
      }
    }
  }
}

function initShooter() {
  currentBubble = {
    x: shooter.x,
    y: shooter.y,
    color: getRandomColor(true),
    vx: 0,
    vy: 0,
    isShooting: false
  };
  nextBubble = {
    x: 70,
    y: shooter.y,
    color: getRandomColor(true)
  };
}

function swapBubbles() {
  if (isGameOver || (currentBubble && currentBubble.isShooting)) return;
  const temp = currentBubble.color;
  currentBubble.color = nextBubble.color;
  nextBubble.color = temp;
  playSound('swap');
}

function getNeighbors(r, c) {
  const neighbors = [];
  const isOdd = (r % 2 === 1);
  const offsets = isOdd ? [
    { r: 0, c: -1 }, { r: 0, c: 1 },
    { r: -1, c: 0 }, { r: -1, c: 1 },
    { r: 1, c: 0 }, { r: 1, c: 1 }
  ] : [
    { r: 0, c: -1 }, { r: 0, c: 1 },
    { r: -1, c: -1 }, { r: -1, c: 0 },
    { r: 1, c: -1 }, { r: 1, c: 0 }
  ];

  for (let o of offsets) {
    const nr = r + o.r;
    const nc = c + o.c;
    const maxCols = (nr % 2 === 1) ? COLS_ODD : COLS_EVEN;
    if (nr >= 0 && nr < MAX_ROWS && nc >= 0 && nc < maxCols) {
      neighbors.push({ r: nr, c: nc });
    }
  }
  return neighbors;
}

function dropCeiling() {
  for (let r = MAX_ROWS - 1; r > 0; r--) {
    const cols = (r % 2 === 1) ? COLS_ODD : COLS_EVEN;
    const prevCols = ((r - 1) % 2 === 1) ? COLS_ODD : COLS_EVEN;
    for (let c = 0; c < cols; c++) {
      grid[r][c] = c < prevCols ? grid[r - 1][c] : null;
    }
  }
  grid[0] = [];
  for (let c = 0; c < COLS_EVEN; c++) {
    grid[0][c] = getRandomColor(false);
  }
  checkDeadline();
}

function checkDeadline() {
  for (let r = 0; r < MAX_ROWS; r++) {
    const cols = (r % 2 === 1) ? COLS_ODD : COLS_EVEN;
    for (let c = 0; c < cols; c++) {
      if (grid[r][c]) {
        const { y } = getBubbleCoord(r, c);
        if (y + BUBBLE_RADIUS >= DEADLINE_Y) {
          triggerGameOver(false);
          return true;
        }
      }
    }
  }
  return false;
}

function snapBubble(bubble) {
  let bestR = 0, bestC = 0, minDist = Infinity;
  for (let r = 0; r < MAX_ROWS; r++) {
    const cols = (r % 2 === 1) ? COLS_ODD : COLS_EVEN;
    for (let c = 0; c < cols; c++) {
      if (!grid[r][c]) {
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

  grid[bestR][bestC] = bubble.color;
  const matchedCount = checkMatches(bestR, bestC, bubble.color);

  if (matchedCount === 0) {
    combo = 0;
    shotsBeforeDrop--;
    if (shotsBeforeDrop <= 0) {
      shotsBeforeDrop = SHOTS_PER_CEILING_DROP;
      dropCeiling();
    }
  } else {
    combo++;
  }
  shotsLeftEl.innerText = shotsBeforeDrop;

  if (checkDeadline()) return;

  // 檢查是否完全清空 (勝利)
  let totalRemaining = 0;
  for (let r = 0; r < MAX_ROWS; r++) {
    for (let c = 0; c < (r % 2 === 1 ? COLS_ODD : COLS_EVEN); c++) {
      if (grid[r][c]) totalRemaining++;
    }
  }
  if (totalRemaining === 0) {
    triggerGameOver(true);
    return;
  }

  currentBubble = {
    x: shooter.x,
    y: shooter.y,
    color: nextBubble.color,
    vx: 0,
    vy: 0,
    isShooting: false
  };
  nextBubble.color = getRandomColor(true);
}

function checkMatches(startR, startC, targetColor) {
  let matched = [];
  let queue = [{ r: startR, c: startC }];
  let visited = new Set();
  visited.add(startR + ',' + startC);

  while (queue.length > 0) {
    const curr = queue.shift();
    matched.push(curr);

    for (let n of getNeighbors(curr.r, curr.c)) {
      const key = n.r + ',' + n.c;
      if (!visited.has(key) && grid[n.r][n.c] === targetColor) {
        visited.add(key);
        queue.push(n);
      }
    }
  }

  if (matched.length >= 3) {
    playSound('pop', combo + 1);
    const centerCoord = getBubbleCoord(startR, startC);
    const earned = matched.length * 20 * (combo > 0 ? combo : 1);
    score += earned;
    addFloatingText(centerCoord.x, centerCoord.y, '+' + earned, '#fbbf24');

    matched.forEach(cell => {
      createParticles(cell.r, cell.c, grid[cell.r][cell.c]);
      grid[cell.r][cell.c] = null;
    });
    dropFloatingBubbles();
    updateScoreUI();
    return matched.length;
  }
  return 0;
}

function dropFloatingBubbles() {
  let connected = new Set();
  let queue = [];

  for (let c = 0; c < COLS_EVEN; c++) {
    if (grid[0][c]) {
      queue.push({ r: 0, c });
      connected.add('0,' + c);
    }
  }

  while (queue.length > 0) {
    const curr = queue.shift();
    for (let n of getNeighbors(curr.r, curr.c)) {
      const key = n.r + ',' + n.c;
      if (grid[n.r][n.c] && !connected.has(key)) {
        connected.add(key);
        queue.push(n);
      }
    }
  }

  let dropCount = 0;
  for (let r = 0; r < MAX_ROWS; r++) {
    const cols = (r % 2 === 1) ? COLS_ODD : COLS_EVEN;
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] && !connected.has(r + ',' + c)) {
        const coord = getBubbleCoord(r, c);
        fallingBubbles.push({
          x: coord.x,
          y: coord.y,
          color: grid[r][c],
          vx: (Math.random() - 0.5) * 4,
          vy: Math.random() * -3,
          rot: 0,
          vRot: (Math.random() - 0.5) * 0.2,
          alpha: 1
        });
        grid[r][c] = null;
        dropCount++;
      }
    }
  }
  if (dropCount > 0) {
    playSound('drop');
    const dropScore = dropCount * 60 * (combo > 0 ? combo : 1);
    score += dropScore;
    addFloatingText(canvas.width / 2, 260, '+' + dropScore + ' 掉落獎勵!', '#38bdf8');
    updateScoreUI();
  }
}

function updateScoreUI() {
  scoreEl.innerText = score;
  if (score > bestScore) {
    bestScore = score;
    bestScoreEl.innerText = bestScore;
    localStorage.setItem('pearl_cannon_best', bestScore.toString());
  }
}

function addFloatingText(x, y, text, color) {
  floatingTexts.push({ x, y, text, color, alpha: 1, scale: 1 });
}

function createParticles(r, c, color) {
  const coord = getBubbleCoord(r, c);
  for (let i = 0; i < 10; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 4 + 1.5;
    particles.push({
      x: coord.x,
      y: coord.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color: color,
      alpha: 1,
      size: Math.random() * 4 + 2
    });
  }
}

function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.alpha -= 0.035;
    if (p.alpha <= 0) particles.splice(i, 1);
  }

  for (let i = fallingBubbles.length - 1; i >= 0; i--) {
    let fb = fallingBubbles[i];
    fb.x += fb.vx;
    fb.y += fb.vy;
    fb.vy += 0.45; // 重力
    fb.rot += fb.vRot;
    if (fb.y > canvas.height + 40) {
      fallingBubbles.splice(i, 1);
    }
  }

  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    let ft = floatingTexts[i];
    ft.y -= 1.2;
    ft.alpha -= 0.02;
    if (ft.alpha <= 0) floatingTexts.splice(i, 1);
  }
}

// 預測瞄準輔助折射線
function calculateTrajectory() {
  const points = [{ x: shooter.x, y: shooter.y }];
  let currX = shooter.x;
  let currY = shooter.y;
  let vx = Math.cos(shooter.angle);
  let vy = Math.sin(shooter.angle);

  const stepSize = 4;
  let maxSteps = 240;

  while (maxSteps-- > 0) {
    currX += vx * stepSize;
    currY += vy * stepSize;

    if (currX <= BUBBLE_RADIUS) {
      currX = BUBBLE_RADIUS;
      vx *= -1;
      points.push({ x: currX, y: currY });
    } else if (currX >= canvas.width - BUBBLE_RADIUS) {
      currX = canvas.width - BUBBLE_RADIUS;
      vx *= -1;
      points.push({ x: currX, y: currY });
    }

    if (currY <= BUBBLE_RADIUS) {
      points.push({ x: currX, y: currY });
      break;
    }

    let collided = false;
    for (let r = 0; r < MAX_ROWS; r++) {
      const cols = (r % 2 === 1) ? COLS_ODD : COLS_EVEN;
      for (let c = 0; c < cols; c++) {
        if (grid[r] && grid[r][c]) {
          const coord = getBubbleCoord(r, c);
          if (Math.hypot(currX - coord.x, currY - coord.y) < BUBBLE_RADIUS * 1.85) {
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
}

function drawBubble(x, y, color, radius = BUBBLE_RADIUS, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);

  let grad = ctx.createRadialGradient(
    x - radius * 0.35, y - radius * 0.35, radius * 0.08,
    x, y, radius
  );
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.35, color);
  grad.addColorStop(0.9, '#000000');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(x - radius * 0.35, y - radius * 0.35, radius * 0.26, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fill();
  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 背景微細格網
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 38) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  // 警戒死亡線
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, DEADLINE_Y);
  ctx.lineTo(canvas.width, DEADLINE_Y);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(239, 68, 68, 0.7)';
  ctx.font = '10px sans-serif';
  ctx.fillText('DEADLINE 警戒線', 8, DEADLINE_Y - 5);

  // 繪製瞄準預測折射線
  if (currentBubble && !currentBubble.isShooting && !isGameOver) {
    const trajectory = calculateTrajectory();
    ctx.save();
    ctx.strokeStyle = currentBubble.color;
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(trajectory[0].x, trajectory[0].y);
    for (let i = 1; i < trajectory.length; i++) {
      ctx.lineTo(trajectory[i].x, trajectory[i].y);
    }
    ctx.stroke();

    const endPt = trajectory[trajectory.length - 1];
    ctx.setLineDash([]);
    ctx.fillStyle = currentBubble.color;
    ctx.beginPath();
    ctx.arc(endPt.x, endPt.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 網格泡泡
  for (let r = 0; r < MAX_ROWS; r++) {
    const cols = (r % 2 === 1) ? COLS_ODD : COLS_EVEN;
    for (let c = 0; c < cols; c++) {
      if (grid[r] && grid[r][c]) {
        const coord = getBubbleCoord(r, c);
        drawBubble(coord.x, coord.y, grid[r][c]);
      }
    }
  }

  // 掉落中的懸空泡泡
  fallingBubbles.forEach(fb => {
    drawBubble(fb.x, fb.y, fb.color, BUBBLE_RADIUS, fb.alpha);
  });

  // 發射台底座與砲管
  ctx.save();
  ctx.translate(shooter.x, shooter.y);

  // 底盤底座
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#3b82f6';
  ctx.stroke();

  // 旋轉指針
  ctx.rotate(shooter.angle);
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(15, -6);
  ctx.lineTo(46, -4);
  ctx.lineTo(54, 0);
  ctx.lineTo(46, 4);
  ctx.lineTo(15, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // 當前發射泡泡
  if (currentBubble) {
    drawBubble(currentBubble.x, currentBubble.y, currentBubble.color);
  }

  // 下一顆泡泡預覽
  if (nextBubble && !currentBubble.isShooting) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.fillText('NEXT', nextBubble.x - 14, nextBubble.y - 24);

    ctx.beginPath();
    ctx.arc(nextBubble.x, nextBubble.y, BUBBLE_RADIUS * 0.9 + 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.stroke();

    drawBubble(nextBubble.x, nextBubble.y, nextBubble.color, BUBBLE_RADIUS * 0.85);
  }

  // 爆破粒子
  particles.forEach(p => {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 浮動分數文字
  floatingTexts.forEach(ft => {
    ctx.save();
    ctx.globalAlpha = ft.alpha;
    ctx.fillStyle = ft.color;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  });
}

function update() {
  if (isGameOver) return;

  if (currentBubble && currentBubble.isShooting) {
    currentBubble.x += currentBubble.vx;
    currentBubble.y += currentBubble.vy;

    // 側壁折射
    if (currentBubble.x - BUBBLE_RADIUS <= 0) {
      currentBubble.x = BUBBLE_RADIUS;
      currentBubble.vx *= -1;
      playSound('bounce');
    } else if (currentBubble.x + BUBBLE_RADIUS >= canvas.width) {
      currentBubble.x = canvas.width - BUBBLE_RADIUS;
      currentBubble.vx *= -1;
      playSound('bounce');
    }

    // 頂部碰撞
    if (currentBubble.y - BUBBLE_RADIUS <= 0) {
      snapBubble(currentBubble);
    } else {
      let collided = false;
      for (let r = 0; r < MAX_ROWS; r++) {
        const cols = (r % 2 === 1) ? COLS_ODD : COLS_EVEN;
        for (let c = 0; c < cols; c++) {
          if (grid[r] && grid[r][c]) {
            const coord = getBubbleCoord(r, c);
            const dist = Math.hypot(currentBubble.x - coord.x, currentBubble.y - coord.y);
            if (dist < BUBBLE_RADIUS * 1.8) {
              collided = true;
              break;
            }
          }
        }
        if (collided) break;
      }
      if (collided) snapBubble(currentBubble);
    }
  }

  updateParticles();
  draw();
  requestAnimationFrame(update);
}

function aimAt(clientX, clientY) {
  if (isGameOver) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const mouseX = (clientX - rect.left) * scaleX;
  const mouseY = (clientY - rect.top) * scaleY;

  let angle = Math.atan2(mouseY - shooter.y, mouseX - shooter.x);
  if (angle > -0.18) angle = -0.18;
  if (angle < -Math.PI + 0.18) angle = -Math.PI + 0.18;
  shooter.angle = angle;
}

function shootBubble() {
  if (isGameOver || (currentBubble && currentBubble.isShooting)) return;
  const speed = 12;
  currentBubble.vx = Math.cos(shooter.angle) * speed;
  currentBubble.vy = Math.sin(shooter.angle) * speed;
  currentBubble.isShooting = true;
  playSound('shoot');
}

canvas.addEventListener('mousemove', (e) => aimAt(e.clientX, e.clientY));
canvas.addEventListener('click', (e) => {
  aimAt(e.clientX, e.clientY);
  shootBubble();
});

// 觸控支援 (滑動瞄準，抬起發射)
canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  if (e.touches.length > 0) aimAt(e.touches[0].clientX, e.touches[0].clientY);
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  shootBubble();
}, { passive: false });

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    swapBubbles();
  }
});

function triggerGameOver(isWin) {
  isGameOver = true;
  finalScoreEl.innerText = score;
  modalTitle.innerText = isWin ? 'VICTORY! 恭喜過關' : 'GAME OVER 遊戲結束';
  gameOverScreen.className = isWin ? 'modal-overlay victory' : 'modal-overlay';
  gameOverScreen.style.display = 'flex';
}

function resetGame() {
  score = 0;
  scoreEl.innerText = score;
  shotsBeforeDrop = SHOTS_PER_CEILING_DROP;
  shotsLeftEl.innerText = shotsBeforeDrop;
  isGameOver = false;
  gameOverScreen.style.display = 'none';
  particles = [];
  fallingBubbles = [];
  floatingTexts = [];
  combo = 0;
  initGrid();
  initShooter();
  update();
}

restartBtn.addEventListener('click', resetGame);
resetBtn.addEventListener('click', resetGame);
swapBtn.addEventListener('click', swapBubbles);

muteBtn.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  muteBtn.innerText = soundEnabled ? '🔊 音效: 開' : '🔇 音效: 關';
});

// 啟動
initGrid();
initShooter();
update();
</script>
</body>
</html>
`;
