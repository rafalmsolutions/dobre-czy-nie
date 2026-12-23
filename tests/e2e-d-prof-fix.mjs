import { chromium } from 'playwright';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on('pageerror', e => console.log('PAGEERR', e.message)); const ok = (c, m) => console.log((c ? '✓ ' : '✗ ') + m);
await p.goto('http://localhost:8790/app/index.html?wyglad=stary'); // ten test sprawdza stary wygląd
await p.evaluate(() => { localStorage.setItem('dcn-started', '1'); });
await p.goto('http://localhost:8790/app/index.html#/profil/osoby'); await p.waitForTimeout(800);
await p.click('.pf-osoby [data-act=fam-add]'); await p.waitForTimeout(300);
await p.fill('#profName', 'Zosia');
ok(await p.locator('.pf-osoby .fam-tab.on').textContent() === 'Zosia', 'zakładka zmienia nazwę na żywo');
const g = p.locator('.pf-osoby button[type=submit]'); ok(await g.isVisible(), 'jest Gotowe');
await g.click(); await p.waitForTimeout(500);
ok(p.url().endsWith('#/profil'), 'Gotowe wraca do Profilu');
ok((await p.locator('.pf-index .fam-tab').allTextContents()).includes('Zosia'), 'Zosia zapisana');
await p.goto('http://localhost:8790/app/index.html#/profil/ustawienia'); await p.waitForTimeout(600);
await p.click('[data-act=wipe]'); await p.waitForTimeout(900);
const box = await p.locator('[data-act=wipe-yes]').boundingBox();
ok(box && box.y > 0 && box.y + box.height < 844, 'Usuń wszystko widoczne bez przewijania (y=' + (box && Math.round(box.y)) + ')');
ok(await p.locator('[data-act=wipe-yes]').count() === 1, 'potwierdzenie usuwania');
await p.click('[data-act=wipe-no]'); await p.waitForTimeout(300);
ok((await p.locator('[data-act=wipe]').textContent()).trim() === 'Usuń wszystkie moje dane', 'przycisk nazywa się jak w polityce prywatności');
ok(await p.evaluate(async () => !App.albumPages().some(x => x.key === 'en:beers') && App.isAlcoholProd({ categories: ['en:beverages', 'en:alcoholic-beverages', 'en:beers'] }) && !App.isAlcoholProd({ categories: ['en:dairies'] })
  && (await App.albumAdd({ code: '5901234123457', name: 'Piwo jasne', categories: ['en:beverages', 'en:alcoholic-beverages', 'en:beers'] })) === null), 'bez strony i kart za alkohol');
ok(await p.evaluate(() => App.notFor(['Kuba', 'Ania']) === 'Nie dla Kuby i Ani' && App.notFor(['Ty']) === 'Nie dla Ciebie' && App.notFor(['Ola', 'Kuba', 'Ania']) === 'Nie dla Oli, Kuby i Ani' && App.notFor(['Kuba', 'X-men']) === 'Nie dla: Kuba, X-men'), 'Nie dla w dopełniaczu');
await b.close();
