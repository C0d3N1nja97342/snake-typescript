// ===== Type Definitions =====

export enum Direction {
  Up = 'UP',
  Down = 'DOWN',
  Left = 'LEFT',
  Right = 'RIGHT',
}

export interface Position {
  x: number;
  y: number;
}

export enum GameState {
  Idle = 'IDLE',
  Running = 'RUNNING',
  Paused = 'PAUSED',
  Over = 'OVER',
}

// ===== Constants =====

export const GRID_SIZE = 20; // 20x20 grid
export const CELL_SIZE = 20; // 20px per cell

const BASE_INTERVAL = 150; // Initial move interval (ms)
const MIN_INTERVAL = 60; // Fastest speed
const SPEED_STEP = 5; // Speed up after every N food items
const INTERVAL_DECREASE = 10; // Interval decrease per speed-up

// ===== Game Core =====

export class SnakeGame {
  private snake: Position[];
  private food: Position;
  private direction: Direction;
  private nextDirection: Direction;
  private state: GameState;
  private score: number;
  private bestScore: number;
  private interval: number;
  private timerId: number | null;
  private readonly ctx: CanvasRenderingContext2D;
  private onStateChange?: (state: GameState) => void;
  private onScoreChange?: (score: number, best: number, speed: number) => void;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Failed to get Canvas 2D context');
    this.ctx = ctx;
    this.snake = [];
    this.food = { x: 0, y: 0 };
    this.direction = Direction.Right;
    this.nextDirection = Direction.Right;
    this.state = GameState.Idle;
    this.score = 0;
    this.bestScore = this.loadBestScore();
    this.interval = BASE_INTERVAL;
    this.timerId = null;
    this.init();
  }

  // Initialize / reset
  private init(): void {
    const mid = Math.floor(GRID_SIZE / 2);
    this.snake = [
      { x: mid, y: mid },
      { x: mid - 1, y: mid },
      { x: mid - 2, y: mid },
    ];
    this.direction = Direction.Right;
    this.nextDirection = Direction.Right;
    this.score = 0;
    this.interval = BASE_INTERVAL;
    this.placeFood();
    this.draw();
  }

  // Register callbacks
  setCallbacks(
    onStateChange: (state: GameState) => void,
    onScoreChange: (score: number, best: number, speed: number) => void,
  ): void {
    this.onStateChange = onStateChange;
    this.onScoreChange = onScoreChange;
  }

  // Load best score from storage
  private loadBestScore(): number {
    return parseInt(localStorage.getItem('snake_best') ?? '0', 10);
  }

  private saveBestScore(): void {
    localStorage.setItem('snake_best', String(this.bestScore));
  }

  // Place food at random position (not on snake)
  private placeFood(): void {
    const occupied = new Set(this.snake.map((p) => `${p.x},${p.y}`));
    const free: Position[] = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      for (let y = 0; y < GRID_SIZE; y++) {
        if (!occupied.has(`${x},${y}`)) free.push({ x, y });
      }
    }
    if (free.length === 0) {
      // You win!
      this.gameOver();
      return;
    }
    this.food = free[Math.floor(Math.random() * free.length)];
  }

  // Set direction (180° reversal not allowed)
  setDirection(dir: Direction): void {
    const opposites: Record<Direction, Direction> = {
      [Direction.Up]: Direction.Down,
      [Direction.Down]: Direction.Up,
      [Direction.Left]: Direction.Right,
      [Direction.Right]: Direction.Left,
    };
    if (opposites[dir] === this.direction) return;
    this.nextDirection = dir;
  }

  // Start game
  start(): void {
    if (this.state === GameState.Running) return;
    if (this.state === GameState.Over || this.state === GameState.Idle) {
      this.init();
    }
    this.state = GameState.Running;
    this.onStateChange?.(this.state);
    this.onScoreChange?.(this.score, this.bestScore, this.getSpeedLevel());
    this.scheduleStep();
  }

  // Pause / resume
  togglePause(): void {
    if (this.state === GameState.Running) {
      this.state = GameState.Paused;
      this.stopStep();
    } else if (this.state === GameState.Paused) {
      this.state = GameState.Running;
      this.scheduleStep();
    }
    this.onStateChange?.(this.state);
  }

  // Get current speed level
  private getSpeedLevel(): number {
    return Math.floor((BASE_INTERVAL - this.interval) / INTERVAL_DECREASE) + 1;
  }

  // Schedule step timer
  private scheduleStep(): void {
    this.stopStep();
    this.timerId = window.setInterval(() => this.step(), this.interval);
  }

  private stopStep(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  // Single step logic
  private step(): void {
    this.direction = this.nextDirection;
    const head = { ...this.snake[0] };

    switch (this.direction) {
      case Direction.Up:
        head.y--;
        break;
      case Direction.Down:
        head.y++;
        break;
      case Direction.Left:
        head.x--;
        break;
      case Direction.Right:
        head.x++;
        break;
    }

    // Wall collision
    if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
      this.gameOver();
      return;
    }

    // Self collision
    if (this.snake.some((p) => p.x === head.x && p.y === head.y)) {
      this.gameOver();
      return;
    }

    this.snake.unshift(head);

    // Ate food
    if (head.x === this.food.x && head.y === this.food.y) {
      this.score += 10;
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        this.saveBestScore();
      }
      // Speed up
      if (this.score % (SPEED_STEP * 10) === 0 && this.interval > MIN_INTERVAL) {
        this.interval = Math.max(MIN_INTERVAL, this.interval - INTERVAL_DECREASE);
        this.scheduleStep(); // Reset timer to apply new speed
      }
      this.placeFood();
      this.onScoreChange?.(this.score, this.bestScore, this.getSpeedLevel());
    } else {
      this.snake.pop();
    }

    this.draw();
  }

  // Game over
  private gameOver(): void {
    this.state = GameState.Over;
    this.stopStep();
    this.onStateChange?.(this.state);
    this.onScoreChange?.(this.score, this.bestScore, this.getSpeedLevel());
  }

  // ===== Rendering =====

  private draw(): void {
    const { ctx } = this;
    const w = GRID_SIZE * CELL_SIZE;
    const h = GRID_SIZE * CELL_SIZE;

    // Clear screen
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, w, h);

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL_SIZE, 0);
      ctx.lineTo(i * CELL_SIZE, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * CELL_SIZE);
      ctx.lineTo(w, i * CELL_SIZE);
      ctx.stroke();
    }

    // Food
    this.drawFood();

    // Snake
    this.drawSnake();

    // Pause overlay
    if (this.state === GameState.Paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#e0e0e0';
      ctx.font = 'bold 24px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Paused', w / 2, h / 2);
    }
  }

  private drawSnake(): void {
    const { ctx, snake } = this;
    snake.forEach((seg, i) => {
      const x = seg.x * CELL_SIZE;
      const y = seg.y * CELL_SIZE;
      const ratio = 1 - i / snake.length;

      // Gradient: bright green head → dark green tail
      const r = Math.round(30 * (1 - ratio));
      const g = Math.round(220 * ratio + 80 * (1 - ratio));
      const b = Math.round(50 * (1 - ratio));

      ctx.fillStyle = `rgb(${r},${g},${b})`;
      const pad = 1;
      const radius = 4;
      this.roundRect(x + pad, y + pad, CELL_SIZE - pad * 2, CELL_SIZE - pad * 2, radius);
      ctx.fill();

      // Snake head eyes
      if (i === 0) {
        ctx.fillStyle = '#fff';
        const eyeSize = 3;
        const cx = x + CELL_SIZE / 2;
        const cy = y + CELL_SIZE / 2;
        let e1x: number, e1y: number, e2x: number, e2y: number;
        switch (this.direction) {
          case Direction.Up:
            e1x = cx - 4; e1y = cy - 3; e2x = cx + 4; e2y = cy - 3;
            break;
          case Direction.Down:
            e1x = cx - 4; e1y = cy + 3; e2x = cx + 4; e2y = cy + 3;
            break;
          case Direction.Left:
            e1x = cx - 3; e1y = cy - 4; e2x = cx - 3; e2y = cy + 4;
            break;
          case Direction.Right:
            e1x = cx + 3; e1y = cy - 4; e2x = cx + 3; e2y = cy + 4;
            break;
        }
        ctx.beginPath();
        ctx.arc(e1x!, e1y!, eyeSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(e2x!, e2y!, eyeSize, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  private drawFood(): void {
    const { ctx, food } = this;
    const x = food.x * CELL_SIZE;
    const y = food.y * CELL_SIZE;

    // Outer glow
    const glow = ctx.createRadialGradient(
      x + CELL_SIZE / 2, y + CELL_SIZE / 2, 2,
      x + CELL_SIZE / 2, y + CELL_SIZE / 2, CELL_SIZE,
    );
    glow.addColorStop(0, 'rgba(255,80,80,0.4)');
    glow.addColorStop(1, 'rgba(255,80,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - CELL_SIZE / 2, y - CELL_SIZE / 2, CELL_SIZE * 2, CELL_SIZE * 2);

    // Food body
    ctx.fillStyle = '#ff4757';
    ctx.beginPath();
    ctx.arc(x + CELL_SIZE / 2, y + CELL_SIZE / 2, CELL_SIZE / 2 - 2, 0, Math.PI * 2);
    ctx.fill();

    // Highlight
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(x + CELL_SIZE / 2 - 2, y + CELL_SIZE / 2 - 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  private roundRect(x: number, y: number, w: number, h: number, r: number): void {
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  getState(): GameState {
    return this.state;
  }
}
