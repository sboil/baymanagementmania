import { assets } from './assetLoader.js';
import { state } from './state.js';
import { TitleScene } from './scenes/TitleScene.js';
import { CampaignScene } from './scenes/CampaignScene.js';
import { loadAllSprites } from './components/Sprites.js';
import { perf } from './components/PerfMonitor.js';

// [PLAYTEST] When true, the game boots straight into the campaign scene
// (bypassing the title menu) so gameplay can be exercised immediately. Set to
// false to restore the normal main-menu → mode-select startup flow.
const PLAYTEST_DIRECT_CAMPAIGN = false;

// ---- Fixed-timestep simulation constants ----------------------------------
// The whole game simulation advances at a stable 60 Hz. All entity/timer math
// is frame-based (pixels & frames per fixed update) — approved constants such
// as managerSpeed 3.0, technicianMoveSpeed 2.4, and vehicle speed 2.5 are the
// per-fixed-update displacement, giving 180 / 144 / 150 px/sec at this rate.
const FIXED_STEP_MS = 1000 / 60;   // one simulation step (~16.667 ms)
const MAX_FRAME_MS = 250;          // clamp a huge real-time gap (backgrounded tab)
const MAX_UPDATES_PER_FRAME = 15;  // cap catch-up steps to avoid a spiral

