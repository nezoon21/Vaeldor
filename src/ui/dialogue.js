// Rozmowa z NPC na tematy (dokument świata: „rozmowy na tematy”, relacje −100..100).
// Okno w HTML z ramką z pixel artu (assets/ui, tools/art/ui.py), animacje w style.css.
// Klawisze: W/S lub strzałki wybór, E/Enter/Spacja dalej (w trakcie pisania: pokaż całość), 1–9 temat, Esc koniec.
import { t } from '../core/i18n.js';
import { levelOf, levelByKey, npcState, changeRelation, LEVELS } from '../world/relations.js';
import { play } from './sfx.js';

const CHARS_PER_SECOND = 55;     // tempo „pisania” tekstu
// Pikselowa kłódka 9x11 (zamknięta i pęknięta), rysowana raz do data-URL
const LOCK_MAP = {
  closed: ['..GGGGG..', '.GG...GG.', '.G.....G.', '.G.....G.', '.G.....G.', 'DDDDDDDDD', 'DBBBBBBBD', 'DBBBKBBBD', 'DBBBKBBBD', 'DBBBBBBBD', 'DDDDDDDDD'],
  broken: ['..GGGG...', '.GG..GG..', '.G....G.G', '.G.....GG', '.G.......', 'DDDDD.DDD', 'DBBBB.BBD', 'DBBBKBBBD', 'DBBBKBBBD', 'DBBBBBBBD', 'DDDDDDDDD'],
};
const LOCK_COL = { G: '#d9a43a', D: '#2a1a10', B: '#7a5428', K: '#1a0e08' };
const lockUrl = {};
function lockImage(kind) {
  if (lockUrl[kind]) return lockUrl[kind];
  const c = document.createElement('canvas'); c.width = 9; c.height = 11;
  const g = c.getContext('2d');
  LOCK_MAP[kind].forEach((row, y) => [...row].forEach((ch, x) => { if (LOCK_COL[ch]) { g.fillStyle = LOCK_COL[ch]; g.fillRect(x, y, 1, 1); } }));
  return (lockUrl[kind] = c.toDataURL());
}

const DAILY_CAP = 3;             // maks. przyrost relacji z jednego NPC na dzień
const CATS = ['talk', 'svc', 'gossip', 'personal'];
const GOSSIP = ['gossip', 'crowns', 'town', 'nations', 'night', 'posters', 'odo', 'reva', 'dog', 'map', 'shopinfo', 'season', 'house', 'cell'];
const PERSONAL = ['who', 'found', 'past', 'husband', 'sons', 'light', 'voices', 'medallion', 'how', 'song', 'legend'];
function catOf(tp) {
  if (tp.cat) return tp.cat;
  if (tp.action === 'weather') return 'talk';
  if (tp.action) return 'svc';
  if (PERSONAL.includes(tp.id)) return 'personal';
  if (GOSSIP.includes(tp.id)) return 'gossip';
  return 'talk';
}
const REL_COLORS = ['#8a2030', '#a0522d', '#b8892e', '#8a9a34', '#4f8a3a', '#2e7a76'];
const $ = (id) => document.getElementById(id);

