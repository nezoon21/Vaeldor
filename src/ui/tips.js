// Wskazówki na ekranie wczytywania (losowa przy każdym starcie).
const TIPS = {
  pl: [
    'F5 zapisuje grę, F9 ją wczytuje. Autozapis działa co minutę.',
    'Rozmowa z mieszkańcami buduje relację. Im lepiej Cię znają, tym więcej Ci opowiedzą.',
    'Noc Dwóch Koron wydarzyła się 300 lat temu. Pięć nacji do dziś oskarża się nawzajem.',
    'Karta postaci (C) pokazuje atrybuty, zawody i Księgę Czynów.',
    'Deszcz zalewa ścieżki, a śnieg ich nie oszczędza. Pogoda ma pamięć.',
    'Hollowmere leży w prowincji Westerdale, w królestwie Ardenmark.',
    'Wojownik, kowal, farmer czy kupiec: w Vaeldorze grasz po swojemu.',
    'Zajrzyj do każdego kąta tawerny. Karczmarz widział więcej, niż mówi.',
    'Ceny u kupców zmieniają się z porą roku. Kupuj mądrze.',
    'Esc otwiera menu: zapis, dźwięk, język i sterowanie.',
    'Dwaj synowie imperatora Orsena zniknęli. Trzeci o sobie nie wie.',
  ],
  en: [
    'F5 saves the game, F9 loads it. Autosave runs every minute.',
    'Talking to villagers builds a relationship. The better they know you, the more they tell.',
    'The Night of Two Crowns was 300 years ago. Five nations still blame one another.',
    'The character sheet (C) shows attributes, professions and the Book of Deeds.',
    'Rain floods the paths and snow does not spare them. The weather remembers.',
    'Hollowmere lies in the province of Westerdale, in the kingdom of Ardenmark.',
    'Warrior, smith, farmer or merchant: in Vaeldor you play your own way.',
    'Look into every corner of the tavern. The innkeeper has seen more than he says.',
    'Merchants’ prices change with the seasons. Buy wisely.',
    'Esc opens the menu: save, sound, language and controls.',
    'Emperor Orsen’s two sons vanished. The third does not know of himself.',
  ],
};
export function randomTip() {
  const lang = localStorage.getItem('vaeldor.lang') || 'pl';
  const a = TIPS[lang] || TIPS.pl; return a[Math.floor(Math.random() * a.length)];
}
