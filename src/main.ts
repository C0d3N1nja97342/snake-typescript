import { SnakeGame, Direction, GameState, GRID_SIZE, CELL_SIZE } from './game';

// ===== DOM Elements =====

const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
const scoreEl = document.getElementById('score')!;
const bestEl = document.getElementById('best')!;
const speedEl = document.getElementById('speed')!;
const startBtn = document.getElementById('startBtn') as HTMLButtonElement;
const pauseBtn = document.getElementById('pauseBtn') as HTMLButtonElement;
const gameOverPanel = document.getElementById('game-over')!;
const finalScoreEl = document.getElementById('final-score')!;
const restartBtn = document.getElementById('restartBtn') as HTMLButtonElement;

// Initialize canvas size
canvas.width = GRID_SIZE * CELL_SIZE;
canvas.height = GRID_SIZE * CELL_SIZE;

const game = new SnakeGame(canvas);

// Callbacks
game.setCallbacks(
  (state) => {
    updateButtons(state);
    if (state === GameState.Over) {
      finalScoreEl.textContent = `Final Score: ${game.getState() === GameState.Over ? getScore() : 0}`;
      gameOverPanel.classList.remove('hidden');
    } else {
      gameOverPanel.classList.add('hidden');
    }
  },
  (score, best, speed) => {
    scoreEl.textContent = `Score: ${score}`;
    bestEl.textContent = `Best: ${best}`;
    speedEl.textContent = `Speed: ${speed}`;
  },
);

function getScore(): number {
  return parseInt(scoreEl.textContent?.replace('Score: ', '') ?? '0', 10);
}

function updateButtons(state: GameState): void {
  switch (state) {
    case GameState.Idle:
      startBtn.disabled = false;
      startBtn.textContent = 'Start';
      pauseBtn.disabled = true;
      break;
    case GameState.Running:
      startBtn.disabled = true;
      pauseBtn.disabled = false;
      pauseBtn.textContent = 'Pause';
      break;
    case GameState.Paused:
      startBtn.disabled = true;
      pauseBtn.disabled = false;
      pauseBtn.textContent = 'Resume';
      break;
    case GameState.Over:
      startBtn.disabled = true;
      pauseBtn.disabled = true;
      break;
  }
}

// ===== Keyboard Controls =====

const keyMap: Record<string, Direction> = {
  ArrowUp: Direction.Up,
  ArrowDown: Direction.Down,
  ArrowLeft: Direction.Left,
  ArrowRight: Direction.Right,
  w: Direction.Up,
  W: Direction.Up,
  s: Direction.Down,
  S: Direction.Down,
  a: Direction.Left,
  A: Direction.Left,
  d: Direction.Right,
  D: Direction.Right,
};

document.addEventListener('keydown', (e) => {
  const dir = keyMap[e.key];
  if (dir) {
    e.preventDefault();
    game.setDirection(dir);
  }
  if (e.key === ' ') {
    e.preventDefault();
    if (game.getState() === GameState.Running || game.getState() === GameState.Paused) {
      game.togglePause();
    }
  }
});

// ===== Mobile D-Pad =====

document.querySelectorAll<HTMLElement>('.d-btn').forEach((btn) => {
  const dir = btn.dataset.dir as Direction;
  btn.addEventListener('click', () => game.setDirection(dir));
  // Touch support: prevent double-tap zoom
  btn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    game.setDirection(dir);
  });
});

// ===== Button Events =====

startBtn.addEventListener('click', () => game.start());
pauseBtn.addEventListener('click', () => game.togglePause());
restartBtn.addEventListener('click', () => {
  gameOverPanel.classList.add('hidden');
  game.start();
});
