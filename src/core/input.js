// Klawiatura i mysz. Rozróżnia "trzymany" i "wciśnięty w tej klatce".
import { translate } from './keybinds.js';

export class Input {
  constructor(canvas) {
    this.down = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, down: false, clicked: false };

    this.capture = null;          // tryb przypisywania klawisza: funkcja (kodFizyczny) => void, zjada klawisz
    this.held = new Map();        // kod fizyczny -> kod przetłumaczony (żeby puścić ten sam, nawet gdy zmieniono przypisanie)
    this.downAt = {}; this.heldFor = {};      // czas naciśnięcia z samych zdarzeń: krótkie kliknięcie od przytrzymania także przy wolnych klatkach
    window.addEventListener('keydown', (e) => {
      const raw = e.code;
      if (['F3', 'F4', 'F5', 'F6', 'F7', 'F9', 'F10', 'Space', 'Tab'].includes(raw) || raw.startsWith('Arrow')) e.preventDefault();
      if (this.capture) { if (!e.repeat) this.capture(raw); return; }
      const k = translate(raw);
      if (!k) return;
      this.held.set(raw, k);
      if (!this.down.has(k)) { this.pressed.add(k); this.downAt[k] = e.timeStamp; }
      this.down.add(k);
    });
    window.addEventListener('keyup', (e) => { const k = this.held.get(e.code) || e.code; this.held.delete(e.code); this.down.delete(k); this.heldFor[k] = e.timeStamp - this.downAt[k]; });
    window.addEventListener('blur', () => { this.down.clear(); this.held.clear(); });

    canvas.addEventListener('mousemove', (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });
    canvas.addEventListener('mousedown', () => {
      this.mouse.down = true;
      this.mouse.clicked = true;
    });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  isDown(...codes) { return codes.some((c) => this.down.has(c)); }
  wasPressed(...codes) { return codes.some((c) => this.pressed.has(c)); }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
