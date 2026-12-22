// 3.0.35: alergia – brak danych to nie „pasuje”. Produkt, rodzina, lista „Najlepsze”, porównanie, lista zakupów, „Ostatnio sprawdzone”.
// Uruchom: node e2e-d-alergia.mjs (serwer na porcie 8790).
import { chromium } from 'playwright';
import { setup } from './lib.mjs';
import { fileURLToPath } from 'url';
const SHOTS = fileURLToPath(new URL('./shots/', import.meta.url));
const ean = p => { const d = p.split('').map(Number); const s = d.reverse().reduce((a, n, i) => a + n * (i % 2 === 0 ? 3 : 1), 0); return p + ((10 - s % 10) % 10); };
const N = { sugars_100g: 2, salt_100g: 0.2, fat_100g: 5, 'saturated-fat_100g': 0.5, 'energy-kcal_100g': 200 };
const base = { brands: 'Testowa', nutriscore_grade: 'a', nova_group: 1, additives_tags: [], nutriments: N, categories_hierarchy: ['en:breads'] };
const K = { milk: ean('590000000701'), de: ean('590000000702'), full: ean('590000000703'), trace: ean('590000000704'), nuts: ean('590000000705') };
const DB = {
  [K.milk]: { ...base, product_name_pl: 'Bułka bez składu', allergens_tags: ['en:milk'] },
  [K.de]: { ...base, product_name_pl: 'Bułka z Niemiec', ingredients_text: 'Weizenmehl, Wasser, Haselnüsse' },
  [K.full]: { ...base, product_name_pl: 'Bułka ze składem', ingredients_text_pl: 'mąka pszenna, woda, sól', ingredients_analysis_tags: ['en:vegetarian'] },
  [K.trace]: { ...base, product_name_pl: 'Bułka ze śladami', ingredients_text_pl: 'mąka pszenna, woda, aromat', traces_tags: ['en:nuts'] },
  [K.nuts]: { ...base, product_name_pl: 'Bułka orzechowa', ingredients_text_pl: 'mąka pszenna, orzechy laskowe 10%', allergens_tags: ['en:nuts'] }
};
const b = await chromium.launch(); let bad = 0; const ok = (c, n) => { console.log((c ? '✓ ' : '✗ ') + n); if (!c) bad++; };
const one = s => String(s || '').replace(/\s+/g, ' ').trim();
async function open(profile, family) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await setup(ctx, {});
  await ctx.route(/api\/v2\/product\/\d+/, r => { const c = (r.request().url().match(/product\/(\d+)/) || [])[1]; return r.fulfill({ json: DB[c] ? { status: 1, code: c, product: { code: c, ...DB[c] } } : { status: 0 } }); });
  await ctx.route(/\/data\/p\/.*\.json/, r => r.fulfill({ status: 404, body: '' }));
  await ctx.route(/\/data\/meta\.json/, r => r.fulfill({ json: { built: '2026-12-22', country: 'en:poland', products: 5 } }));
  // Kopia danych: bez tekstu składu; znacznik ing_ok tylko tam, gdzie jest pełny polski skład.
  await ctx.route(/\/data\/c\/en_breads\.json/, r => r.fulfill({ json: { tag: 'en:breads', count: 5, products: Object.entries(DB).map(([code, p]) => { const q = { code, ...p }; if (q.ingredients_text_pl) q.ing_ok = 1; delete q.ingredients_text; delete q.ingredients_text_pl; return q; }) } }));
  await ctx.route(/workers\.dev\/(details|category|search)/, r => r.fulfill({ json: { products: /details/.test(r.request().url()) ? {} : [] } }));
  await ctx.addInitScript(([p, f]) => { if (sessionStorage.getItem('init')) return; sessionStorage.setItem('init', '1'); const S = (k, v) => localStorage.setItem('dcn-' + k, JSON.stringify(v)); S('onboarded', true); S('settings', { guess: false }); S('d-profile', p); if (f) S('d-family', f); }, [profile, family]);
  const page = await ctx.newPage(); page.errs = []; page.on('pageerror', e => page.errs.push(e.message)); return page;
}
const cel = async page => { for (let i = 0; i < 8; i++) { if (await page.locator('#celebrate').isHidden().catch(() => true)) break; await page.click('#celebrate [data-act=cel-ok]'); await page.waitForTimeout(120); } if (await page.locator('#reveal').isVisible().catch(() => false)) await page.click('#reveal [data-act=reveal-close]').catch(() => { }); };
const prod = async (page, code) => { await page.goto('http://localhost:8790/app/index.html#/p/' + code); await page.waitForTimeout(1300); await cel(page); return one(await page.innerText('#scr-product .d-hside')); };
const shot = (page, n) => page.screenshot({ path: SHOTS + n + '.png' });