class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.currentScene = null;
        this.width = 1280;
        this.height = 720;

        this.init();
    }

    async init() {
        this.resize();
        window.addEventListener('resize', () => this.resize());

        // Preload the Chakra Petch interface font BEFORE the first scene renders
        // so canvas-drawn labels use it from the very first frame. A failed
        // external font request never blocks boot — it resolves to the system
        // fallback via .catch() (and the `document.fonts` guard for old engines).
        const fontReady = (document.fonts && document.fonts.load)
            ? Promise.all([
                document.fonts.load('700 16px "Chakra Petch"'),
                document.fonts.load('600 16px "Chakra Petch"'),
                document.fonts.load('500 16px "Chakra Petch"'),
              ]).catch(() => {})
            : Promise.resolve();

        // Load all assets
        await Promise.all([
            fontReady,
            assets.loadImage('title-bg', 'assets/sb-hero-shop.webp'),
            assets.loadImage('player-sprite', 'assets/pro-mechanic-sprite.webp'),
            // ---- MUSIC (understated, drum-led restrained direction) ----
            // `shop-theme` points at the 100 BPM groove loop. There is no
            // ambience/room-tone bed — the shop plays no background "white
            // noise" layer, only the music groove + semantic gameplay/SFX cues.
            assets.loadAudio('shop-theme', 'assets/audio/shop-groove-loop.mp3'),
            // High-energy EDM bed crossfaded in during a FIST BUMP event and
            // faded back out to `shop-theme` when the boost expires.
            assets.loadAudio('shop-edm', 'assets/audio/shop-theme-v4-prydz-style.mp3'),
            // ---- VEHICLE ----
            assets.loadAudio('engine-start', 'assets/audio/car-engine-start.mp3'),
            assets.loadAudio('engine-stop', 'assets/audio/car-engine-stop.mp3'),
            assets.loadAudio('vehicle-idle', 'assets/audio/vehicle-idle-loop.mp3'),
            assets.loadAudio('car-honk', 'assets/audio/car-honk-friendly.mp3'),
            // ---- MECHANICAL / service SFX (stage-appropriate variety) ----
            assets.loadAudio('air-hiss', 'assets/audio/air-hiss.mp3'),
            assets.loadAudio('wrench-zing', 'assets/audio/wrench-zing.mp3'),
            assets.loadAudio('ratchet-tighten', 'assets/audio/ratchet-tighten.mp3'),
            assets.loadAudio('fluid-pour', 'assets/audio/fluid-pour.mp3'),
            // ---- SEMANTIC GAMEPLAY CUES ----
            assets.loadAudio('customer-upset-alert', 'assets/audio/customer-upset-alert.mp3'),
            assets.loadAudio('wrong-bay-alert', 'assets/audio/wrong-bay-alert.mp3'),
            assets.loadAudio('happy-chime', 'assets/audio/happy-chime.mp3'),
            assets.loadAudio('customer-left-angry', 'assets/audio/customer-left-angry.mp3'),
            assets.loadAudio('greet-countdown-tick', 'assets/audio/greet-countdown-tick.mp3'),
            assets.loadAudio('upset-patience-warning', 'assets/audio/upset-patience-warning.mp3'),
            assets.loadAudio('grab-water-attention', 'assets/audio/grab-water-attention.mp3'),
            // ---- UI ----
            assets.loadAudio('menu-click', 'assets/audio/menu-click.mp3'),
            assets.loadAudio('footstep', 'assets/audio/footstep.mp3'),
            // All world-object pixel-art sprites for the shop scene.
            loadAllSprites()
        ]);

        // Startup scene. With PLAYTEST_DIRECT_CAMPAIGN the game jumps straight
        // into the campaign for hands-on testing; otherwise it opens on the
        // title / mode-select menu as normal.
        if (PLAYTEST_DIRECT_CAMPAIGN) {
            this.setScene('campaign', { mode: 'playtest' });
        } else {
            this.setScene('title');
        }

        // ---- Fixed-timestep loop bootstrap -----------------------------------
        // The simulation runs at a STABLE 60 Hz regardless of the render rate.
        // `_prevTs` is seeded on the FIRST rAF timestamp (in `loop`) so the very
        // first frame never produces a large catch-up burst, and `_accumulator`
        // carries leftover sub-step time between rendered frames.
        this._prevTs = null;
        this._accumulator = 0;
        requestAnimationFrame((ts) => this.loop(ts));
    }

    resize() {
        // Full-bleed canvas so the cinematic hero image and the HTML menu overlay
        // stay perfectly aligned on any aspect ratio (16:9, tablet, landscape phone).
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = window.innerWidth;
        const h = window.innerHeight;
        this.width = w;
        this.height = h;
        this.canvas.width = Math.round(w * dpr);
        this.canvas.height = Math.round(h * dpr);
        this.canvas.style.width = `${w}px`;
        this.canvas.style.height = `${h}px`;
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        // Crisp GBA-style pixel art: no smoothing anywhere, so the low-res world
        // scales up with hard nearest-neighbor edges instead of blurry filtering.
        this.ctx.imageSmoothingEnabled = false;
        this.canvas.style.imageRendering = 'pixelated';

        if (this.currentScene && this.currentScene.init) {
            this.currentScene.init(w, h);
        }
    }

    setScene(name, opts) {
        if (this.currentScene && this.currentScene.destroy) {
            this.currentScene.destroy();
        }

        if (name === 'title') {
            this.currentScene = new TitleScene((next, o) => this.setScene(next, o));
        } else if (name === 'campaign') {
            this.currentScene = new CampaignScene((next, o) => this.setScene(next, o), opts);
        }

        this.currentScene.init(this.width, this.height);
        state.currentScene = name;
    }

    // ---- Fixed-timestep game loop ------------------------------------------
    // Rendering is driven by requestAnimationFrame (variable cadence), but the
    // simulation is stepped in FIXED 60 Hz increments via an accumulator. This
    // decouples movement/timers from the display refresh rate: a slow render
    // frame simply runs several catch-up updates so real-world speed stays
    // constant. Because every entity/timer is frame-based (pixels & frames per
    // fixed update), one fixed update === one "frame" of the existing math —
    // NO delta multiplier is threaded into the entities.
    loop(ts) {
        // Seed the previous timestamp on the very first callback so the opening
        // frame's elapsed time is ~0 (no giant catch-up burst on load).
        if (this._prevTs == null) this._prevTs = ts;
        let elapsed = ts - this._prevTs;
        this._prevTs = ts;

        // Clamp a pathological gap (tab was backgrounded / GC hitch) so we never
        // try to catch up seconds of simulation in one frame.
        if (elapsed > MAX_FRAME_MS) elapsed = MAX_FRAME_MS;
        if (elapsed < 0) elapsed = 0;

        this._accumulator += elapsed;

        // Run whole 60 Hz simulation steps out of the accumulator, bounded so a
        // spike can never spiral into an unbounded update storm.
        const measuring = perf.enabled;
        const uStart = measuring ? performance.now() : 0;
        let steps = 0;
        while (this._accumulator >= FIXED_STEP_MS && steps < MAX_UPDATES_PER_FRAME) {
            this.update();
            this._accumulator -= FIXED_STEP_MS;
            steps++;
        }
        // If we hit the catch-up cap, discard the excess backlog so the sim does
        // not keep sprinting to "make up" time after a long suspension.
        if (steps >= MAX_UPDATES_PER_FRAME && this._accumulator > FIXED_STEP_MS) {
            this._accumulator = 0;
        }
        const updateMs = measuring ? (performance.now() - uStart) : 0;

        // Render interpolation factor: how far (0..1) we are between the last and
        // next fixed simulation step. VISUAL-ONLY smoothing — the authoritative
        // gameplay coordinates are the fixed-step ones; this only blends the
        // DRAWN position between them so motion is smooth on high-refresh / when
        // the render cadence and the 60 Hz sim cadence drift apart.
        this._alpha = this._accumulator / FIXED_STEP_MS;

        // Draw exactly once per rendered frame.
        const rStart = measuring ? performance.now() : 0;
        this.draw(this._alpha);
        if (measuring) {
            const renderMs = performance.now() - rStart;
            perf.record(elapsed, updateMs, renderMs, steps);
        }
        requestAnimationFrame((t) => this.loop(t));
    }

    update() {
        if (this.currentScene && this.currentScene.update) {
            this.currentScene.update();
        }
    }

    draw(alpha) {
        this.ctx.fillStyle = '#05090f';
        this.ctx.fillRect(0, 0, this.width, this.height);

        if (this.currentScene && this.currentScene.draw) {
            this.currentScene.draw(this.ctx, this.width, this.height, alpha);
        }
    }
}

try {
    new Game();
} catch (err) {
    console.error('[BOOT] Game constructor threw:', err && err.stack ? err.stack : err);
}
