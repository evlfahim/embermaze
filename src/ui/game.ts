// Browser UI shell for EmberMaze: canvas rendering, HUD, start/restart.
import { generateMaze, type Maze } from '../core/maze';
import { createEmberState, type EmberState } from '../core/embers';
import { heatPressure, heatLevel, DEFAULT_THRESHOLDS } from '../core/heat';

export interface GameOptions {
  cols?: number;
  rows?: number;
  seed?: string;
}

type GameStatus = 'idle' | 'playing' | 'won' | 'lost';

function todaySeed(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export class Game {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private hud: HTMLElement;
  private maze: Maze;
  private embers: EmberState;
  private seed: string;
  private status: GameStatus = 'idle';
  private player: { x: number; y: number };
  private startTime = 0;
  private elapsed = 0;
  private raf = 0;

  constructor(root: HTMLElement, opts: GameOptions = {}) {
    this.seed = opts.seed ?? todaySeed();
    const cols = opts.cols ?? 21;
    const rows = opts.rows ?? 21;
    this.maze = generateMaze(cols, rows, this.seed);
    this.embers = createEmberState();
    this.player = { ...this.maze.start };

    root.innerHTML = `
      <div class="em-shell">
        <header class="em-header">
          <h1 class="em-title">EmberMaze</h1>
          <div class="em-seed">Daily seed <code>${this.seed}</code></div>
        </header>
        <div class="em-hud">
          <div class="em-hud-item"><span class="em-label">Status</span><span id="em-status" class="em-value">Ready</span></div>
          <div class="em-hud-item"><span class="em-label">Time</span><span id="em-time" class="em-value">0.0s</span></div>
          <div class="em-hud-item em-heat">
            <span class="em-label">Heat</span>
            <div class="em-meter"><div id="em-meter-fill" class="em-meter-fill"></div></div>
            <span id="em-heat-val" class="em-value">0%</span>
          </div>
        </div>
        <div class="em-canvas-wrap"><canvas id="em-canvas"></canvas></div>
        <div class="em-controls">
          <button id="em-start" class="em-btn" type="button">Start</button>
          <button id="em-restart" class="em-btn em-btn-secondary" type="button">Restart</button>
        </div>
        <p class="em-hint">Arrow keys / WASD to move · reach the exit before the maze closes in</p>
      </div>`;

    this.canvas = root.querySelector<HTMLCanvasElement>('#em-canvas')!;
    this.ctx = this.canvas.getContext('2d')!;
    this.hud = root;

    root.querySelector<HTMLButtonElement>('#em-start')!.addEventListener('click', () => this.start());
    root.querySelector<HTMLButtonElement>('#em-restart')!.addEventListener('click', () => this.restart());

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.render();
  }

  private resize() {
    const wrap = this.canvas.parentElement!;
    const size = Math.min(wrap.clientWidth, 560);
    const dpr = window.devicePixelRatio || 1;
    this.canvas.style.width = `${size}px`;
    this.canvas.style.height = `${size}px`;
    this.canvas.width = Math.floor(size * dpr);
    this.canvas.height = Math.floor(size * dpr);
    this.render();
  }

  start() {
    if (this.status === 'playing') return;
    this.status = 'playing';
    this.startTime = performance.now() - this.elapsed;
    this.setStatus('Playing');
    cancelAnimationFrame(this.raf);
    const loop = (t: number) => {
      if (this.status !== 'playing') return;
      this.elapsed = t - this.startTime;
      this.updateHud();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  restart() {
    cancelAnimationFrame(this.raf);
    this.maze = generateMaze(this.maze.cols, this.maze.rows, this.seed);
    this.embers = createEmberState();
    this.player = { ...this.maze.start };
    this.elapsed = 0;
    this.status = 'idle';
    this.setStatus('Ready');
    this.updateHud();
    this.render();
  }

  private setStatus(text: string) {
    const el = this.hud.querySelector('#em-status');
    if (el) el.textContent = text;
  }

  private updateHud() {
    const t = this.hud.querySelector('#em-time');
    if (t) t.textContent = `${(this.elapsed / 1000).toFixed(1)}s`;
    const total = this.maze.cols * this.maze.rows;
    const pressure = heatPressure(this.embers.lit.size, total);
    const fill = this.hud.querySelector<HTMLElement>('#em-meter-fill');
    const val = this.hud.querySelector('#em-heat-val');
    if (fill) {
      fill.style.width = `${pressure}%`;
      const lvl = heatLevel(pressure, DEFAULT_THRESHOLDS);
      fill.dataset.level = lvl;
    }
    if (val) val.textContent = `${Math.round(pressure)}%`;
  }

  private render() {
    const ctx = this.ctx;
    const dpr = window.devicePixelRatio || 1;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cell = w / this.maze.cols;
    ctx.clearRect(0, 0, w, h);

    // background
    ctx.fillStyle = '#17131a';
    ctx.fillRect(0, 0, w, h);

    // lit cells
    for (const idx of this.embers.lit) {
      const x = idx % this.maze.cols;
      const y = Math.floor(idx / this.maze.cols);
      ctx.fillStyle = 'rgba(255, 110, 40, 0.35)';
      ctx.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
    }

    // exit
    ctx.fillStyle = '#3ddc84';
    ctx.fillRect(this.maze.exit.x * cell + cell * 0.25, this.maze.exit.y * cell + cell * 0.25, cell * 0.5, cell * 0.5);

    // walls
    ctx.strokeStyle = '#e8dcc8';
    ctx.lineWidth = Math.max(1, cell * 0.08);
    ctx.beginPath();
    for (let y = 0; y < this.maze.rows; y++) {
      for (let x = 0; x < this.maze.cols; x++) {
        const idx = y * this.maze.cols + x;
        const wall = this.maze.walls[idx];
        const px = x * cell;
        const py = y * cell;
        if (wall & 1) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
        if (wall & 4) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
        if (wall & 8) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
        if (wall & 2) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
      }
    }
    ctx.stroke();

    // player
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc((this.player.x + 0.5) * cell, (this.player.y + 0.5) * cell, cell * 0.32, 0, Math.PI * 2);
    ctx.fill();

    void dpr;
  }
}
