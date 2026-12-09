// Ikony emotek 14x14 (pixel art rysowany ręcznie jako mapy znaków, ciemny obrys dodawany automatycznie → płótno 16x16).
// Wzorzec: małe emotki 16x16 (czytelna jedna bryła + 1-2 akcenty), kolory jak reszta UI: złoto, skóra, stal, czerwień, drewno.
const PAL = { o: '#1a0e08', s: '#e6b080', S: '#b47a52', y: '#f4d878', Y: '#c08a30', r: '#d04030', R: '#7e1e1a', w: '#f4ecd4', W: '#b8ac90', g: '#b4bec6', G: '#6c7884', n: '#9a6430', N: '#5e3a1e', b: '#68a0e0', B: '#34549a', e: '#6fbf5a', E: '#3a7a34' };

const MAPS = {
  wave: ['..............', '....s.s.s.....', '....sSsSs.s.y.', '....sSsSsSs...', '....sSsSsSs.y.', '.s..sssssss...', '.ss.sssssss...', '..sssssssss...', '..sssssssss...', '...sssssss....', '...ssssssS....', '....sssSS.....', '....sSSS......', '..............'],
  bow: ['..............', '..........rr..', '.........rrrr.', '........rrrrR.', '...yyyyyrrrRR.', '..yyyyyyyRRR..', '.ggggggggggg..', '.gGGGGGGGGGg..', '..gggggggggG..', '...GGGGGGGG...', '..............', '..............', '..............', '..............'],
  salute: ['..............', '....gggggg....', '...gwggggGg...', '..ggwggggggG..', '..gggggggggG..', '.gggggggggggG.', '.GGGGGGGGGGGG.', '..ssssssssss..', '...sSsSSSSsS..', '....ssss......', '..............', '..............', '..............', '..............'],
  clap: ['..y.....y.y...', '...y...y......', '.y..y.y....y..', '......sss.....', '.....sssss....', '....sSsssss...', '....sSsssss...', '.....sssss....', '....ssSsSs....', '...ssSsSss....', '..ssSSSSs.....', '.sSSS.........', '..............', '..............'],
  cheer: ['.......y......', '..y....y....y.', '...y..sss.y...', '.....sssss....', '....ssSsSss...', '....ssSsSss...', '....sssssss...', '.s..sSSSSSs...', '.ss..ssssS....', '..ssssssS.....', '...ssssS......', '....sSSS......', '..............', '..............'],
  laugh: ['..............', '....yyyyyy....', '..yyyyyyyyyy..', '.yyyyyyyyyyyy.', '.yoyyyyyyyyoy.', '.yyoyyyyyyoyy.', '.yyyyyyyyyyyy.', '.yyoRRRRRRoyy.', '.yyyRrrrrRyyb.', '..yyyRRRRyyYb.', '..YyyyyyyyyYb.', '...YYyyyyYY...', '....YYYYYY....', '..............'],
  toast: ['..............', '.....y...y....', '..wwww.wwww...', '..nnnn.nnnn...', '.nnnnnnnnnnn..', '.nyyyn.nyyyn..', '.nnnnn.nnnnn..', '.nnnnnnnnnnnn.', '.NNNNN.NNNNN..', '.nnnnn.nnnnn..', '..NNNN.NNNN...', '..............', '..............', '..............'],
  dance: ['..............', '.......yyyyy..', '.......yYYYY..', '.......y.....Y', '.......y...YY.', '.......y...Y..', '..yyy..y...Y..', '.yyyyy.y......', '.yyyyyy.......', '.yyyyy........', '..yyy.........', '..............', '..............', '..............'],
  shrug: ['..............', '....bbbbb.....', '...bBBBBBb....', '..bBb...bBb...', '..bB....bBb...', '........bB....', '.......bBb....', '......bBb.....', '......bB......', '..............', '......bB......', '......bB......', '..............', '..............'],
  threat: ['...r..r..r....', '..r...r...r...', '.....ssss.....', '...rssSsSss...', '..sssssssssS..', '..sSssSsSssS..', '..sssssssssS..', '...sssssssS...', '...sSssssSS...', '....sSSSSS....', '....sSSSS.....', '.....SSS......', '..............', '..............'],
  touched: ['..............', '..rrrr..rrrr..', '.rrrrrrrrrrrr.', '.rrwrrrrrrrrR.', '.rrrrrrrrrrrR.', '.rrrrrrrrrrRR.', '..rrrrrrrrRR..', '...rrrrrrRR...', '....rrrrRR....', '.....rrRR.....', '......RR......', '.......b......', '......bb......', '......bB......'],
  finger: ['.......ss.....', '.......sS.....', '.......sS.....', '.......sS.....', '....ss.sS.ss..', '...ssSssSssS..', '...sSsssssSs..', '...sSssssssS..', '...sssssssSS..', '....sssssSS...', '....sSSSSS....', '.....SSSS.....', '..............', '..............'],
  point: ['..............', '..............', '..............', '.........s....', '.sssssssssss..', 'sssssssssssSs.', 'sssSssssssS...', 'ssssssssSSS...', '.ssssSSSS.....', '..sSSSS.......', '..............', '..............', '..............', '..............'],
  // znaczki reakcji NPC
  heart: ['..............', '..rrr...rrr...', '.rrrrr.rrrrr..', '.rwrrrrrrrrr..', '.rrrrrrrrrrr..', '.rrrrrrrrrRR..', '..rrrrrrrRR...', '...rrrrrRR....', '....rrrRR.....', '.....rRR......', '......R.......', '..............', '..............', '..............'],
  anger: ['..............', '.rr......rr...', '.rrr....rrr...', '..rrr..rrr....', '...rrrrrr.....', '....rrrr......', '...rrrrrr.....', '..rrr..rrr....', '.rrr....rrr...', '.rr......rr...', '..............', '..............', '..............', '..............'],
  sweat: ['..............', '.....b........', '....bbb.......', '...bwbbb......', '...bwbbb......', '...bbbbb......', '....bbB.......', '..............', '..............', '..............', '..............', '..............', '..............', '..............'],
  exclaim: ['..............', '.....yy.......', '.....yY.......', '.....yY.......', '.....yY.......', '.....yY.......', '.....yY.......', '......Y.......', '..............', '.....yy.......', '.....YY.......', '..............', '..............', '..............'],
  question: ['..............', '....yyyy......', '...yYYYYy.....', '..yY....yY....', '........yY....', '.......yY.....', '......yY......', '......yY......', '..............', '......yy......', '......YY......', '..............', '..............', '..............'],
  note: ['..............', '.....yyyyy....', '.....yYYYY....', '.....y....Y...', '.....y....Y...', '.....y....Y...', '..yy.y..yyY...', '.yyyyy.yyyy...', '.yyyyy.yyyy...', '..yyY...yyY...', '..............', '..............', '..............', '..............'],
  star: ['..............', '......y.......', '......y.......', '.....yyy......', '.yyyyyyyyyyy..', '..yyyyYyyyy...', '...yyyyyyY....', '...yyyyyyy....', '..yyyY.yyyy...', '..yyY...yyy...', '..yY.....yY...', '..............', '..............', '..............'],
};

const cache = {};
export function emoteIcon(id) {
  if (cache[id]) return cache[id];
  const m = MAPS[id] || MAPS.question, cv = document.createElement('canvas'); cv.width = 16; cv.height = 16;
  const g = cv.getContext('2d');
  const fill = (x, y) => m[y] && m[y][x] && m[y][x] !== '.';
  g.fillStyle = PAL.o;
  for (let y = -1; y <= 14; y++) for (let x = -1; x <= 14; x++) {
    if (fill(x, y)) continue;
    if (fill(x - 1, y) || fill(x + 1, y) || fill(x, y - 1) || fill(x, y + 1)) g.fillRect(x + 1, y + 1, 1, 1);
  }
  for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) if (fill(x, y)) { g.fillStyle = PAL[m[y][x]]; g.fillRect(x + 1, y + 1, 1, 1); }
  return (cache[id] = cv);
}
export const iconUrl = (id) => emoteIcon(id).toDataURL();