// 1. Jedna osoba z alergią na orzechy.
{ const page = await open({ allergens: ['nuts'] });
  let t = await prod(page, K.milk); await shot(page, 'alergia-1-brak');
  ok(/Nie wiemy, sprawdź etykietę/.test(t) && !/\d+%|pasuje|dopasowanie:/i.test(t.replace(/Dopasowanie jest wstępne[^.]*\./, '')), 'brak składu, inny alergen w bazie: nie wiemy, bez procentu: ' + t);
  t = await prod(page, K.de); ok(/Nie wiemy, sprawdź etykietę/.test(t), 'skład po niemiecku: nie wiemy: ' + t);
  t = await prod(page, K.full); await shot(page, 'alergia-1-widac');
  ok(/Nie widać orzechów, sprawdź etykietę/.test(t) && !/\d+%/.test(t) && /O śladach/.test(t), 'pełny skład: nie widać, sprawdź etykietę: ' + t);
  ok(await page.locator('#scr-product .d-hero[data-level=ask] .d-badge-ask').count() === 1 && await page.locator('#scr-product .d-hero .has-score').count() === 0, 'znak etykiety, bez kolorowej obręczy');
  const m = one(await page.innerText('#matchBox')); ok(/Alergia nie widać orzechów/.test(m) && !/pasuje/i.test(m), 'wyjaśnienie bez „pasuje”: ' + m);
  await page.click('[data-act=shelf-add]'); await page.waitForTimeout(400); await cel(page);
  t = await prod(page, K.trace); ok(/35%/.test(t) && /może zawierać: orzechy/.test(t), 'ślady jak dotąd: ' + t);
  await page.goto('http://localhost:8790/app/index.html#/home'); await page.waitForTimeout(700); await cel(page);
  const rc = await page.$$eval('#scr-home .rc', l => l.map(x => x.innerText.replace(/\s+/g, ' ')));
  ok(rc.some(x => /ze składem sprawdź etykietę/.test(x)) && !rc.some(x => /pasuje do Ciebie/.test(x)), '„Ostatnio sprawdzone”: ' + rc.join(' | ')); await shot(page, 'alergia-1-start');
  await page.goto('http://localhost:8790/app/index.html#/polki'); await page.waitForTimeout(700);
  const li = one(await page.innerText('#scr-shelves')); ok(/sprawdź etykietę/.test(li) && !/dopasowanie \d/.test(li), 'lista zakupów: sprawdź etykietę');
  await page.goto('http://localhost:8790/app/index.html#/lista/en:breads'); await page.waitForTimeout(1500);
  const ls = one(await page.innerText('#shopList').catch(() => '')); await shot(page, 'alergia-1-lista');
  ok(/Bułka ze składem/.test(ls) && !/Bułka bez składu|Bułka z Niemiec|Bułka orzechowa|Bułka ze śladami/.test(ls) && /Nie widać orzechów/.test(ls), '„Najlepsze”: tylko produkt ze znanym składem: ' + ls);
  ok(page.errs.length === 0, 'brak błędów JS ' + page.errs.join()); await page.context().close(); }

// 2. Rodzina: Kuba (orzechy), Marek (wegetariańska).
{ const page = await open({ watch: [] }, [{ id: 'k', name: 'Kuba', p: { allergens: ['nuts'] } }, { id: 'm', name: 'Marek', p: { diet: ['vegetarian'] } }]);
  let t = await prod(page, K.milk); await shot(page, 'alergia-2-brak'); ok(/Nie wiemy dla: Kuba/.test(t) && !/Pasuje/.test(t), 'rodzina, brak składu: ' + t);
  t = await prod(page, K.full); await shot(page, 'alergia-2-widac'); ok(/Nie widać przeszkód/.test(t) && /Kuba: nie widać orzechów, sprawdź etykietę/.test(t) && !/Pasuje|%/.test(t), 'rodzina, pełny skład: ' + t);
  const c = await page.$$eval('.fam-c', l => l.map(x => x.dataset.st + ':' + x.getAttribute('aria-label'))); ok(c.some(x => /^ask:Kuba: nie widać/.test(x)) && c.some(x => /^ok:Marek/.test(x)), 'plakietki osób: ' + c.join(' | '));
  t = await prod(page, K.trace); await shot(page, 'alergia-2-slady'); ok(/Uwaga: Kuba/.test(t) && /może zawierać orzechy/.test(t) && /Marek: nie wiemy/.test(t), 'ślady u Kuby przed „nie wiemy” u Marka: ' + t);
  t = await prod(page, K.nuts); ok(/Nie dla Kuby/.test(t), 'orzechy w składzie: ' + t);
  await page.waitForTimeout(900); const alt = one(await page.innerText('#famAlt').catch(() => '')); await shot(page, 'alergia-2-nie');
  ok(/NIE WIDAĆ PRZESZKÓD/.test(alt) && /ze składem/.test(alt) && /sprawdź etykietę/.test(alt), 'zamiennik z prośbą o etykietę: ' + alt);
  await page.evaluate(([a, d]) => { [a, d].forEach(c => { const x = App.store.get('cache', {})[c]; App.cmpAdd(x.p); }); location.hash = '#/porownaj'; }, [K.full, K.milk]); await page.waitForTimeout(600);
  const cmp = one(await page.innerText('#scr-compare')); await shot(page, 'alergia-2-porownanie'); ok(/sprawdź etykietę/.test(cmp) && !/Pasuje/.test(cmp) && await page.locator('.cmp-val.good:has-text("nie widać")').count() === 0, 'porównanie bez „pasuje” i zielonej kropki przy alergii');
  ok(page.errs.length === 0, 'brak błędów JS ' + page.errs.join()); await page.context().close(); }

// 3. Bez alergii nic się nie zmienia.
{ const page = await open({ watch: ['sugar'] }, [{ id: 'm', name: 'Marek', p: { watch: ['salt'] } }]);
  const t = await prod(page, K.full); ok(/Pasuje Wam obojgu/.test(t) && /%/.test(t), 'bez alergii: „Pasuje Wam obojgu” zostaje: ' + t); await page.context().close(); }
await b.close(); console.log(bad ? `✗ błędów: ${bad}` : '✓ wszystko OK'); process.exit(bad ? 1 : 0);
