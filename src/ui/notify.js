// Powiadomienia Systemu „Vaeldor Online”: pergaminowe okienka w prawym górnym rogu
// (średniowieczna ramka, tylko chłodna ruda na listwie zdradza System). Zapis, wczytanie, awanse relacji, błędy.
import { t } from '../core/i18n.js';
import { play } from './sfx.js';

const MAX = 4;

export class Notify {
  constructor() {
    this.root = document.getElementById('sys-stack');
  }

  // kind: 'info' | 'good' | 'warn'
  push(text, { kind = 'info', title = null, seconds = 4 } = {}) {
    const box = document.createElement('div');
    box.className = `sys-box sys-${kind}`;
    const head = document.createElement('div');
    head.className = 'sys-head';
    head.textContent = title || t('sys.title');
    const body = document.createElement('div');
    body.className = 'sys-body';
    body.textContent = text;
    box.append(head, body);
    this.root.prepend(box);
    while (this.root.children.length > MAX) this.root.lastChild.remove();
    play(kind === 'warn' ? 'error' : 'system');
    setTimeout(() => {
      box.classList.add('sys-out');
      setTimeout(() => box.remove(), 320);
    }, seconds * 1000);
  }
}
