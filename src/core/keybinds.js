// Przypisanie klawiszy. Gra pyta o „kody domyślne” (KeyI, KeyC…), a tu fizyczny klawisz gracza
// jest tłumaczony na kod domyślny jego akcji. Dzięki temu cały kod gry i okien działa bez zmian.
// Zapis: localStorage 'vaeldor.keys' = { akcja: kodFizyczny }.
export const ACTIONS = [
  { id: 'use', code: 'KeyE', label: 'kb.use' },
  { id: 'attack', code: 'KeyJ', label: 'kb.attack' },
  { id: 'sheathe', code: 'KeyY', label: 'kb.sheathe' },
  { id: 'guard', code: 'KeyF', label: 'kb.guard' },
  { id: 'roll', code: 'KeyK', label: 'kb.roll' },
  { id: 'crouch', code: 'KeyZ', label: 'kb.crouch' },
  { id: 'jump', code: 'KeyX', label: 'kb.jump' },
  { id: 'skill1', code: 'KeyQ', label: 'kb.skill1' },
  { id: 'skill2', code: 'KeyR', label: 'kb.skill2' },
  { id: 'skill3', code: 'KeyG', label: 'kb.skill3' },
  { id: 'throw', code: 'KeyB', label: 'kb.throw' },
  { id: 'elem', code: 'KeyH', label: 'kb.elem' },
  { id: 'ult', code: 'KeyU', label: 'kb.ult' },
  { id: 'emotes', code: 'KeyV', label: 'kb.emotes' },
  { id: 'inv', code: 'KeyI', label: 'kb.inv' },
  { id: 'quick', code: 'Tab', label: 'kb.quick' },
  { id: 'sheet', code: 'KeyC', label: 'kb.sheet' },
  { id: 'tree', code: 'KeyP', label: 'kb.tree' },
  { id: 'map', code: 'KeyM', label: 'kb.map' },
  { id: 'cal', code: 'KeyO', label: 'kb.cal' },
];
const KEY = 'vaeldor.keys';
// systemowe i na stałe zajęte przez grę (ruch, sprint, szybkie sloty, menu): przypisanie po cichu by je zepsuło
const RESERVED = new Set(['Escape', 'Enter', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight',
  'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10']);

let binds = {};            // akcja -> kod fizyczny (tylko zmienione)
let map = new Map();       // kod fizyczny -> kod domyślny | null (zablokowany)

function rebuild() {
  map = new Map();
  const claimed = new Set();
  for (const a of ACTIONS) {
    const b = binds[a.id];
    if (b && b !== a.code) { map.set(b, a.code); claimed.add(b); }
  }
  for (const a of ACTIONS) {                       // zwolniony domyślny klawisz nie robi już nic (chyba że ktoś go przejął)
    const b = binds[a.id];
    if (b && b !== a.code && !claimed.has(a.code)) map.set(a.code, null);
  }
}
export function loadKeybinds() {
  try { binds = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { binds = {}; }
  rebuild();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(binds)); } catch { /* brak miejsca: trudno */ } }

export const translate = (code) => (map.has(code) ? map.get(code) : code);
export const keyOf = (id) => binds[id] || ACTIONS.find((a) => a.id === id).code;
export const isReserved = (code) => RESERVED.has(code);

// Przypisz klawisz; jeśli zajęty przez inną akcję, tamta dostaje poprzedni klawisz tej (zamiana). Zwraca nazwę zamienionej akcji lub null.
export function setBind(id, code) {
  const me = ACTIONS.find((a) => a.id === id), old = keyOf(id);
  const other = ACTIONS.find((a) => a.id !== id && keyOf(a.id) === code);
  if (other) binds[other.id] = old;
  binds[id] = code;
  for (const a of ACTIONS) if (binds[a.id] === a.code) delete binds[a.id];
  void me; rebuild(); save();
  return other ? other.id : null;
}
export function resetBinds() { binds = {}; rebuild(); save(); }
export function resetOne(id) { setBind(id, ACTIONS.find((a) => a.id === id).code); }

// Ładna nazwa klawisza do wyświetlenia
export function keyName(code) {
  if (!code) return '—';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
  const m = { Tab: 'Tab', Space: 'Spacja', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl', ControlRight: 'Ctrl', AltLeft: 'Alt', AltRight: 'Alt', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
  return m[code] || code;
}
