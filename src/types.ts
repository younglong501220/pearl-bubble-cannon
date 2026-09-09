export interface BubbleCoord {
  x: number;
  y: number;
}

export interface GridPos {
  r: number;
  c: number;
}

export interface ShooterState {
  x: number;
  y: number;
  angle: number;
}

export interface ActiveBubble {
  x: number;
  y: number;
  color: string;
  vx: number;
  vy: number;
  isShooting: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  size: number;
}

export interface FallingBubble {
  x: number;
  y: number;
  color: string;
  vx: number;
  vy: number;
  rotation: number;
  vRot: number;
  alpha: number;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
  scale: number;
}

export interface TrajectoryPoint {
  x: number;
  y: number;
}

export interface GameStats {
  score: number;
  highScore: number;
  poppedCount: number;
  droppedCount: number;
  shotsCount: number;
  combo: number;
}
