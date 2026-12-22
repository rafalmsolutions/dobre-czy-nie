// 3.0.36: nowy wygląd (app/ui-n.js) – włączany linkiem, odpowiedź po skanie, „Dlaczego?”, etykieta, koszyk, skład ze zdjęcia i wpisany.
// Uruchom: node e2e-d-nowy.mjs (serwer na porcie 8790).
import { chromium } from 'playwright';
import { setup } from './lib.mjs';
import { readFileSync } from 'fs';
const PNG = readFileSync(new URL('../icon-192.png', import.meta.url));
const ean = p => { const d = p.split('').map(Number); const s = d.reverse().reduce((a, n, i) => a + n * (i % 2 === 0 ? 3 : 1), 0); return p + ((10 - s % 10) % 10); };
const NU = { sugars_100g: 2, salt_100g: 0.2, fat_100g: 5, 'saturated-fat_100g': 0.5, 'energy-kcal_100g': 200 };
const base = { brands: 'Testowa', quantity: '350 g', nutriscore_grade: 'a', nova_group: 1, additives_tags: [], nutriments: NU, categories_hierarchy: ['en:breads'], last_modified_t: 1794000000 };
const K = {}; ['milk','de','full','trace','nuts','krem','slon','unk','cos','less','pasta'].forEach((k, i) => K[k] = ean('5900000008' + String(10 + i)));
const V = { ingredients_analysis_tags: ['en:vegetarian'] };
const DB = {
  [K.milk]: { ...base, product_name_pl: 'Bułka bez składu', allergens_tags: ['en:milk'] }, [K.de]: { ...base, product_name_pl: 'Bułka z Niemiec', ingredients_text: 'Weizenmehl, Wasser, Salz' },
  [K.full]: { ...base, ...V, product_name_pl: 'Jogurt naturalny', ingredients_text_pl: 'mleko pasteryzowane, żywe kultury bakterii.', categories_hierarchy: ['en:yogurts'], allergens_tags: ['en:milk'] },
  [K.trace]: { ...base, ...V, product_name_pl: 'Płatki z owocami', nutriments: { ...NU, sugars_100g: 24, 'saturated-fat_100g': 1.3 }, ingredients_text_pl: 'płatki owsiane 46%, płatki pszenne, cukier 21%, olej słonecznikowy, truskawki suszone 3%, miód, sól. Może zawierać orzechy.', categories_hierarchy: ['en:breakfast-cereals'] },
  [K.nuts]: { ...base, product_name_pl: 'Bułka orzechowa', ingredients_text_pl: 'mąka pszenna, orzechy laskowe 10%', allergens_tags: ['en:nuts'] },
  [K.krem]: { ...base, ...V, product_name_pl: 'Krem orzechowy z kakao', nutriscore_grade: 'e', nova_group: 4, image_front_small_url: 'https://images.openfoodfacts.org/images/products/590/000/000/0000/front_pl.100.jpg', nutriments: { ...NU, sugars_100g: 56.3, 'saturated-fat_100g': 10.6, fat_100g: 31, 'energy-kcal_100g': 539, salt_100g: 0.1 }, ingredients_text_pl: 'cukier, olej palmowy, orzechy laskowe 13%, odtłuszczone mleko w proszku, kakao, emulgator: lecytyny, aromat.', additives_tags: ['en:e322'], allergens_tags: ['en:nuts', 'en:milk'], categories_hierarchy: ['en:spreads', 'en:sweet-spreads', 'en:hazelnut-spreads'] },
  [K.slon]: { ...base, ...V, product_name_pl: 'Krem słonecznikowy z kakao', nutriments: { ...NU, sugars_100g: 4.6 }, ingredients_text_pl: 'pasta z pestek słonecznika 78%, kakao, olej słonecznikowy, sól.', categories_hierarchy: ['en:spreads', 'en:sweet-spreads', 'en:hazelnut-spreads'] },
  [K.unk]: { ...base, product_name_pl: 'Chleb wiejski z piekarni', nutriments: { sugars_100g: 3 } },
  [K.less]: { ...base, ...V, product_name_pl: 'Makaron świderki', ingredients_text_pl: 'mąka pszenna, woda', categories_hierarchy: ['en:pastas'], nutriments: { ...NU, sugars_100g: 7 } , qchg: [['2026-01-10','ean','500 g'],['2026-10-10','ean','400 g']] }
};
const COS = { [K.cos]: { product_name: 'Balsam do ciała', quantity: '200 ml', ingredients_text: 'Aqua, Glycerin, Parfum, Limonene, Linalool' } };
const FAM = [{ id: 'k', name: 'Kuba', p: { allergens: ['nuts'] } }, { id: 'o', name: 'Ola', p: { watch: ['sugar'] } }, { id: 'm', name: 'Marek', p: { diet: ['vegetarian'] } }];
async function mk(b, { me = {}, fam = [], vp = { width: 390, height: 844 }, look = 'nowy', off = [], dark = false, port = 8790, extra = {} } = {}) {
  const ctx = await b.newContext({ viewport: vp, serviceWorkers: 'block', colorScheme: dark ? 'dark' : 'light', hasTouch: true }); await setup(ctx, {});
  await ctx.route(/\/img\/images\/products/, r => r.fulfill({ body: PNG, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' } }));
  await ctx.route(/api\/v2\/product\/\d+/, r => { const u = r.request().url(), c = (u.match(/product\/(\d+)/) || [])[1], D = /beauty/.test(u) ? COS : DB; return r.fulfill({ json: D[c] ? { status: 1, code: c, product: { code: c, ...D[c] } } : { status: 0 } }); });
  await ctx.route(/\/data\/p\/.*\.json/, r => r.fulfill({ status: 404, body: '' })); await ctx.route(/\/data\/meta\.json/, r => r.fulfill({ json: { built: '2026-12-22', products: 5 } }));
  await ctx.route(/\/data\/c\/([a-z_-]+)\.json/, r => { const t = r.request().url().match(/c\/([a-z_-]+)\.json/)[1].replace('_', ':'); const l = Object.entries(DB).filter(([, p]) => (p.categories_hierarchy || []).includes(t)).map(([code, p]) => { const q = { code, ...p }; if (q.ingredients_text_pl) q.ing_ok = 1; delete q.ingredients_text; delete q.ingredients_text_pl; return q; }); return l.length ? r.fulfill({ json: { tag: t, products: l } }) : r.fulfill({ status: 404, body: '' }); });
  await ctx.route(/workers\.dev\/(category|search)/, r => r.fulfill({ json: { products: {} } }));
  await ctx.route(/workers\.dev\/details/, r => { const cs = new URL(r.request().url()).searchParams.get('codes').split(','); return r.fulfill({ json: { ok: true, products: Object.fromEntries(cs.map(c => [c, DB[c] ? { code: c, ...DB[c] } : null])) } }); });
  await ctx.addInitScript(([p, f, look, off, x]) => { if (sessionStorage.getItem('init')) return; sessionStorage.setItem('init', '1'); const S = (k, v) => localStorage.setItem('dcn-' + k, JSON.stringify(v)); S('onboarded', true); S('settings', { guess: false }); S('d-profile', p); S('d-family', f); if (look) S('look', look); S('d-shopoff', off); S('d-perm-asked', true); Object.entries(x).forEach(([k, v]) => S(k, v)); }, [me, fam, look, off, extra]);
  const page = await ctx.newPage(); page.errs = []; page.on('pageerror', e => page.errs.push(e.message)); page.U = `http://localhost:${port}/app/index.html`; page.go = async (c, w = 1100) => { await page.goto(page.U + '#/p/' + c); await page.waitForTimeout(w); }; return page;
}
const b = await chromium.launch(); let bad = 0; const ok = (c, n) => { console.log((c ? '✓ ' : '✗ ') + n); if (!c) bad++; };
const one = s => String(s || '').replace(/\s+/g, ' ').trim(), off = ['me'];
const h1 = p => p.innerText('.n h1').then(one), tiles = p => p.$$eval('.n-tiles .nt', l => l.map(x => x.className.match(/nt-(no|trace|unk|soft|warn|ask|na|mid|yes|plain)/)[1] + ':' + x.innerText.replace(/\s+/g, ' ').replace(' Dlaczego?', '').trim())), foot = p => p.innerText('.n-foot').then(one);
const LS = (p, k) => p.evaluate(x => JSON.parse(localStorage.getItem('dcn-' + x)), k);

// 1. Bez włączenia nic się nie zmienia; link włącza i wyłącza.
{ const p = await mk(b, { fam: FAM, off, look: '' }); await p.go(K.krem);
  ok(await p.locator('.n').count() === 0 && await p.locator('.d-hero').count() === 1 && !(await p.evaluate(() => document.body.className)).includes('look-n') && await p.locator('link[href="n.css"], #nDigits').count() === 0, 'domyślnie stary wygląd, bez nowych stylów i przycisków');
  await p.goto(p.U + '?wyglad=nowy#/p/' + K.krem); await p.waitForTimeout(1300);
  ok(await h1(p) === 'Nie dla Kuby' && !/wyglad/.test(p.url()) && await LS(p, 'look') === 'nowy', 'link ?wyglad=nowy włącza nowy wygląd i znika z adresu');
  await p.click('[data-n=more]'); await p.click('[data-n=look-old]'); await p.waitForTimeout(1300);
  ok(await p.locator('.d-hero').count() === 1 && await LS(p, 'look') === 'stary', '„Wróć do starego wyglądu” działa');
  ok(p.errs.length === 0, 'brak błędów JS ' + p.errs.join()); await p.context().close(); }

// 2. Rodzina: Kuba (orzechy), Ola (cukier), Marek (wegetarianin).
{ const p = await mk(b, { fam: FAM, off }); await p.go(K.krem, 1700);
  ok((await tiles(p)).join(' | ') === 'no:Kuba orzechy laskowe | warn:Ola dużo cukru | yes:Marek bez mięsa', 'krem: ' + (await tiles(p)).join(' | '));
  ok(/^Zamień na: Krem słonecznikowy z kakao sprawdź etykietę Weź mimo to Skanuj$/.test(await foot(p)), 'zamiennik na przycisku: ' + await foot(p));
  await p.go(K.trace); ok(await h1(p) === 'Ślady orzechów' && /^trace:Kuba mogą być orzechy/.test((await tiles(p))[0]) && await foot(p) === 'Biorę mimo śladów Skanuj', 'ślady: ' + (await tiles(p))[0]);
  for (const [k, n] of [[K.milk, 'brak składu, w bazie tylko „mleko”'], [K.de, 'skład po niemiecku'], [K.unk, 'brak składu']]) { await p.go(k); const t = await tiles(p); ok(await h1(p) === 'Nie wiemy' && t[0] === 'unk:Kuba orzechy?' && /^Sfotografuj skład/.test(await foot(p)), n + ': nie wiemy: ' + t.join(' | ')); }
  await p.go(K.full); const t = await tiles(p);
  ok(await h1(p) === 'Sprawdź etykietę' && await p.evaluate(() => getComputedStyle(document.querySelector('.nt-ask')).backgroundColor) === 'rgb(255, 255, 255)' && t[0] === 'ask:Kuba W składzie z bazy nie ma orzechów. Sprawdź etykietę.' && t[1] === 'yes:Ola i Marek mało cukru, bez mięsa' && !/pasuje|%/i.test(await p.innerText('.n')), 'pełny skład: alergik bez „pasuje”, bez procentów: ' + t.join(' | '));
  ok(await foot(p) === 'Sprawdzam etykietę Sprawdzę w domu Skanuj', 'przyciski: ' + await foot(p));
  await p.click('[data-n=label]'); await p.waitForTimeout(200); ok(/orzechy laskowe włoskie migdały/.test(one(await p.innerText('.n-words'))), 'słowa do znalezienia na opakowaniu');
  await p.click('[data-n=label-ok]'); await p.waitForTimeout(400); let sh = (await LS(p, 'shelves')).shelves[0].items.find(i => i.code === K.full);
  ok(sh && sh.checked && /Etykieta sprawdzona/.test((await tiles(p))[0]) && await foot(p) === 'Pokaż listę Skanuj', 'etykieta sprawdzona, produkt w koszyku');
  await p.click('[data-n=undo]'); await p.waitForTimeout(200); ok(!(await LS(p, 'shelves')).shelves[0].items.some(i => i.code === K.full) && await foot(p) === 'Do koszyka Skanuj', '„Cofnij” wyjmuje z koszyka, sprawdzenie zostaje');
  const d = await LS(p, 'd-labels'); d[K.full].at -= 200 * 864e5; await p.evaluate(x => localStorage.setItem('dcn-d-labels', JSON.stringify(x)), d); await p.reload(); await p.waitForTimeout(1200); ok(await h1(p) === 'Sprawdź jeszcze raz', 'po pół roku prosimy jeszcze raz');
  d[K.full].h = 'inny'; await p.evaluate(x => localStorage.setItem('dcn-d-labels', JSON.stringify(x)), d); await p.reload(); await p.waitForTimeout(1200); ok(await h1(p) === 'Skład się zmienił' && /^Sprawdzam etykietę/.test(await foot(p)), 'zmiana wpisu w bazie unieważnia sprawdzenie');
  ok(p.errs.length === 0, 'brak błędów JS ' + p.errs.join()); await p.context().close(); }

// 3. „Dlaczego?”, pełny skład, przycisk „Wstecz” telefonu, zamiana i jej cofnięcie, dawny ekran.
{ const p = await mk(b, { fam: FAM, off }); await p.goto(p.U + '#/polki'); await p.waitForTimeout(400); await p.go(K.krem, 1700);
  await p.click('.n-tiles .nt >> nth=0'); await p.waitForTimeout(200); ok(await p.innerText('mark.m-no') === 'orzechy laskowe 13%' && /Ślady nie wiemy/.test(one(await p.innerText('.n-facts'))), 'Dlaczego: składnik Kuby zaznaczony');
  await p.click('[data-n=who] >> nth=0'); await p.waitForTimeout(200); ok(await p.innerText('mark') === 'cukier' && /56,3 g w 100 g/.test(await p.innerText('.n-txt')), 'Dlaczego: Ola i cukier');
  await p.click('[data-n=full]'); await p.waitForTimeout(200); ok(/orzechy laskowe 13%\s*Kuba: alergia/.test(await p.innerText('.n-rows')) && /539 kcal/.test(await p.innerText('.n table:not(.n-how)')), 'pełny skład i wartości');
  await p.goBack(); await p.waitForTimeout(150); ok(await h1(p) === 'Dlaczego?', 'Wstecz: Dlaczego'); await p.goBack(); await p.waitForTimeout(150); ok(await h1(p) === 'Nie dla Kuby', 'Wstecz: odpowiedź');
  await p.click('[data-n=swap]'); await p.waitForTimeout(1200); let it = (await LS(p, 'shelves')).shelves[0].items.map(i => i.code); ok(/Zamiast: Krem orzechowy/.test(await p.innerText('.n-head')) && it.includes(K.slon), 'zamiana: nowy produkt na liście');
  await p.click('[data-n=unswap]'); await p.waitForTimeout(1200); it = (await LS(p, 'shelves')).shelves[0].items.map(i => i.code); ok(await h1(p) === 'Nie dla Kuby' && !it.includes(K.slon), 'zamiana cofnięta');
  await p.click('[data-n=more]'); await p.click('[data-n=old]'); await p.waitForTimeout(400); ok(await p.locator('.d-hero').count() === 1 && await p.locator('.tabbar').isVisible(), 'dawny ekran produktu dostępny z „Więcej”'); await p.goBack(); await p.waitForTimeout(300); ok(await h1(p) === 'Więcej', 'Wstecz: z powrotem w nowym wyglądzie');
  await p.goBack(); await p.waitForTimeout(200); await p.click('[data-n=leave]'); await p.waitForTimeout(400); ok(/#\/polki/.test(p.url()) && await p.locator('.tabbar').isVisible(), 'Wróć: poprzedni ekran');
  ok(p.errs.length === 0, 'brak błędów JS ' + p.errs.join()); await p.context().close(); }

// 4. Jedna osoba, nowa osoba, kosmetyk, tryb bez ocen, własny składnik.
{ let p = await mk(b, { me: { allergens: ['nuts'], watch: ['sugar'], diet: ['vegetarian'] } }); await p.go(K.krem, 1700);
  ok(await h1(p) === 'Nie dla Ciebie' && (await tiles(p)).join(' | ') === 'no:Orzechy są, a masz alergię | warn:Cukier dużo, 56,3 g | yes:Mięso nie ma', 'jedna osoba: powody zamiast imion: ' + (await tiles(p)).join(' | ')); await p.context().close();
  p = await mk(b, {}); await p.go(K.krem); ok(await h1(p) === 'Dużo cukru i tłuszczu' && /Zamień na/.test(await foot(p)), 'nowa osoba: ' + await h1(p)); await p.go(K.full); ok(await h1(p) === 'Nic w nadmiarze' && /Czego nie jesz\?/.test(await foot(p)), 'nowa osoba, spokojny produkt'); await p.context().close();
  p = await mk(b, { me: { diet: ['vegetarian'] } }); await p.go(K.krem); ok(/^Pasuje, ocena \d+ na\s100$/.test(await h1(p)) && /Ogólna ocena składu: \d+ na 100/.test(await p.innerText('.n')), 'zielona odpowiedź nie ukrywa słabej oceny składu'); await p.context().close();
  p = await mk(b, { fam: FAM, off, me: { noScores: true } }); await p.go(K.krem); const t = await tiles(p); ok(t[0] === 'no:Kuba orzechy laskowe' && t.includes('plain:Cukier 56,3 g w 100 g') && !/dużo cukru/.test(t.join()), 'tryb bez ocen: ' + t.join(' | ')); await p.context().close();
  p = await mk(b, { me: { cosmetic: ['fragrance'] } }); await p.go(K.cos); ok(await h1(p) === 'Uwaga, zapachy' && /limonene, linalool|parfum/i.test((await tiles(p))[0]), 'kosmetyk: ' + (await tiles(p)).join()); await p.context().close();
  p = await mk(b, { fam: FAM, off }); await p.go(K.cos); ok(await h1(p) === 'Sprawdź etykietę' && !/Pasuje/.test(await p.innerText('.n')), 'kosmetyk i alergia: nie udajemy, że sprawdziliśmy'); await p.context().close();
  p = await mk(b, { me: { custom: ['kakao'] } }); await p.go(K.krem, 1500); ok(await h1(p) === 'Nie dla Ciebie', 'własny składnik jest'); await p.go(K.full); ok(await h1(p) === 'Sprawdź etykietę', 'własny składnik: nie widać, sprawdź etykietę');
  ok(p.errs.length === 0, 'brak błędów JS ' + p.errs.join()); await p.context().close(); }

// 3a. Skład po angielsku: mleko zaznaczone, gluten bez udawania pewności, „Skanuj” u góry, komunikat po wejściu z linku.
{ DB[K.nuts] = { ...DB[K.krem], product_name_pl: 'Krem z importu', ingredients_text_pl: '', ingredients_text: 'sugar, palm oil, HAZELNUTS (13%), skimmed MILK powder (8.7%), low-fat cocoa, vanillin.', allergens_tags: ['en:milk', 'en:nuts'] };
  const p = await mk(b, { me: { allergens: ['milk', 'gluten'] } }); await p.go(K.nuts, 1700); ok(await h1(p) === 'Nie dla Ciebie' && /nie jest po polsku/.test(await p.innerText('.n-head')), 'obcy skład: ' + await h1(p));
  await p.click('.nt-no'); await p.waitForTimeout(200); ok(await p.innerText('mark.m-no') === 'skimmed MILK powder' && /Zaznaczone słowo oznacza: mleko/.test(await p.innerText('.n-txt')), 'mleko zaznaczone w angielskim składzie: ' + one(await p.innerText('.n-txt')));
  await p.click('[data-n=who]'); await p.waitForTimeout(200); ok(await p.locator('mark').count() === 0 && /Nie znaleźliśmy w nim glutenu, ale nie mamy pewności/.test(await p.innerText('.n-txt')), 'gluten: ' + one(await p.innerText('.n-txt')));
  await p.click('[data-n=back]'); await p.waitForTimeout(300); const sb = await p.evaluate(() => { const r = document.querySelector('[data-n=scan]').getBoundingClientRect(); return [r.right > innerWidth * .9, r.bottom > innerHeight * .9]; }); ok(sb[0] && sb[1], 'Skanuj w prawym dolnym rogu ' + sb); await p.click('[data-n=scan]'); await p.waitForTimeout(500); ok(await p.locator('#scanner').isVisible(), 'Skanuj otwiera skaner'); ok(p.errs.length === 0, 'brak błędów JS ' + p.errs.join()); await p.context().close();
  const q = await mk(b, { look: '' }); await q.goto(q.U + '?wyglad=nowy'); await q.waitForTimeout(2600); ok(/Nowy wygląd włączony/.test(await q.innerText('#toast')) && !/wyglad/.test(q.url()), 'komunikat po wejściu z linku'); await q.context().close(); }

// 3b. Zgłoszenie z 22.12.2026: zamiast jogurtu 5903767003527 aplikacja proponowała twaróg 5900120070066 osobie z alergią na mleko.
{ const Y = '5903767003527', T = '5900120070066', S = ean('590000000995'), cat = ['en:dairies', 'en:desserts', 'en:yogurts'];
  DB[Y] = { ...base, product_name_pl: 'jogurt pure owoce zboża', nutriscore_grade: 'b', nova_group: 3, allergens_tags: ['en:milk'], categories_hierarchy: cat, ingredients_text_pl: 'jogurt naturalny 60% (mleko, kultury bakterii jogurtowych), przetarte owoce, płatki owsiane 1%, siemię lniane 1%.' };
  DB[T] = { ...base, product_name_pl: 'Twaróg chudy', categories_hierarchy: cat.concat('en:cheeses'), ingredients_text_pl: 'Pasteurised Skimmed Milk, Lactic Acid Bacteria Culture' };
  // Ten sam błąd bez pomocy kategorii: kopia nie wie o mleku, dopiero pełne dane pokazują skład.
  DB[S] = { ...base, product_name_pl: 'Deser z ukrytym mlekiem', categories_hierarchy: ['en:desserts', 'en:plant-based-foods', 'en:yogurts'], ingredients_text_pl: 'woda, mleko w proszku, cukier' };
  for (const look of ['nowy', 'stary']) { const p = await mk(b, { me: { allergens: ['milk', 'gluten'] }, look }); await p.go(Y, 2600); if (look === 'stary') { const c = p.locator('#catBody'); if (await c.count()) await c.scrollIntoViewIfNeeded(); await p.waitForTimeout(1200); }
    const t = one(await p.innerText('body')); ok(!/Twaróg chudy|ukrytym mlekiem/.test(t) && !/Szukam/.test(t), look + ': alergia na mleko, bez twarogu jako zamiennika: ' + t.slice(-160));
    if (look === 'nowy') { ok(await foot(p) === 'Weź mimo to Skanuj', 'bez zamiennika: ' + await foot(p)); await p.click('.nt-no'); await p.waitForTimeout(300); const m = await p.locator('mark').allInnerTexts(); ok(m.join('|') === 'jogurt naturalny 60%|mleko', 'zaznaczone: ' + m.join('|')); ok(await p.evaluate(() => getComputedStyle(document.querySelector('mark')).fontSize === getComputedStyle(document.querySelector('.n-txt')).fontSize), 'zaznaczenie w rozmiarze tekstu'); }
    ok(p.errs.length === 0, 'brak błędów JS ' + p.errs.join()); await p.context().close(); } delete DB[Y]; delete DB[T]; delete DB[S]; }

// 4a. Rodzina bez wykluczeń: co jest w produkcie zamiast „Pasuje wszystkim”, lepszy produkt z konkretem, ocena zawsze widoczna.
{ const F0 = [{ id: 'k', name: 'Kuba', p: {} }, { id: 'o', name: 'Ola', p: {} }]; let p = await mk(b, { fam: F0 }); await p.go(K.krem, 1900);
  ok(await h1(p) === 'Dużo cukru i tłuszczu' && /Ogólna ocena składu: 30 na 100/.test(await p.innerText('.n')), 'bez wykluczeń: ' + await h1(p)); ok(/Zamień na: Krem słonecznikowy z kakao cukier 4,6 g zamiast 56,3 g/.test(await foot(p)), 'lepszy produkt: ' + await foot(p));
  const v = await p.evaluate(() => { const r = document.querySelector('.n-score').getBoundingClientRect(), f = document.querySelector('.n-foot').getBoundingClientRect(); return r.bottom <= f.top + 1; }); ok(v, 'ocena mieści się nad przyciskami');
  await p.click('.n-score button'); await p.waitForTimeout(200); ok(await p.evaluate(() => document.querySelector('.n-scorecard').getBoundingClientRect().top < 400) && /Nutri-Score E\s*0\s*waga 60%/.test(one(await p.innerText('.n-how'))), 'z czego jest ocena'); await p.goBack(); await p.waitForTimeout(200);
  await p.click('[data-n=swap]'); await p.waitForTimeout(1200); ok(await h1(p) === 'Nic w nadmiarze' && /Zamiast: Krem orzechowy/.test(await p.innerText('.n-head')), 'zamiana bez wykluczeń: ' + await h1(p)); await p.click('[data-n=unswap]'); await p.waitForTimeout(1000); ok(await h1(p) === 'Dużo cukru i tłuszczu', 'zamiana cofnięta');
  await p.go(K.cos); ok(!/Pasuje/.test(await h1(p)), 'kosmetyk bez ustawień: ' + await h1(p)); ok(p.errs.length === 0, 'brak błędów JS ' + p.errs.join()); await p.context().close();
  p = await mk(b, { fam: F0, me: { noScores: true } }); await p.go(K.krem, 1500); ok(!/Ogólna ocena|Zamień na/.test(await p.innerText('.n')), 'tryb bez ocen: bez oceny i zamiennika'); await p.context().close(); }

// 5. Nieznany produkt: skład wpisany i ze zdjęcia (atrapa odczytu), nic nie wychodzi na serwer.
{ const p = await mk(b, { fam: FAM, off }), out = []; p.on('request', r => { if (r.method() === 'POST' && !/goatcounter/.test(r.url())) out.push(r.url()); });
  const X = ean('590000000990'), Y = ean('590000000991'); await p.go(X); ok(await h1(p) === 'Nie znamy tego produktu' && /dla Kuby, Oli i Marka/.test(await p.innerText('.nt-ghost')), 'nieznany produkt');
  await p.click('[data-n=type]'); await p.fill('#nText', 'płatki owsiane, miód, pestki dyni'); await p.click('[data-n=type-ok]'); ok(/Zaznacz, czy/.test(await p.innerText('#nMsg')), 'bez odpowiedzi o śladach nie idziemy dalej');
  await p.click('[data-n=tr][data-id=yes]'); await p.click('[data-n=type-ok]'); ok(/Zaznacz, co/.test(await p.innerText('#nMsg')), 'trzeba wskazać, co może zawierać'); await p.click('[data-n=tr-al][data-id=nuts]'); await p.click('[data-n=type-ok]'); await p.waitForTimeout(500);
  ok(await h1(p) === 'Ślady orzechów' && /wpisany przez Ciebie/.test(await p.innerText('.n-head')), 'wpisany skład: ' + (await tiles(p)).join(' | '));
  await p.evaluate(() => { const s = document.createElement('script'); s.textContent = 'window.Tesseract={createWorker:async()=>({recognize:async()=>window.__ocr,terminate:async()=>{}})}'; document.head.appendChild(s); App.loadScript = async () => { }; window.__ocr = { data: { text: 'xx', confidence: 20 } }; });
  await p.evaluate(c => { location.hash = '#/p/' + c; }, Y); await p.waitForTimeout(1300); await p.setInputFiles('#nShot', { name: 's.png', mimeType: 'image/png', buffer: PNG }); await p.waitForTimeout(600); ok(await h1(p) === 'Nie da się przeczytać', 'nieczytelne zdjęcie: nie zgadujemy');
  await p.evaluate(() => { window.__ocr = { data: { text: 'SKŁAD: mąka pszenna, woda, smalec 2%, sól.\nMoże zawierać sezam.', confidence: 88, words: [{ text: 'smalec', confidence: 50 }] } }; }); await p.setInputFiles('#nShot', { name: 's.png', mimeType: 'image/png', buffer: PNG }); await p.waitForTimeout(700);
  ok(await h1(p) === 'Czy tak jest na etykiecie?' && /smalec/.test(await p.innerText('.n-unsure')) && await p.locator('[data-n=tr]').count() === 0, 'odczyt do sprawdzenia, niepewne słowo zaznaczone'); await p.click('[data-n=type-ok]'); await p.waitForTimeout(600);
  const t = await tiles(p); ok(await h1(p) === 'Marek tego nie je' && t[0] === 'soft:Marek jest smalec' && /Skład z Twojego zdjęcia/.test(await p.innerText('.n-head')) && t.some(x => /^ask:Kuba/.test(x)), 'odpowiedź ze zdjęcia: ' + t.join(' | '));
  ok(!out.length, 'nic nie wysłano na serwer ' + out.join()); ok(p.errs.length === 0, 'brak błędów JS ' + p.errs.join()); await p.context().close(); }

// 6. Mały telefon i bardzo duży tekst: nic nie wystaje w bok.
for (const [vp, fs1] of [[{ width: 320, height: 640 }, ''], [{ width: 390, height: 844 }, '200%']]) { const p = await mk(b, { fam: FAM, off, vp });
  await p.go(K.krem, 1500); if (fs1) { await p.addStyleTag({ content: `html{font-size:${fs1}}` }); await p.evaluate(() => App.rerenderProduct()); }
  const wide = async () => p.evaluate(() => [...document.querySelectorAll('.n *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map(e => e.className || e.tagName).slice(0, 4)); const w = [await wide()];
  for (const s of ['.n-tiles .nt >> nth=0', '[data-n=full]']) { await p.click(s); await p.waitForTimeout(600); w.push(await wide()); }
  ok(w.every(x => !x.length), `${vp.width} px ${fs1}: nic nie wystaje ${JSON.stringify(w)}`); await p.context().close(); }
console.log(bad ? bad + ' BŁĘDÓW' : 'wszystko OK'); await b.close(); process.exit(bad ? 1 : 0);
