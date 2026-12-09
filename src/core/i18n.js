// Teksty PL/EN z plików data/i18n/*.json. t('klucz', {zmienne}) -> tekst w bieżącym języku.
const LANGS = ['pl', 'en'];
const dict = {};
let lang = localStorage.getItem('vaeldor.lang') || 'pl';

export async function loadTexts(base = 'data/i18n/') {
  await Promise.all(LANGS.map(async (l) => { dict[l] = await (await fetch(`${base}${l}.json`)).json();
    try { Object.assign(dict[l], await (await fetch(`${base}bg_${l}.json`)).json()); } catch (e) { /* teksty tła opcjonalne */ }
  }));
  if (!dict[lang]) lang = 'pl';
}

export function t(key, vars = {}) {
  const s = (dict[lang] && dict[lang][key]) ?? (dict.pl && dict.pl[key]) ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
}

export function nextLanguage() {
  lang = LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length];
  localStorage.setItem('vaeldor.lang', lang);
  document.documentElement.lang = lang;
  return lang;
}

export function language() { return lang; }
