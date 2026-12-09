// Zrzuty karty „Okolica” (oba style) z lokalnego serwera gry. Użycie: node tools/shot_okolica.js <prefiks>
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1100, height: 800 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  p.on('console', (m) => m.type() === 'error' && console.log('CERR', m.text()));
  await p.goto('http://localhost:8765/?mapa=hollowmere&nowa=1'); await p.waitForTimeout(2500);
  await p.keyboard.press('KeyM'); await p.waitForTimeout(600);
  await p.keyboard.press('Tab'); await p.waitForTimeout(1500);
  await p.screenshot({ path: process.argv[2] + '_a.png' });
  await p.keyboard.press('KeyV'); await p.waitForTimeout(1500);
  await p.screenshot({ path: process.argv[2] + '_b.png' });
  await b.close();
})();
