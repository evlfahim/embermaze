// Browser UI shell for EmberMaze: canvas rendering, HUD, input, start/restart.
import { generateMaze, canMove, neighbor, type Maze } from '../core/maze';
import { createEmberState, spawnEmber, spreadEmbers, type EmberState } from '../core/embers';
import { heatPressure, heatLevel, DEFAULT_THRESHOLDS } from '../core/heat';
import { createRng } from '../core/rng';
import { scoreRun, formatTime } from '../core/score';
import { findPath } from '../core/pathfinding';

export interface GameOptions {
  cols?: number;
  rows?: number;
  seed?: string;
}

type GameStatus = 'idle' | 'playing' | 'won' | 'lost';
type Dir = 'N' | 'E' | 'S' | 'W';

const EMBER_TICK_MS = 650;
const STORAGE_KEY = 'embermaze:best:v1';

function todaySeed(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function shiftSeed(seed: string, days: number): string {
  const d = new Date(`${seed}T00:00:00`);
  if (isNaN(d.getTime())) return todaySeed();
  d.setDate(d.getDate() + days);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function loadBests(): Record<string, { timeMs: number; score: number }> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, { timeMs: number; score: number }>) : {};
  } catch {
    return {};
  }
}

function saveBests(bests: Record<string, { timeMs: number; score: number }>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bests));
  } catch { /* storage unavailable */ }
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
  private emberRng: () => number;
  private lastEmberTick = 0;
  private keyHandler = (e: KeyboardEvent) => this.onKey(e);
  private touchStart: { x: number; y: number } | null = null;
  private touchStartHandler = (e: TouchEvent) => this.onTouchStart(e);
  private touchEndHandler = (e: TouchEvent) => this.onTouchEnd(e);
  private resizeHandler = () => this.resize();
  private lastScore = 0;
  private lastWon = false;
  private suggestedPath: Array<{ x: number; y: number }> = [];
  private reroute = false;

  constructor(root: HTMLElement, opts: GameOptions = {}) {
    this.seed = opts.seed ?? todaySeed();
    const cols = opts.cols ?? 21;
    const rows = opts.rows ?? 21;
    this.maze = generateMaze(cols, rows, this.seed);
    this.embers = createEmberState();
    this.player = { ...this.maze.start };
    this.emberRng = createRng(`${this.seed}-embers`);

    root.innerHTML = `
      <div class="em-shell">
        <header class="em-header">
          <h1 class="em-title">EmberMaze</h1>
          <div class="em-seed-row">
            <button id="em-prev" class="em-btn em-btn-secondary em-btn-sm" type="button" aria-label="Previous day">‹</button>
            <div class="em-seed">Daily seed <code>${this.seed}</code></div>
            <button id="em-next" class="em-btn em-btn-secondary em-btn-sm" type="button" aria-label="Next day">›</button>
          </div>
          <input id="em-seed-input" class="em-seed-input" type="text" maxlength="32" placeholder="custom seed" aria-label="Custom seed" />
        </header>
        <div class="em-hud">
          <div class="em-hud-item"><span class="em-label">Status</span><span id="em-status" class="em-value">Ready</span></div>
          <div class="em-hud-item"><span class="em-label">Time</span><span id="em-time" class="em-value">0.0s</span></div>
          <div class="em-hud-item"><span class="em-label">Score</span><span id="em-score" class="em-value">—</span></div>
          <div class="em-hud-item em-reroute"><span class="em-label">Route</span><span id="em-reroute" class="em-value">—</span></div>
          <div class="em-hud-item em-heat">
            <span class="em-label">Heat</span>
            <div class="em-meter"><div id="em-meter-fill" class="em-meter-fill"></div></div>
            <span id="em-heat-val" class="em-value">0%</span>
            <span id="em-heat-level" class="em-heat-level">calm</span>
          </div>
        </div>
        <div class="em-canvas-wrap"><canvas id="em-canvas"></canvas><div id="em-overlay" class="em-overlay" hidden></div></div>
        <div class="em-dpad" aria-label="Movement pad">
          <button class="em-dpad-btn em-dpad-up" data-dir="N" type="button" aria-label="Up">▲</button>
          <button class="em-dpad-btn em-dpad-left" data-dir="W" type="button" aria-label="Left">◀</button>
          <button class="em-dpad-btn em-dpad-right" data-dir="E" type="button" aria-label="Right">▶</button>
          <button class="em-dpad-btn em-dpad-down" data-dir="S" type="button" aria-label="Down">▼</button>
        </div>
        <div class="em-controls">
          <button id="em-start" class="em-btn" type="button">Start</button>
          <button id="em-restart" class="em-btn em-btn-secondary" type="button">Restart</button>
        </div>
        <div id="em-summary" class="em-summary" hidden></div>
        <p class="em-hint">Arrow keys / WASD to move · swipe or use the pad · reach the exit before the maze closes in</p>
      </div>`;

        this.canvas = root.querySelector<HTMLCanvasElement>('#em-canvas')!;
        this.ctx = this.canvas.getContext('2d')!;
        this.hud = root;

        root.querySelector<HTMLButtonElement>('#em-start')!.addEventListener('click', () => this.start());
        root.querySelector<HTMLButtonElement>('#em-restart')!.addEventListener('click', () => this.restart());
        root.querySelector<HTMLButtonElement>('#em-prev')!.addEventListener('click', () => this.setSeed(shiftSeed(this.seed, -1)));
        root.querySelector<HTMLButtonElement>('#em-next')!.addEventListener('click', () => this.setSeed(shiftSeed(this.seed, 1)));
        const seedInput = root.querySelector<HTMLInputElement>('#em-seed-input')!;
        seedInput.addEventListener('change', () => {
          const v = seedInput.value.trim();
          if (v && v !== this.seed) this.setSeed(v);
          seedInput.value = '';
        });
        root.querySelectorAll<HTMLButtonElement>('.em-dpad-btn').forEach((btn) => {
          btn.addEventListener('click', () => this.move(btn.dataset.dir as Dir));
        });

        window.addEventListener('keydown', this.keyHandler);
        this.canvas.addEventListener('touchstart', this.touchStartHandler, { passive: false });
        this.canvas.addEventListener('touchend', this.touchEndHandler, { passive: false });

        this.resize();
        window.addEventListener('resize', this.resizeHandler);
        this.render();
        this.updateHud();
        this.renderSummary();
      }

  destroy() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.keyHandler);
    window.removeEventListener('resize', this.resizeHandler);
    this.canvas.removeEventListener('touchstart', this.touchStartHandler);
    this.canvas.removeEventListener('touchend', this.touchEndHandler);
  }

  private setSeed(seed: string) {
    cancelAnimationFrame(this.raf);
    this.seed = seed;
    this.maze = generateMaze(this.maze.cols, this.maze.rows, this.seed);
    this.embers = createEmberState();
    this.player = { ...this.maze.start };
    this.elapsed = 0;
    this.emberRng = createRng(`${this.seed}-embers`);
    this.status = 'idle';
    this.lastScore = 0;
    this.lastWon = false;
    this.suggestedPath = [];
    this.reroute = false;
    const code = this.hud.querySelector('.em-seed code');
    if (code) code.textContent = this.seed;
    this.setStatus('Ready');
    this.updateHud();
    this.render();
    this.renderSummary();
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
    if (this.status === 'won' || this.status === 'lost') this.resetRun();
    this.status = 'playing';
    this.startTime = performance.now() - this.elapsed;
    this.lastEmberTick = performance.now();
    this.setStatus('Playing');
    cancelAnimationFrame(this.raf);
    const loop = (t: number) => {
      if (this.status !== 'playing') return;
      this.elapsed = t - this.startTime;
      this.tickEmbers(t);
      this.updateHud();
      this.render();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  restart() {
    cancelAnimationFrame(this.raf);
    this.resetRun();
    this.status = 'idle';
    this.setStatus('Ready');
    this.updateHud();
    this.render();
    this.renderSummary();
  }

  private resetRun() {
    this.maze = generateMaze(this.maze.cols, this.maze.rows, this.seed);
    this.embers = createEmberState();
    this.player = { ...this.maze.start };
    this.elapsed = 0;
    this.emberRng = createRng(`${this.seed}-embers`);
    this.lastScore = 0;
    this.lastWon = false;
    this.suggestedPath = [];
    this.reroute = false;
  }

  private tickEmbers(now: number) {
    if (now - this.lastEmberTick < EMBER_TICK_MS) return;
    this.lastEmberTick = now;
    spawnEmber(this.maze, this.embers, this.emberRng);
    spreadEmbers(this.maze, this.embers, this.emberRng);
    const total = this.maze.cols * this.maze.rows;
    const pressure = heatPressure(this.embers.lit.size, total);
    if (pressure >= DEFAULT_THRESHOLDS.max) {
      this.finishRun(false, 'Lost — maze closed in');
      return;
    }
    if (this.embers.lit.has(this.player.y * this.maze.cols + this.player.x)) {
      this.finishRun(false, 'Lost — caught by embers');
    }
  }

  private finishRun(won: boolean, text: string) {
    this.status = won ? 'won' : 'lost';
    this.lastWon = won;
    const total = this.maze.cols * this.maze.rows;
    const heat = heatPressure(this.embers.lit.size, total);
    this.lastScore = scoreRun({ won, timeMs: this.elapsed, heat });
    this.setStatus(text);
    this.updateHud();
    this.recordBest();
    this.renderSummary();
    cancelAnimationFrame(this.raf);
  }

  private recordBest() {
    if (!this.lastWon) return;
    const bests = loadBests();
    const prev = bests[this.seed];
    if (!prev || this.elapsed < prev.timeMs) {
      bests[this.seed] = { timeMs: this.elapsed, score: this.lastScore };
      saveBests(bests);
    }
  }

  private onKey(e: KeyboardEvent) {
    const map: Record<string, Dir> = {
      ArrowUp: 'N', KeyW: 'N',
      ArrowRight: 'E', KeyD: 'E',
      ArrowDown: 'S', KeyS: 'S',
      ArrowLeft: 'W', KeyA: 'W',
    };
    const dir = map[e.code];
    if (!dir) return;
    e.preventDefault();
    if (this.status === 'idle') this.start();
    this.move(dir);
  }

  private onTouchStart(e: TouchEvent) {
    e.preventDefault();
    const t = e.changedTouches[0];
    this.touchStart = { x: t.clientX, y: t.clientY };
  }

  private onTouchEnd(e: TouchEvent) {
    e.preventDefault();
    if (!this.touchStart) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - this.touchStart.x;
    const dy = t.clientY - this.touchStart.y;
    this.touchStart = null;
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
    const dir: Dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : (dy > 0 ? 'S' : 'N');
    if (this.status === 'idle') this.start();
    this.move(dir);
  }

  private move(dir: Dir) {
    if (this.status !== 'playing') return;
    if (!canMove(this.maze, this.player.x, this.player.y, dir)) return;
    const next = neighbor(this.maze, this.player.x, this.player.y, dir);
    if (!next) return;
    this.player = next;
    if (this.player.x === this.maze.exit.x && this.player.y === this.maze.exit.y) {
      this.finishRun(true, 'Won!');
    }
    this.updateHud();
    this.render();
  }

  private setStatus(text: string) {
    const el = this.hud.querySelector('#em-status');
    if (el) el.textContent = text;
  }

  private updateReroute() {
    const exit = this.maze.exit;
    const lit = this.embers.lit;
    const path = findPath(this.maze, this.player, exit, (x, y) => {
      const idx = y * this.maze.cols + x;
      return lit.has(idx) && !(x === exit.x && y === exit.y);
    });
    this.suggestedPath = path ?? [];
    this.reroute = path === null;
    const el = this.hud.querySelector<HTMLElement>('#em-reroute');
    if (el) {
      el.textContent = this.status === 'playing' ? (this.reroute ? 'Reroute!' : `${this.suggestedPath.length - 1} steps`) : '—';
      el.dataset.state = this.reroute ? 'blocked' : 'clear';
    }
  }

  private updateHud() {
    this.updateReroute();
    const t = this.hud.querySelector('#em-time');
    if (t) t.textContent = formatTime(this.elapsed);
    const s = this.hud.querySelector('#em-score');
    if (s) s.textContent = this.status === 'won' || this.status === 'lost' ? String(this.lastScore) : '—';
    const total = this.maze.cols * this.maze.rows;
    const pressure = heatPressure(this.embers.lit.size, total);
    const fill = this.hud.querySelector<HTMLElement>('#em-meter-fill');
    const val = this.hud.querySelector('#em-heat-val');
    const lvl = heatLevel(pressure, DEFAULT_THRESHOLDS);
    if (fill) {
      fill.style.width = `${pressure}%`;
      fill.dataset.level = lvl;
    }
    if (val) val.textContent = `${Math.round(pressure)}%`;
    const lvlEl = this.hud.querySelector<HTMLElement>('#em-heat-level');
    if (lvlEl) {
      lvlEl.textContent = lvl;
      lvlEl.dataset.level = lvl;
    }
    this.renderOverlay();
  }

  private renderOverlay() {
    const el = this.hud.querySelector<HTMLElement>('#em-overlay');
    if (!el) return;
    if (this.status === 'won') {
      el.hidden = false;
      el.dataset.state = 'won';
      el.innerHTML = `<div class="em-overlay-title">Victory</div><div class="em-overlay-sub">${formatTime(this.elapsed)} · score ${this.lastScore}</div>`;
    } else if (this.status === 'lost') {
      el.hidden = false;
      el.dataset.state = 'lost';
      el.innerHTML = `<div class="em-overlay-title">Run over</div><div class="em-overlay-sub">${formatTime(this.elapsed)} · score ${this.lastScore}</div>`;
    } else {
      el.hidden = true;
      el.innerHTML = '';
    }
  }

  private renderSummary() {
    const el = this.hud.querySelector<HTMLElement>('#em-summary');
    if (!el) return;
    const bests = loadBests();
    const best = bests[this.seed];
    const parts: string[] = [];
    if (this.status === 'won' || this.status === 'lost') {
      parts.push(`<div class="em-summary-line"><strong>${this.lastWon ? 'Victory' : 'Run over'}</strong> · ${formatTime(this.elapsed)} · score <strong>${this.lastScore}</strong></div>`);
    }
    if (best) {
      parts.push(`<div class="em-summary-line em-summary-best">Best for ${this.seed}: ${formatTime(best.timeMs)} · score ${best.score}</div>`);
    } else {
      parts.push(`<div class="em-summary-line em-summary-best">No best time yet for ${this.seed}</div>`);
    }
    el.innerHTML = parts.join('');
    el.hidden = false;
  }

  private render() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cell = w / this.maze.cols;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#17131a';
    ctx.fillRect(0, 0, w, h);

    for (const idx of this.embers.lit) {
      const x = idx % this.maze.cols;
      const y = Math.floor(idx / this.maze.cols);
      ctx.fillStyle = 'rgba(255, 110, 40, 0.35)';
      ctx.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
    }

    ctx.fillStyle = '#3ddc84';
    ctx.fillRect(this.maze.exit.x * cell + cell * 0.25, this.maze.exit.y * cell + cell * 0.25, cell * 0.5, cell * 0.5);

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

    if (this.suggestedPath.length > 1 && this.status === 'playing') {
      ctx.fillStyle = this.reroute ? 'rgba(255, 90, 60, 0.9)' : 'rgba(120, 220, 255, 0.55)';
      for (const p of this.suggestedPath) {
        if (p.x === this.player.x && p.y === this.player.y) continue;
        ctx.beginPath();
        ctx.arc((p.x + 0.5) * cell, (p.y + 0.5) * cell, Math.max(1.5, cell * 0.09), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc((this.player.x + 0.5) * cell, (this.player.y + 0.5) * cell, cell * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }
}
