// Emotki bohatera i reakcje otoczenia. Reakcja zależy od: rodzaju gestu (cls), charakteru obserwatora (TRAITS), jego relacji z graczem,
// pory dnia (noc = „cicho!”), miejsca (tawerna: toast i śmiech przyjmowane gorąco) i dnia (limit zmian relacji na NPC).
// Wynik: dymek z ikoną + krótka animacja (nod/hop/recoil), lekka zmiana relacji (max ±2 na NPC dziennie, ±1…−5 za jeden gest).

// Kolejność = koło emotek zgodnie z ruchem wskazówek od góry, pogrupowana kolorami tonu (złote, zielone, szare, czerwone, niebieskie obok siebie). loud = słychać z daleka (cisza nocna ich nie lubi)
export const EMOTES = [
  { id: 'wave', cls: 'greet', tone: 'friendly', icon: 'wave' },
  { id: 'touched', cls: 'touch', tone: 'friendly', icon: 'touched' },
  { id: 'toast', cls: 'toast', tone: 'friendly', icon: 'toast', loud: true },
  { id: 'laugh', cls: 'joy', tone: 'joy', icon: 'laugh', loud: true },
  { id: 'clap', cls: 'joy', tone: 'joy', icon: 'clap', loud: true },
  { id: 'cheer', cls: 'joy', tone: 'joy', icon: 'cheer', loud: true },
  { id: 'dance', cls: 'joy', tone: 'joy', icon: 'dance', loud: true },
  { id: 'shrug', cls: 'shrug', tone: 'neutral', icon: 'shrug' },
  { id: 'point', cls: 'mock', tone: 'hostile', icon: 'point' },
  { id: 'finger', cls: 'insult', tone: 'hostile', icon: 'finger' },
  { id: 'threat', cls: 'hostile', tone: 'hostile', icon: 'threat', loud: true },
  { id: 'salute', cls: 'respect', tone: 'respect', icon: 'salute' },
  { id: 'bow', cls: 'respect', tone: 'respect', icon: 'bow' },
];
export const EMOTE = Object.fromEntries(EMOTES.map((e) => [e.id, e]));

// formal = straż/urzędnik, rowdy = hulaka (bawi go wszystko), kind = życzliwy, gruff = burkliwy, shy = nieśmiały, folk = zwykły przechodzień
export const TRAITS = {
  innkeeper: 'host', smith: 'gruff', shopkeeper: 'kind', farmer: 'kind', forester: 'shy', guard: 'formal', drunk1: 'rowdy', drunk2: 'rowdy',
  beggar: 'needy', traveler: 'kind', wanderess: 'shy', nightkeeper: 'gruff', dicer1: 'rowdy', benchman: 'gruff', leaner: 'gruff', sleeper: 'sleep', bard: 'artist',
};
const ICON = { greet: 'wave', respect: 'star', joy: 'note', toast: 'toast', touch: 'heart', shrug: 'question', mock: 'anger', hostile: 'anger', insult: 'anger' };
const BASE_DELTA = { greet: 1, respect: 1, joy: 1, toast: 1, touch: 1, shrug: 0, mock: -1, hostile: -3, insult: -3 };
const R_QUIET = 72, R_LOUD = 118, MAX_TALK = 3;

