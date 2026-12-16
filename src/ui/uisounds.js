// Dźwięki interfejsu z prawdziwych nagrań: drewno, monety i księga (Kenney „Impact Sounds” i „RPG Audio”, CC0, assets/audio/ui/).
// Każdy przyjmuje (c, out, t); za każdym razem inne nagranie i lekko inna wysokość, żeby klikanie nie męczyło.
const wood = (n) => [0, 1, 2, 3, 4].map((i) => `impactWood_${n}_00${i}`);
const FILES = {
  light: wood('light'), medium: wood('medium'), heavy: wood('heavy'),
  coins: ['coin_drop.mp3'], bookOpen: ['bookOpen'], bookClose: ['bookClose'], page: ['bookFlip2', 'bookFlip3'],
};
const bank = {};
let loading = null;
export function loadUi(c) {
  return loading || (loading = Promise.all(Object.entries(FILES).flatMap(([k, names]) => names.map(async (name, n) => {
    const data = await (await fetch(new URL(`../../assets/audio/ui/${name.includes('.') ? name : name + '.wav'}`, import.meta.url))).arrayBuffer();
    (bank[k] || (bank[k] = []))[n] = await c.decodeAudioData(data);
  }))));
}
const vary = (p = 0.08) => 1 - p + Math.random() * p * 2;
const prev = {};
function hit(c, out, t, kind, peak, rate = 1) {
  const list = bank[kind]; if (!list) { loadUi(c).catch(() => {}); return; }
  let i = Math.floor(Math.random() * list.length); if (list.length > 1 && i === prev[kind]) i = (i + 1) % list.length; prev[kind] = i;   // nigdy dwa razy to samo pod rząd
  const s = c.createBufferSource(), g = c.createGain();
  s.buffer = list[i]; s.playbackRate.value = rate * vary(0.03); g.gain.value = peak; s.connect(g).connect(out); s.start(t);
}
// przy szybkim przewijaniu nowy stuk wycisza poprzedni, żeby nie robił się terkot
const last = new WeakMap();
function choke(c, out, t) {
  const old = last.get(c); if (old) old.gain.setTargetAtTime(0.0001, t, 0.015);
  const g = c.createGain(); g.connect(out); last.set(c, g); return g;
}

// Monety: nagranie wybrane przez Anthony'ego, bez żadnych filtrów i przeróbek
function raw(c, out, t, kind, peak) {
  const list = bank[kind]; if (!list) { loadUi(c).catch(() => {}); return; }
  const s = c.createBufferSource(), g = c.createGain();
  s.buffer = list[0]; g.gain.value = peak; s.connect(g).connect(out); s.start(t, 0.09);   // 0.09 s to cisza na początku pliku
}

export const UI_SOUNDS = {
  tick: (c, o, t) => hit(c, choke(c, o, t), t, 'light', 0.14),
  select: (c, o, t) => hit(c, o, t, 'medium', 0.28),
  text: (c, o, t) => hit(c, o, t, 'light', 0.025, 1.5),
  error: (c, o, t) => { hit(c, o, t, 'heavy', 0.26, 0.9); hit(c, o, t + 0.13, 'heavy', 0.22, 0.8); },
  coin: (c, o, t) => raw(c, choke(c, o, t), t, 'coins', 1.4),
  open: (c, o, t) => { hit(c, o, t, 'bookOpen', 0.3); hit(c, o, t + 0.09, 'page', 0.12); },
  close: (c, o, t) => hit(c, o, t, 'bookClose', 0.3),
};