// Ponowne odpalenie animacji CSS na elemencie
function replay(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

export class Dialogue {
  constructor() {
    this.el = $('dialogue');
    this.portrait = $('dlg-portrait');
    this.open = false;
    this.npc = null;
    this.mode = 'lines';     // 'lines' (czyta tekst) albo 'menu' (wybór tematu)
    this.lines = [];
    this.lineIndex = 0;
    this.shown = 0;          // ile znaków bieżącej linii już widać
    this.cursor = 0;
    this.notes = [];         // „relacja +2” itp.
    this.levelUp = false;
    this.hideTimer = null;
    this.clickNext = false;
    this.typeSound = 0;
    $('dlg-seal').addEventListener('click', () => { if (this.open) this.close(); });
    // Myszka: najechanie wybiera temat, klik wybiera; klik w tekst = dalej
    const menu = $('dlg-menu');
    menu.addEventListener('mousemove', (e) => {
      const li = e.target.closest('li');
      if (!li || !this.open || (this.mode !== 'menu' && this.mode !== 'ask')) return;
      const i = [...menu.children].indexOf(li);
      if (i >= 0 && i !== this.cursor) { this.cursor = i; this.markCursor(); play('tick'); }
    });
    menu.addEventListener('click', (e) => {
      const li = e.target.closest('li');
      if (li && this.open && this.mode === 'menu') { this.cursor = [...menu.children].indexOf(li); this.choose(this.cursor); }
      else if (li && this.open && this.mode === 'ask') this.pick([...menu.children].indexOf(li));
    });
    this.el.addEventListener('click', (e) => {
      if (this.open && (this.mode === 'lines' || this.mode === 'ask') && !e.target.closest('#dlg-menu')) this.clickNext = true;
    });
  }

  // Krótka scena bez relacji (np. wartownik przy bramie): to samo okno co rozmowy z NPC.
  // who = { name, title, portrait() }, options = [[tekst, fn]], onClose gdy gracz zamknie okno.
  ask(who, line, options, onClose) {
    const fresh = !this.open;
    this.npc = { def: {}, portrait: who.portrait };
    this.scene = { options, onClose };
    this.mode = 'ask'; this.askText = line; this.shown = 0; this.cursor = 0; this.open = true;
    clearTimeout(this.hideTimer);
    this.el.classList.remove('hidden', 'closing');
    $('dlg-name').textContent = who.name; $('dlg-title').textContent = who.title;
    $('dlg-relrow').classList.add('hidden');
    $('dlg-menu').classList.add('hidden'); $('dlg-more').classList.add('hidden'); $('dlg-text').classList.remove('hidden');
    if (fresh) { replay(this.el, 'opening'); replay($('dlg-seal'), 'stamped'); play('open'); }
    this.drawPortrait();
  }

  updateAsk(input, dt, next) {
    const opts = this.scene.options, full = this.askText;
    if (this.shown < full.length) {
      this.shown = next ? full.length : Math.min(full.length, this.shown + dt * CHARS_PER_SECOND);
      this.typeSound -= dt;
      if (this.typeSound <= 0) { this.typeSound = 0.07; play('text'); }
      $('dlg-text').textContent = full.slice(0, Math.floor(this.shown));
      if (this.shown >= full.length) this.askMenu();
      return true;
    }
    const n = opts.length;
    if (input.wasPressed('KeyW', 'ArrowUp')) { this.cursor = (this.cursor + n - 1) % n; this.markCursor(); play('tick'); }
    if (input.wasPressed('KeyS', 'ArrowDown')) { this.cursor = (this.cursor + 1) % n; this.markCursor(); play('tick'); }
    for (let i = 0; i < n; i++) if (input.wasPressed(`Digit${i + 1}`)) { this.pick(i); return true; }
    if (next) this.pick(this.cursor);
    return true;
  }

  askMenu() {
    const menu = $('dlg-menu');
    menu.classList.remove('hidden'); menu.innerHTML = '';
    this.scene.options.forEach(([label], i) => {
      const li = document.createElement('li'), num = document.createElement('span');
      num.className = 'num'; num.textContent = `${i + 1}.`;
      li.append(num, label); menu.appendChild(li);
    });
    this.markCursor();
  }

  pick(i) { play('select'); this.scene.options[i][1](); }

  start(npc, flags, time) {
    this.scene = null;
    $('dlg-relrow').classList.remove('hidden');
    this.npc = npc;
    this.flags = flags;
    this.time = time;
    this.state = npcState(flags, npc.id, npc.def.startRelation ?? 0);
    this.notes = [];
    this.cat = null;
    this.closing = false;
    const d = npc.def;
    // tematy odblokowane przed tą rozmową nie dostają efektu odblokowania (też w starych zapisach)
    if (!this.state.unlocked) {
      this.state.unlocked = d.topics.filter((tp) => !tp.minLevel || this.state.rel >= levelByKey(tp.minLevel).min).map((tp) => tp.id);
    }
    let greet;
    if (!this.state.met) {
      greet = d.greetFirst;
      this.state.met = true;
    } else {
      greet = d.greet[levelOf(this.state.rel).key] || d.greet.default;
    }
    // Pierwsza rozmowa danego dnia: relacja rośnie od rozmów
    if (this.state.lastTalkDay !== time.day) {
      this.state.lastTalkDay = time.day;
      this.gain(d.dailyTalkGain ?? 1);
    }
    npc.talking = true;
    this.open = true;
    clearTimeout(this.hideTimer);
    this.el.classList.remove('hidden', 'closing');
    replay(this.el, 'opening');
    $('dlg-seal').classList.remove('restamp');
    replay($('dlg-seal'), 'stamped');
    play('open');
    setTimeout(() => play('stamp'), 300);
    this.say(greet);
    this.drawHeader();
    this.drawPortrait();
  }

  close() {
    const sc = this.scene; this.scene = null;
    if (sc) { this.mode = 'lines'; this.open = false; if (sc.onClose) sc.onClose(); }
    if (this.npc) this.npc.talking = false;
    this.open = false;
    this.npc = null;
    this.el.classList.add('closing');
    play('close');
    this.hideTimer = setTimeout(() => this.el.classList.add('hidden'), 190);
  }

  gain(n) {
    if (!n) return;
    if (n > 0) {
      // wolniejsza przyjaźń: połowa przyrostu, a dziennie najwyżej DAILY_CAP punktów od jednego NPC
      if (this.state.gainDay !== this.time.day) { this.state.gainDay = this.time.day; this.state.gainToday = 0; }
      n = Math.min(Math.ceil(n / 2), DAILY_CAP - (this.state.gainToday || 0));
      if (n <= 0) return;
      this.state.gainToday = (this.state.gainToday || 0) + n;
    }
    const r = changeRelation(this.state, n);
    if (r.delta) this.notes.push(t(r.delta > 0 ? 'dlg.gain' : 'dlg.loss', { n: Math.abs(r.delta) }));
    if (r.levelUp) {
      this.notes.push(t('dlg.levelup', { level: t(r.levelUp.key) }));
      this.levelUp = true;
      if (this.onLevelUp) this.onLevelUp(this.npc, r.levelUp);
    }
  }

  say(keys) {
    this.lines = Array.isArray(keys) ? keys : [keys];
    this.lineIndex = 0;
    this.shown = 0;
    this.mode = 'lines';
    this.drawLines();
  }

  currentText() {
    const l = this.lines[this.lineIndex];
    return typeof l === 'object' ? t(l.key, { name: t(this.npc.def.name), ...l.vars }) : t(l, { name: t(this.npc.def.name) });
  }

  // Tematy widoczne teraz: spełnione warunki fabularne; zablokowane poziomem relacji są wyszarzone
  topics() {
    const out = [];
    for (const tp of this.npc.def.topics) {
      if (tp.requires && !this.flags[tp.requires]) continue;
      if (tp.showIf && this.visible && !this.visible(tp.showIf)) continue;
      const need = tp.minLevel ? levelByKey(tp.minLevel) : null;
      const locked = need && this.state.rel < need.min;
      const fresh = tp.repeat === 'daily' ? this.state.daily[tp.id] !== this.time.day : !this.state.heard.includes(tp.id);
      out.push({ tp, locked, need, fresh });
    }
    // Za dużo tematów naraz: grupuj w kategorie (podmenu), na ekranie max ~5 pozycji
    if (out.length > 5) {
      if (this.cat) {
        const sub = out.filter((x) => catOf(x.tp) === this.cat);
        sub.push({ tp: { id: 'back', label: 'dlg.back' }, locked: false, fresh: false });
        return sub;
      }
      const cats = [];
      for (const c of CATS) {
        const items = out.filter((x) => catOf(x.tp) === c);
        if (items.length) cats.push({ tp: { id: `cat:${c}`, cat: c, label: `dlg.cat.${c}` }, locked: false, fresh: items.some((x) => x.fresh && !x.locked) });
      }
      cats.push({ tp: { id: 'bye', label: 'dlg.bye' }, locked: false, fresh: false });
      return cats;
    }
    out.push({ tp: { id: 'bye', label: 'dlg.bye' }, locked: false, fresh: false });
    return out;
  }

  choose(i) {
    const item = this.topics()[i];
    if (!item || item.locked) { play('error'); return; }
    play('select');
    const tp = item.tp;
    if (tp.cat || tp.id === 'back') {
      this.cat = tp.cat || null;
      this.cursor = 0;
      this.buildMenu();
      return;
    }
    this.notes = [];
    if (tp.id === 'bye') {
      this.closing = true;
      this.say(this.npc.def.farewell[levelOf(this.state.rel).key] || this.npc.def.farewell.default);
    } else if (tp.action === 'room') {
      this.say(this.onRoom ? this.onRoom(this.npc) : tp.text);
      this.drawHeader();
      return;
    } else if (tp.action === 'ale') {
      const fresh = this.state.daily[tp.id] !== this.time.day;
      if (fresh) { this.state.daily[tp.id] = this.time.day; this.gain(tp.gain || 0); }
      this.say(this.onAle ? this.onAle(this.npc, fresh) : tp.text);
      this.drawHeader();
      return;
    } else if (tp.action && this.onAction && !['shop', 'room', 'ale'].includes(tp.action)) {
      const r = this.onAction(this.npc, tp) || {};
      if (r.open) { const npc = this.npc; this.close(); r.open(npc); return; }
      this.say(r.lines || tp.text || ['dlg.bye']);
      this.drawHeader();
      return;
    } else if (tp.action === 'shop') {
      const sh = this.npc.def.shop || {};
      const h = this.time.hour;
      if (sh.hours && !(h >= sh.hours[0] && h < sh.hours[1])) { this.say(sh.closed || 'npc.shopkeeper.closed'); }
      else if (this.state.rel < -49) { this.say(this.npc.def.shop.refuse || 'npc.shopkeeper.refuse'); }
      else {
        const npc = this.npc;
        this.close();
        if (this.onShop) this.onShop(npc);
      }
      return;
    } else if (tp.repeat === 'daily') {
      if (this.state.daily[tp.id] !== this.time.day) {
        this.state.daily[tp.id] = this.time.day;
        this.gain(tp.gain || 0);
        this.say(tp.text);
      } else this.say(tp.again || tp.text);
    } else if (!this.state.heard.includes(tp.id)) {
      this.state.heard.push(tp.id);
      this.gain(tp.gain || 0);
      if (tp.sets) this.flags[tp.sets] = true;
      this.say(tp.text);
    } else this.say(tp.again || tp.text);
    this.drawHeader();
  }

  // Zwraca true, gdy okno przejmuje klawiaturę (gracz stoi)
  update(input, dt = 0) {
    if (!this.open) return false;
    if (input.wasPressed('Escape')) { this.close(); return true; }
    const next = input.wasPressed('KeyE', 'Enter', 'Space', 'NumpadEnter') || this.clickNext;
    this.clickNext = false;
    if (this.mode === 'ask') return this.updateAsk(input, dt, next);
    if (this.mode === 'lines') {
      const full = this.currentText().length;
      if (this.shown < full) {
        this.shown = next ? full : Math.min(full, this.shown + dt * CHARS_PER_SECOND);
        this.typeSound -= dt;
        if (this.typeSound <= 0) { this.typeSound = 0.07; play('text'); }
        this.drawLines();
        return true;
      }
      if (next) {
        play('tick');
        this.lineIndex++;
        this.shown = 0;
        if (this.lineIndex >= this.lines.length) {
          if (this.closing) { this.closing = false; this.close(); return true; }
          this.mode = 'menu';
          const list = this.topics();
          this.cursor = Math.max(0, list.findIndex((x) => x.fresh && !x.locked));
          this.buildMenu();
        } else this.drawLines();
      }
      return true;
    }
    const n = this.topics().length;
    if (input.wasPressed('KeyW', 'ArrowUp')) { this.cursor = (this.cursor + n - 1) % n; this.markCursor(); play('tick'); }
    if (input.wasPressed('KeyS', 'ArrowDown')) { this.cursor = (this.cursor + 1) % n; this.markCursor(); play('tick'); }
    for (let i = 0; i < Math.min(9, n); i++) if (input.wasPressed(`Digit${i + 1}`)) { this.cursor = i; this.choose(i); return true; }
    if (next) this.choose(this.cursor);
    return true;
  }

  // Ponowne wypisanie po zmianie języka
  refresh() {
    if (!this.open || this.scene) return;
    this.drawHeader();
    if (this.mode === 'menu') this.buildMenu(); else this.drawLines();
  }

  drawHeader() {
    const lv = levelOf(this.state.rel);
    const li = LEVELS.indexOf(lv);
    $('dlg-name').textContent = t(this.npc.def.name);
    $('dlg-title').textContent = t(this.npc.def.title);
    $('dlg-rel').textContent = `${t(lv.key)} · ${this.state.rel > 0 ? '+' : ''}${this.state.rel}`;
    const bar = $('dlg-relbar');
    bar.style.width = `${(this.state.rel + 100) / 2}%`;
    bar.style.setProperty('--relc', REL_COLORS[li]);
    const notes = $('dlg-notes');
    notes.textContent = this.notes.join(' · ');
    if (this.notes.length) replay(notes, 'pop');
    if (this.levelUp) { this.levelUp = false; replay($('dlg-seal'), 'restamp'); setTimeout(() => play('stamp'), 60); }
  }

  drawLines() {
    const text = $('dlg-text');
    const more = $('dlg-more');
    $('dlg-menu').classList.add('hidden');
    text.classList.remove('hidden');
    more.classList.remove('hidden');
    const full = this.currentText();
    const n = Math.floor(this.shown);
    // Inicjał w kolorze laku, reszta pojawia się litera po literze
    text.innerHTML = '';
    if (n > 0) {
      const cap = document.createElement('span');
      cap.className = 'cap';
      cap.textContent = full[0];
      text.append(cap, full.slice(1, n));
    }
    const typing = n < full.length;
    text.scrollTop = text.scrollHeight;      // długi tekst przewija się za pisaniem
    more.classList.toggle('typing', typing);
    more.textContent = t(this.lineIndex < this.lines.length - 1 ? 'dlg.more' : (this.closing ? 'dlg.end' : 'dlg.next'));
  }

  buildMenu() {
    $('dlg-text').classList.add('hidden');
    $('dlg-more').classList.add('hidden');
    const menu = $('dlg-menu');
    menu.classList.remove('hidden');
    menu.innerHTML = '';
    this.topics().forEach((item, i) => {
      const li = document.createElement('li');
      const num = document.createElement('span');
      num.className = 'num';
      num.textContent = `${i + 1}.`;
      li.append(num, t(item.tp.label));
      if (item.locked) {
        // zablokowany temat nie zdradza treści: kłódka, „???” i plakietka z wymaganą relacją
        li.classList.add('locked');
        li.textContent = '';
        const lock = document.createElement('i');
        lock.className = 'lock';
        lock.style.backgroundImage = `url(${lockImage('closed')})`;
        const tag = document.createElement('b');
        tag.className = 'need';
        tag.textContent = t(item.need.key);
        tag.title = t('dlg.needs', { level: t(item.need.key) });
        li.append(num, lock, t('dlg.hidden'), tag);
      } else {
        if (item.fresh) li.classList.add('fresh');
        if (item.tp.minLevel && !this.state.unlocked.includes(item.tp.id)) {
          // świeżo odblokowany: kłódka pęka, złoty błysk
          this.state.unlocked.push(item.tp.id);
          li.classList.add('unlocking');
          const lock = document.createElement('i');
          lock.className = 'lock breaking';
          lock.style.backgroundImage = `url(${lockImage('broken')})`;
          li.prepend(lock);
          setTimeout(() => lock.remove(), 1100);
          play('stamp');
        }
        if (item.tp.minLevel && item.fresh) {
          const nw = document.createElement('b');
          nw.className = 'newtag';
          nw.textContent = t('dlg.new');
          li.append(nw);
          li.classList.add('hasnew');
        }
      }
      li.style.animationDelay = `${i * 35}ms`;
      menu.appendChild(li);
    });
    this.markCursor();
  }

  markCursor() {
    [...$('dlg-menu').children].forEach((li, i) => {
      li.classList.toggle('sel', i === this.cursor);
      if (i === this.cursor) li.scrollIntoView({ block: 'nearest' });
    });
  }

  // Portret: głowa i ramiona NPC 1:1, powiększane pikselowo przez CSS
  drawPortrait() {
    const ctx = this.portrait.getContext('2d');
    ctx.clearRect(0, 0, this.portrait.width, this.portrait.height);
    ctx.drawImage(this.npc.portrait(), 0, 1, 24, 22, 0, 0, 24, 22);
  }
}