const rand = (a) => a[Math.floor(Math.random() * a.length)];
const dirTo = (dx, dy) => (Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'));

export class EmoteReactions {
  constructor(deps) { this.d = deps; this.queue = []; this.dayCap = { day: -1, n: 0 }; }

  line(keys) {                   // pierwsza istniejąca rodzina kluczy key1..keyN, losowy wariant
    const { t } = this.d;
    for (const k of keys) {
      let n = 0; while (t(`${k}${n + 1}`) !== `${k}${n + 1}`) n++;
      if (n) return t(`${k}${1 + Math.floor(Math.random() * n)}`);
    }
    return null;
  }

  // Wywołaj w chwili zagrania emotki. Zwraca liczbę obserwatorów, którzy zareagują.
  trigger(id) {
    const e = EMOTE[id], d = this.d, p = d.player; if (!e) return 0;
    const world = d.worldId(), tav = world.startsWith('tavern'), hour = d.hour();
    const R = e.loud ? R_LOUD : R_QUIET;
    const obs = [];
    for (const n of d.npcs) {
      if (!n.present || n.mapId !== world || n.talking || (n.emoCd || 0) > 0) continue;
      const dist = Math.hypot(n.x - p.x, n.y - p.y);
      if (dist > R) continue;
      if (n.slot && n.slot.anim === 'sleep') continue;
      obs.push({ ref: n, id: n.id, trait: TRAITS[n.id] || 'folk', dist, named: true });
    }
    if (world === 'hollowmere') for (const w of d.crowd.walkers) {
      if ((w.emoCd || 0) > 0 || w.alpha < 1) continue;
      const dist = Math.hypot(w.x - p.x, w.y - p.y);
      if (dist <= R * 0.85) obs.push({ ref: w, id: 'w' + w.id, trait: 'folk', dist, named: false });
    }
    obs.sort((a, b) => a.dist - b.dist);
    let talk = 0, count = 0;
    const night = !tav && (hour >= 22 || hour < 5);
    obs.slice(0, 7).forEach((o, i) => {
      const r = this.decide(e, o, { tav, night, hour });
      const speak = r.say && talk < MAX_TALK; if (speak) talk++;
      this.queue.push({ t: 0.35 + i * 0.28 + Math.random() * 0.3, o, r, speak, e });
      count++;
    });
    const fl = d.fauna && d.fauna.react ? d.fauna.react(e, p, d.bubbles, d.t) : 0;
    return count + fl;
  }

  decide(e, o, c) {
    const st = o.named ? this.d.relState(o.id) : null, rel = st ? st.rel : 0;
    const cls = e.cls, tr = o.trait;
    let mood = 'warm', say = true, anim = 'nod';
    const friendly = rel >= 30, sour = rel < -9;
    if (tr === 'sleep') { mood = 'sleepy'; say = cls === 'hostile'; }
    else if (cls === 'hostile' || cls === 'insult') { mood = tr === 'rowdy' && rel >= 0 ? 'warm' : 'hostile'; anim = mood === 'hostile' ? 'recoil' : 'hop'; }
    else if (cls === 'mock') { mood = tr === 'rowdy' ? 'warm' : 'cool'; anim = 'nod'; }
    else if (cls === 'shrug') { mood = 'cool'; say = Math.random() < 0.55; }
    else if (c.night && e.loud && tr !== 'rowdy') { mood = 'sleepy'; anim = 'recoil'; }
    else if (sour) { mood = 'cool'; anim = 'nod'; say = Math.random() < 0.7; }
    else if (cls === 'joy') {
      if (tr === 'formal') mood = 'cool'; else if (tr === 'rowdy' || c.tav || friendly) { mood = 'warm'; anim = 'hop'; } else { mood = Math.random() < 0.6 ? 'warm' : 'cool'; }
    } else if (cls === 'toast') { if (c.tav) { mood = 'warm'; anim = 'hop'; } else { mood = 'cool'; say = Math.random() < 0.6; } }
    else if (cls === 'respect') { anim = 'nod'; if (tr === 'rowdy') mood = 'cool'; }
    else if (cls === 'touch') { mood = rel >= -9 ? 'warm' : 'cool'; }
    else if (cls === 'greet') { say = o.named || Math.random() < 0.6; }
    // zmiana relacji (tylko nazwani); limit dzienny ±2 na NPC, łącznie max 10 plusów dziennie
    let delta = 0;
    if (st && (mood === 'warm' || mood === 'hostile' || (mood === 'cool' && BASE_DELTA[cls] < 0))) {
      delta = BASE_DELTA[cls];
      if (cls === 'respect' && tr === 'formal') delta = 2;
      if ((cls === 'hostile' || cls === 'insult') && tr === 'formal') delta = -5;
      if (mood === 'warm' && friendly) delta += 0; 
      if (cls === 'joy' && tr === 'formal') delta = 0;
    }
    if (!st) delta = 0;
    const icon = mood === 'hostile' ? 'anger' : mood === 'sleepy' ? 'sweat' : mood === 'cool' ? (cls === 'shrug' ? 'question' : 'sweat') : ICON[cls];
    return { mood, say, anim, delta, icon, cls, trait: tr };
  }

  apply(item) {
    const d = this.d, { o, r, e } = item, ref = o.ref;
    ref.emoCd = 7;
    const p = d.player, dx = p.x - ref.x, dy = p.y - ref.y;
    if (r.mood !== 'sleepy' || r.say) ref.facing = dirTo(dx, dy);
    ref.react = { t: r.anim === 'hop' ? 0.9 : r.anim === 'recoil' ? 0.6 : 0.7, d: r.anim === 'hop' ? 0.9 : r.anim === 'recoil' ? 0.6 : 0.7, kind: r.anim, dx: Math.sign(ref.x - p.x) };
    if (o.named === false) { ref.wait = Math.max(ref.wait || 0, 2.8); ref.anim = 'idle'; }
    if (r.delta && o.named) {
      const st = d.relState(o.id), day = d.day();
      st.daily = st.daily || {};
      const E = st.daily.emo && st.daily.emo.day === day ? st.daily.emo : (st.daily.emo = { day, up: 0, down: 0 });
      const ok = r.delta > 0 ? E.up < 2 : E.down < 2;
      if (this.dayCap.day !== day) this.dayCap = { day, n: 0 };
      if (ok && (r.delta < 0 || this.dayCap.n < 10)) {
        if (r.delta > 0) { E.up++; this.dayCap.n++; } else E.down++;
        d.relChange(st, r.delta);
      }
    }
    if (item.speak) {
      const id = o.id, tr = r.trait, key = `${r.cls}.${r.mood}`;
      const txt = this.line([`react.${id}.${key}.`, `react.${tr}.${key}.`, `react.${key}.`]);
      if (txt) d.bubbles.show(ref, txt, 3.4, r.icon);
    } else if (r.icon) d.bubbles.show(ref, '', 2.2, r.icon);
  }

  update(dt) {
    for (const q of this.queue) q.t -= dt;
    for (const q of this.queue.filter((x) => x.t <= 0)) this.apply(q);
    this.queue = this.queue.filter((x) => x.t > 0);
  }
}

// Przesunięcie rysowania reagującego obiektu: {x, y} w pikselach (nod = ukłon głową, hop = podskok, recoil = krok w tył)
export function reactOffset(ref, dt) {
  const r = ref.react; if (!r) return null;
  r.t -= dt; if (r.t <= 0) { ref.react = null; return null; }
  const p = 1 - r.t / r.d;
  if (r.kind === 'hop') return { x: 0, y: -Math.round(Math.abs(Math.sin(p * Math.PI * 2)) * 2.2) };
  if (r.kind === 'recoil') return { x: Math.round(r.dx * Math.sin(p * Math.PI) * 2.2), y: 0 };
  return { x: 0, y: Math.round(Math.sin(p * Math.PI) * 1.2) };
}
