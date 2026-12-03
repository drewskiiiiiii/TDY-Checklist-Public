// Run: node tests/calc.test.js  (uses the preinstalled Playwright)
const { chromium } = require('playwright');
const assert = require('assert');
const path = require('path');

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  const fill = (id, v) => p.fill('#' + id, String(v));

  await p.evaluate(() => { switchTab('tools'); showToolSubpage('cold-calc-subpage'); });
  // Cold weather: -20C, 500 ft field, 2400 ft altitude -> ~+260 ft (ICAO 8168)
  await fill('cwc-temp', -20); await fill('cwc-elev', 500);
  await p.fill('#cwc-rows input[type=number]', '2400');
  let t = await p.textContent('#cwc-out');
  assert(/\+260/.test(t), 'cold correction should be +260: ' + t);

  await p.evaluate(() => showToolSubpage('cdfa-calc-subpage'));
  // CDFA: FAF 2400, MDA 640 + 50, 5 NM, 140 kt -> 1710 ft / 5 NM = 342 ft/NM, ~3.22 deg, 798 fpm
  await fill('cdfa-faf', 2400); await fill('cdfa-dist', 5); await fill('cdfa-mda', 640); await fill('cdfa-gs', 140);
  t = await p.textContent('#cdfa-out');
  assert(/3\.22°/.test(t) && /798/.test(t), 'CDFA angle/VS wrong: ' + t);

  // Step-down fix at 2 NM needing 1500 ft (path there is 1374) -> delay plan must start at 2 * 1710 / 810 = 4.2 NM
  await p.click('text=+ Add Step-Down Fix');
  const ins = p.locator('#cdfa-fix-list input');
  await ins.nth(0).fill('2'); await ins.nth(1).fill('1500');
  t = await p.textContent('#cdfa-out');
  assert(/4\.2 NM to MAP/.test(t), 'delay plan start wrong: ' + t);

  assert.deepStrictEqual(errs, []);
  await b.close();
  console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
