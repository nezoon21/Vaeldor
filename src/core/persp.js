// Perspektywa „pod skosem” (mocniejsze 3/4, jak w Duskhelm): ziemia ściśnięta w pionie (c < 1),
// postacie i obiekty w skali 1:1, ściany frontowe budynków wyższe (wall > 1, rzędy powielane w assets.js).
// ?persp=0 wyłącza (stary widok), ?persp=A lekkie, domyślnie B mocne. Wnętrza zawsze bez ściskania.
const q = new URLSearchParams(location.search).get('persp');
const MODES = { A: { c: 0.88, wall: 1.14 }, B: { c: 0.76, wall: 1.32 }, 0: { c: 1, wall: 1 } };
export const PERSP = MODES[q] || MODES.B;
export const persp = (indoor) => (indoor ? 1 : PERSP.c);

// Obiekty z cieniem rzucanym dynamicznie (zamiast wypalonego w ziemi), kierunek i długość z godziny
export const DYN_SHADOW = new Set(['building', 'tree', 'lamp', 'well', 'sign']);
// Słońce: godzina (6-19) -> przesunięcie cienia na 1 px wysokości, już po ściśnięciu ziemi (c)
export function sun(hour, c) {
  const t = Math.max(0, Math.min(1, (hour - 6) / 13)), phi = Math.PI * t;
  const elev = (14 + 52 * Math.sin(phi)) * Math.PI / 180;
  const L = Math.min(2.4, 1 / Math.tan(elev)) * 1.15;
  return { lx: -Math.cos(phi) * L, ly: (0.3 + 0.7 * Math.sin(phi)) * L * 0.55 * c };
}
// Kolor mgły z pory dnia (chłodna w południe, ciepła o świcie i o zmierzchu)
export function fogColor(hour) {
  const t = Math.max(0, Math.min(1, (hour - 6) / 13));
  return t < 0.18 ? [196, 170, 160] : t > 0.78 ? [170, 126, 130] : [178, 196, 214];
}
