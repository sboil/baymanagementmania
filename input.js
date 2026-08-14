export class InputHandler {
    constructor() {
        this.keys = {};

        // Preserve fresh keydown events until gameplay consumes them.
        // This prevents a fast keydown+keyup tap from disappearing between
        // fixed simulation updates.
        this._pressed = new Set();
        this._released = new Set();

        window.addEventListener('keydown', (e) => {
            const wasDown = !!this.keys[e.code];
            this.keys[e.code] = true;

            if (!wasDown && !e.repeat) {
                this._pressed.add(e.code);
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
            this._released.add(e.code);
        });

        window.addEventListener('blur', () => {
            for (const code of Object.keys(this.keys)) {
                this.keys[code] = false;
            }

            this._released.clear();
        });
    }

    isPressed(code) {
        return !!this.keys[code];
    }

    // A fresh keydown event was captured and has NOT yet been consumed. Stays
    // true across fixed updates until a gameplay system explicitly consumes it.
    wasPressed(code) {
        return this._pressed.has(code);
    }

    // Consume a durable fresh press exactly once. Returns true only for the
    // single caller that claims it; every later caller sees false this cycle.
    consumePressed(code) {
        if (!this._pressed.has(code)) return false;
        this._pressed.delete(code);
        return true;
    }

    // Drop a queued fresh press without acting on it (e.g. discard a stale
    // driving-era press when a vehicle first parks).
    clearPressed(code) {
        this._pressed.delete(code);
    }

    consumeReleased(code) {
        if (!this._released.has(code)) return false;
        this._released.delete(code);
        return true;
    }

    getAxis() {
        let x = 0;
        let y = 0;
        if (this.isPressed('KeyA') || this.isPressed('ArrowLeft')) x -= 1;
        if (this.isPressed('KeyD') || this.isPressed('ArrowRight')) x += 1;
        if (this.isPressed('KeyW') || this.isPressed('ArrowUp')) y -= 1;
        if (this.isPressed('KeyS') || this.isPressed('ArrowDown')) y += 1;
        
        // Normalize
        if (x !== 0 && y !== 0) {
            const mag = Math.sqrt(x * x + y * y);
            x /= mag;
            y /= mag;
        }
        
        return { x, y };
    }
}

export const input = new InputHandler();
