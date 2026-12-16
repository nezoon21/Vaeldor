// Zapis gry: localStorage (szybki zapis i autozapis) oraz plik .json (przenoszenie Mac <-> Windows, kopia).
// Format jest wersjonowany. Nowe systemy (ekwipunek, zadania, reputacja) dopisują swoje pola do `state`,
// a migrate() uzupełnia stare zapisy, więc zapis z wcześniejszej wersji gry nadal się wczyta.

export const SAVE_KEY = 'vaeldor.save.v1';
// Kronika: trzy zapisy ręczne obok autozapisu (SAVE_KEY). Pierwszy służy też jako szybki zapis F5/F9.
export const SLOT_KEYS = ['vaeldor.save.slot1', 'vaeldor.save.slot2', 'vaeldor.save.slot3'];
export const FORMAT = 'vaeldor-save';
export const VERSION = 1;

// Stan gry -> zwykły obiekt JSON
export function snapshot({ worldId, player, time, flags = {}, weather }) {
  return {
    format: FORMAT,
    version: VERSION,
    savedAt: new Date().toISOString(),
    world: worldId,
    player: { x: Math.round(player.x * 10) / 10, y: Math.round(player.y * 10) / 10, facing: player.facing },
    time: { day: time.day, minutes: Math.round(time.minutes) },
    flags,
    ...(weather ? { weather: weather.save() } : {}),
  };
}

// Sprawdza i uzupełnia wczytany obiekt. Zwraca null, gdy to nie jest zapis Vaeldoru.
export function migrate(data) {
  if (!data || typeof data !== 'object' || data.format !== FORMAT) return null;
  if (typeof data.version !== 'number' || data.version > VERSION) return null;   // zapis z nowszej wersji gry
  const p = data.player || {};
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || typeof data.world !== 'string') return null;
  const t = data.time || {};
  const fl = data.flags || {};                                            // usunięte kamienie (Młot przodków, Grzybnia, Kroniki, Kości) znikają ze starych zapisów
  const gone = ['hammer_stone', 'grzyby_stone', 'karty_stone', 'kosci_stone'];
  if (fl.inv && fl.inv.items) for (const g of gone) delete fl.inv.items[g];
  for (const m of Object.values((fl.char && fl.char.mods) || {})) if (m && m.gems) m.gems = m.gems.map((g) => (gone.includes(g) ? null : g));
  return {
    ...data,
    version: VERSION,
    player: { x: p.x, y: p.y, facing: ['up', 'down', 'left', 'right'].includes(p.facing) ? p.facing : 'down' },
    time: {
      day: Number.isInteger(t.day) && t.day > 0 ? t.day : 1,
      minutes: Number.isFinite(t.minutes) ? ((t.minutes % 1440) + 1440) % 1440 : 9 * 60,
    },
    flags: data.flags && typeof data.flags === 'object' ? data.flags : {},
  };
}

export function saveLocal(state, key = SAVE_KEY) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    return true;
  } catch (e) {
    console.warn('Zapis nieudany', e);
    return false;
  }
}

export function loadLocal(key = SAVE_KEY) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? migrate(JSON.parse(raw)) : null;
  } catch (e) {
    console.warn('Odczyt zapisu nieudany', e);
    return null;
  }
}

export function exportFile(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `vaeldor-zapis-dzien${state.time.day}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// Otwiera okno wyboru pliku. Zwraca Promise z zapisem, null (zły plik) albo undefined (anulowano).
export function importFile() {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.addEventListener('change', async () => {
      const file = input.files && input.files[0];
      if (!file) return resolve(undefined);
      try {
        resolve(migrate(JSON.parse(await file.text())));
      } catch {
        resolve(null);
      }
    });
    input.addEventListener('cancel', () => resolve(undefined));
    input.click();
  });
}
