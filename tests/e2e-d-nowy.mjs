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
  ok(await p.locator('.n').count() === 0 && await p.locator('.d-hero').count() === 1 && !(await p.evaluate(() => document.body.className)).includes('look-n') && await p.locator('link[rel=stylesheet][href="n.css"], #nDigits').count() === 0, 'przy newLook: false stary wygląd, bez nowych stylów i przycisków');
  await p.goto(p.U + '?wyglad=nowy#/p/' + K.krem); await p.waitForTimeout(1300);
  ok(await h1(p) === 'Nie dla Kuby' && !/wyglad/.test(p.url()) && await LS(p, 'look') === 'nowy', 'link ?wyglad=nowy włącza nowy wygląd i znika z adresu');
  await p.goto(p.U + '#/rodzina/ustawienia'); await p.waitForTimeout(400); await p.click('[data-n=look-old]'); await p.waitForTimeout(1300); await p.go(K.krem);
  ok(await p.locator('.d-hero').count() === 1 && await LS(p, 'look') === 'stary', '„Wróć do starego wyglądu” działa');
  ok(p.errs.length === 0, 'brak błędów JS ' + p.errs.join()); await p.context().close(); }

// 2. Rodzina: Kuba (orzechy), Ola (cukier), Marek (wegetarianin).
{ const p = await mk(b, { fam: FAM, off }); await p.go(K.krem, 1700);
  ok((await tiles(p)).join(' | ') === 'no:Kuba orzechy laskowe | warn:Ola dużo cukru | yes:Marek bez mięsa', 'krem: ' + (await tiles(p)).join(' | '));
  ok(/^Zamiennik: Krem słonecznikowy z kakao nie widać orzechów Weź mimo to Skanuj$/.test(await foot(p)), 'zamiennik na przycisku: ' + await foot(p));
  await p.go(K.trace); ok(await h1(p) === 'Ślady orzechów' && /^trace:Kuba mogą być orzechy/.test((await tiles(p))[0]) && await foot(p) === 'Biorę mimo śladów Skanuj', 'ślady: ' + (await tiles(p))[0]);
  for (const [k, n] of [[K.milk, 'brak składu, w bazie tylko „mleko”'], [K.de, 'skład po niemiecku'], [K.unk, 'brak składu']]) { await p.go(k); const t = await tiles(p); ok(await h1(p) === 'Nie wiemy' && t[0] === 'unk:Kuba orzechy?' && /^Sfotografuj skład/.test(await foot(p)), n + ': nie wiemy: ' + t.join(' | ')); }
  await p.go(K.full); const t = await tiles(p);
  ok(await h1(p) === 'Sprawdź etykietę' && await p.evaluate(() => getComputedStyle(document.querySelector('.nt-ask')).backgroundColor) === 'rgb(255, 255, 255)' && t[0] === 'ask:Kuba W składzie z bazy nie ma orzechów. Sprawdź etykietę.' && t[1] === 'yes:Ola i Marek mało cukru, bez mięsa' && !/pasuje|%/i.test(one(await p.innerText('.n'))), 'pełny skład: alergik bez „pasuje”, bez procentów: ' + t.join(' | '));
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
  await p.click('.n-tiles .nt >> nth=0'); await p.waitForTimeout(200); ok(one(await p.innerText('mark.m-no')) === 'orzechy laskowe 13%' && /Ślady nie wiemy/.test(one(await p.innerText('.n-facts'))), 'Dlaczego: składnik Kuby zaznaczony');
  await p.click('[data-n=who] >> nth=0'); await p.waitForTimeout(200); ok(one(await p.innerText('mark')) === 'cukier' && /56,3 g w 100 g/.test(one(await p.innerText('.n-txt'))), 'Dlaczego: Ola i cukier');
  await p.click('[data-n=full]'); await p.waitForTimeout(200); ok(/orzechy laskowe 13%\s*Kuba: alergia/.test(one(await p.innerText('.n-rows'))) && /539 kcal/.test(one(await p.innerText('.n table:not(.n-how)'))), 'pełny skład i wartości');
  await p.goBack(); await p.waitForTimeout(150); ok(await h1(p) === 'Dlaczego?', 'Wstecz: Dlaczego'); await p.goBack(); await p.waitForTimeout(150); ok(await h1(p) === 'Nie dla Kuby', 'Wstecz: odpowiedź');
  await p.click('[data-n=alts]'); await p.waitForTimeout(250); await p.click('[data-n=swap]'); await p.waitForTimeout(1200); let it = (await LS(p, 'shelves')).shelves[0].items.map(i => i.code); ok(/Zamiast: Krem orzechowy/.test(one(await p.innerText('.n-head'))) && it.includes(K.slon), 'zamiana: nowy produkt na liście');
  await p.click('[data-n=unswap]'); await p.waitForTimeout(1200); it = (await LS(p, 'shelves')).shelves[0].items.map(i => i.code); ok(await h1(p) === 'Nie dla Kuby' && !it.includes(K.slon), 'zamiana cofnięta');
  await p.click('[data-n=more]'); await p.waitForTimeout(300); ok(await h1(p) === 'Więcej' && await p.locator('[data-n=cmp]').count() === 1 && await p.locator('[data-n=fill]').count() === 0, 'Więcej: porównanie jest, uzupełniania nie ma, bo produkt jest pełny');
  await p.goBack(); await p.waitForTimeout(200); await p.click('[data-n=leave]'); await p.waitForTimeout(400); ok(/#\/polki/.test(p.url()) && await p.locator('#nNav .n-dock').isVisible() && !await p.locator('.tabbar').isVisible(), 'Wróć: lista zakupów i nowe menu');
  ok(p.errs.length === 0, 'brak błędów JS ' + p.errs.join()); await p.context().close(); }

// 4. Jedna osoba, nowa osoba, kosmetyk, tryb bez ocen, własny składnik.
{ let p = await mk(b, { me: { allergens: ['nuts'], watch: ['sugar'], diet: ['vegetarian'] } }); await p.go(K.krem, 1700);
  ok(await h1(p) === 'Nie dla Ciebie' && (await tiles(p)).join(' | ') === 'no:Orzechy są, a masz alergię | warn:Cukier dużo, 56,3 g | yes:Mięso nie ma', 'jedna osoba: powody zamiast imion: ' + (await tiles(p)).join(' | ')); await p.context().close();
  p = await mk(b, {}); await p.go(K.krem); ok(await h1(p) === 'Dużo cukru i tłuszczu' && /Zamiennik/.test(await foot(p)), 'nowa osoba: ' + await h1(p)); await p.go(K.full); ok(await h1(p) === 'Nic w nadmiarze' && /Czego nie jesz\?/.test(await foot(p)), 'nowa osoba, spokojny produkt'); await p.context().close();
  p = await mk(b, { me: { diet: ['vegetarian'] } }); await p.go(K.krem); ok(/^Pasuje, ocena \d+ na\s100$/.test(await h1(p)) && !/Ogólna ocena składu/.test(one(await p.innerText('.n'))), 'zielona odpowiedź nie ukrywa słabej oceny składu (w nagłówku, bez osobnego paska)'); await p.context().close();
  p = await mk(b, { fam: FAM, off, me: { noScores: true } }); await p.go(K.krem); const t = await tiles(p); ok(t[0] === 'no:Kuba orzechy laskowe' && t.includes('plain:Cukier 56,3 g w 100 g') && !/dużo cukru/.test(t.join()), 'tryb bez ocen: ' + t.join(' | ')); await p.context().close();
  p = await mk(b, { me: { cosmetic: ['fragrance'] } }); await p.go(K.cos); ok(await h1(p) === 'Uwaga, zapachy' && /limonene, linalool|parfum/i.test((await tiles(p))[0]), 'kosmetyk: ' + (await tiles(p)).join()); await p.context().close();
  p = await mk(b, { fam: FAM, off }); await p.go(K.cos); ok(await h1(p) === 'Sprawdź etykietę' && !/Pasuje/.test(one(await p.innerText('.n'))), 'kosmetyk i alergia: nie udajemy, że sprawdziliśmy'); await p.context().close();
  p = await mk(b, { me: { custom: ['kakao'] } }); await p.go(K.krem, 1500); ok(await h1(p) === 'Nie dla Ciebie', 'własny składnik jest'); await p.go(K.full); ok(await h1(p) === 'Sprawdź etykietę', 'własny składnik: nie widać, sprawdź etykietę');
  ok(p.errs.length === 0, 'brak błędów JS ' + p.errs.join()); await p.context().close(); }

// 3a. Skład po angielsku: mleko zaznaczone, gluten bez udawania pewności, „Skanuj” u góry, komunikat po wejściu z linku.
{ DB[K.nuts] = { ...DB[K.krem], product_name_pl: 'Krem z importu', ingredients_text_pl: '', ingredients_text: 'sugar, palm oil, HAZELNUTS (13%), skimmed MILK powder (8.7%), low-fat cocoa, vanillin.', allergens_tags: ['en:milk', 'en:nuts'] };
  const p = await mk(b, { me: { allergens: ['milk', 'gluten'] } }); await p.go(K.nuts, 1700); ok(await h1(p) === 'Nie dla Ciebie' && /nie jest po polsku/.test(one(await p.innerText('.n-head'))), 'obcy skład: ' + await h1(p));
  await p.click('.nt-no'); await p.waitForTimeout(200); ok(one(await p.innerText('mark.m-no')) === 'skimmed MILK powder' && /Zaznaczone słowo oznacza: mleko/.test(one(await p.innerText('.n-txt'))), 'mleko zaznaczone w angielskim składzie: ' + one(await p.innerText('.n-txt')));
  await p.click('[data-n=who]'); await p.waitForTimeout(200); ok(await p.locator('mark').count() === 0 && /Nie znaleźliśmy w nim glutenu, ale nie mamy pewności/.test(one(await p.innerText('.n-txt'))), 'gluten: ' + one(await p.innerText('.n-txt')));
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
    if (look === 'nowy') { ok(await foot(p) === 'Nie znaleźliśmy zamiennika. Weź mimo to Skanuj', 'bez zamiennika: ' + await foot(p)); await p.click('.nt-no'); await p.waitForTimeout(300); const m = await p.locator('mark').allInnerTexts(); ok(m.join('|') === 'jogurt naturalny 60%|mleko', 'zaznaczone: ' + m.join('|')); ok(await p.evaluate(() => getComputedStyle(document.querySelector('mark')).fontSize === getComputedStyle(document.querySelector('.n-txt')).fontSize), 'zaznaczenie w rozmiarze tekstu'); }
    ok(p.errs.length === 0, 'brak błędów JS ' + p.errs.join()); await p.context().close(); } delete DB[Y]; delete DB[T]; delete DB[S]; }

// 3c. Pięć osób po pięć alergii: wszystko na jednym ekranie, nikt nie znika, „Skanuj” zawsze w tym samym miejscu.
{ const A5 = [['milk', 'gluten', 'nuts', 'eggs', 'soy'], ['milk', 'peanuts', 'sesame', 'fish', 'celery'], ['gluten', 'mustard', 'eggs', 'lupin', 'soy'], ['nuts', 'peanuts', 'sesame', 'milk', 'sulphites'], ['fish', 'crustaceans', 'molluscs', 'eggs', 'celery']];
  const F5 = ['Kuba', 'Ola', 'Marek', 'Katarzyna'].map((name, i) => ({ id: 'p' + i, name, p: { allergens: A5[i + 1] } })), N5 = ean('590000000996'), R5 = ean('590000000997');
  DB[N5] = { ...base, product_name_pl: 'Ciastka z orzechami', categories_hierarchy: ['en:biscuits'], ingredients_text_pl: 'mąka pszenna, cukier, masło 12%, orzechy laskowe 8%, jaja, lecytyna sojowa, sól. Może zawierać sezam i orzeszki ziemne.' };
  DB[R5] = { ...base, product_name_pl: 'Ryż', categories_hierarchy: ['en:rices'], ingredients_text_pl: 'ryż brązowy 99%, sól' };
  let p = await mk(b, { me: { allergens: A5[0] }, fam: F5 }); const spot = [], fits = () => p.evaluate(() => { const f = document.querySelector('.n-foot').getBoundingClientRect().top; return [...document.querySelectorAll('.n-tiles .nt')].every(x => x.getBoundingClientRect().bottom <= f + 1); }), at = async () => spot.push(await p.evaluate(() => { const r = document.querySelector('[data-n=scan]').getBoundingClientRect(); return [r.right, r.width, r.height, getComputedStyle(document.querySelector('[data-n=scan]')).backgroundColor].join(); }));
  await p.go(N5, 1700); let t = await tiles(p); ok(await h1(p) === 'Nie dla Was' && t.length === 5 && /Ty mleko, gluten, orzechy i 2 inne/.test(one(t[0])) && t.every(x => /^no:/.test(x)) && await fits(), '5 osób, 5 alergii: ' + t.join(' | ')); await at();
  await p.click('.n-tiles .nt >> nth=0'); await p.waitForTimeout(300); ok(await p.locator('mark.m-no').count() === 5 && await p.locator('.n-pill').count() === 4, 'Dlaczego: 5 składników, 4 pozostałe osoby'); await at();
  await p.go(R5, 1300); t = await tiles(p); ok(t.length === 1 && /^ask:Wszyscy/.test(t[0]) && await fits(), '5 osób, sprawdź etykietę: ' + t.join(' | ')); await at(); await p.click('[data-n=label]'); await p.waitForTimeout(300); ok(await p.locator('.n-wrows li').count() === 14 && /Mleko\s*serwatka[^]*Ty, Kuba, Marek/.test(one(await p.innerText('.n-wrows'))), 'słowa do sprawdzenia według alergenu');
  await p.go(K.unk, 1300); t = await tiles(p); ok(t.length === 1 && /^unk:Wszyscy nie wiemy: mleko/.test(one(t[0])), '5 osób, brak składu: ' + t.join(' | ')); await at(); await p.go(K.cos, 1300); await at();
  ok(new Set(spot).size === 1, '„Skanuj” w jednym miejscu: ' + [...new Set(spot)].join(' / ')); ok(p.errs.length === 0, 'brak błędów JS ' + p.errs.join()); await p.context().close();
  p = await mk(b, { me: { allergens: A5[0] } }); await p.go(N5, 1700); t = await tiles(p); ok(t.length === 1 && /5\s*alergenów są: mleko, gluten, orzechy, jaja i soja/.test(one(t[0])), 'jedna osoba, 5 alergii: ' + t.join(' | ')); await p.click('.nt-no'); await p.waitForTimeout(300); ok(await p.locator('mark.m-no').count() === 5, 'Dlaczego: 5 zaznaczeń'); ok(await p.evaluate(() => { const x = document.querySelector('.nt-head b'), r = document.createRange(); r.selectNodeContents(x); return new Set([...r.getClientRects()].map(q => Math.round(q.top))).size === 1; }), '„5 alergenów” w jednym wierszu'); await p.context().close(); delete DB[N5]; delete DB[R5]; }

// 3d. Zamienniki: Lupka wskazuje jeden, z krótkim powodem i bez liczb; inne tylko do stuknięcia; liczby po „Dlaczego ten?”.
{ const N6 = ean('590000000996'), W = [ean('590000000997'), ean('590000000998'), ean('590000000999')], bi = { ...base, categories_hierarchy: ['en:biscuits'] }, nu = (s, t, o) => ({ sugars_100g: s, 'saturated-fat_100g': t, salt_100g: o, fat_100g: t * 2, 'energy-kcal_100g': 400 });
  DB[N6] = { ...bi, product_name_pl: 'Ciastka z orzechami', nutriscore_grade: 'd', nova_group: 4, nutriments: nu(32, 9, 0.5), ingredients_text_pl: 'mąka pszenna, cukier, masło 12%, orzechy laskowe 8%, sól' };
  DB[W[0]] = { ...bi, product_name_pl: 'Wafle ryżowe', nutriments: nu(1, 0.5, 0.3), ingredients_text_pl: 'ryż brązowy 99%, sól' }; DB[W[1]] = { ...bi, product_name_pl: 'Chrupki kukurydziane', nutriscore_grade: 'b', nutriments: nu(2, 0.4, 0.9), ingredients_text_pl: 'kasza kukurydziana, sól' }; DB[W[2]] = { ...bi, product_name_pl: 'Biszkopty z mlekiem', nutriments: nu(1, 1, 0.1), ingredients_text_pl: 'mąka ryżowa, mleko w proszku, sól' };
  const N7 = ean('590000000995'); DB[N7] = { ...bi, product_name_pl: 'Ciasteczka kokosowe', nutriscore_grade: 'c', nova_group: 3, nutriments: nu(18, 7, 0.2), ingredients_text_pl: 'mąka ryżowa, cukier, wiórki kokosowe, sól' };
  const name = async () => one(await p.innerText('.n-pick h2'));
  const p = await mk(b, { me: { allergens: ['milk', 'gluten', 'nuts'] } }); await p.go(N6, 1900); ok(/^Zamiennik: Ciasteczka kokosowe nie widać mleka, glutenu i orzechów/.test(await foot(p)), 'przycisk: co i dlaczego: ' + await foot(p));
  const moves = async s => { await p.evaluate(x => document.querySelector(x).click(), s); return p.evaluate(() => [document.querySelectorAll('.n-ghost').length, document.querySelector('.n-foot').getAnimations().length, document.querySelector('.n h1').textContent]); };
  const g1 = await moves('[data-n=alts]'); await p.waitForTimeout(700); ok(g1[0] === 2 && g1[1] === 0 && g1[2] === 'Nasz wybór' && await p.locator('.n-ghost').count() === 0, 'przejście: nowy ekran od razu w dokumencie, dolne przyciski stoją, ślady znikają: ' + g1);
  await p.goBack(); await p.waitForTimeout(500); await p.emulateMedia({ reducedMotion: 'reduce' }); const g2 = await moves('[data-n=alts]'); ok(g2[0] === 0, 'ograniczone animacje: bez przejścia'); await p.emulateMedia({ reducedMotion: 'no-preference' });
  await p.waitForTimeout(300); const t = one(await p.innerText('.n'));
  ok(await name() === 'Ciasteczka kokosowe' && /Nie widać mleka, glutenu i orzechów Podobny rodzaj Mniej cukru/.test(t) && !/\d g, teraz|100 g/.test(t.replace('150 g', '')) && /sprawdź etykietę/.test(t), 'jeden wybór, podobny do ciastek, bez liczb: ' + t.slice(0, 260));
  const o = (await p.locator('.n-others button').allInnerTexts()).map(one); ok(o.length === 2 && !o.some(x => /Biszkopty/.test(x)) && new Set(o.map(x => x.replace(/^.*(mniej|wyższa|podobny)/, '$1'))).size === 2, 'dwa inne, każdy z innym powodem: ' + o.join(' | '));
  await p.click('[data-n=altwhy]'); await p.waitForTimeout(200); ok(/cukier 18 g 32 g/.test(one(await p.innerText('.n-pickwhy'))) && /Smaku i ceny nie znamy/.test(one(await p.innerText('.n-pickwhy'))), 'liczby i zasada wyboru na żądanie');
  await p.click('[data-n=see]'); await p.waitForTimeout(1300); ok(/Ciasteczka/.test(one(await p.innerText('.n-name'))), 'cały skład: ekran produktu bez zamiany'); await p.goBack(); await p.waitForTimeout(1900); ok(await name() === 'Ciasteczka kokosowe', '„Wstecz” wraca do wyboru');
  await p.click('.n-others button:has-text("Chrupki")'); await p.waitForTimeout(250); ok(await name() === 'Chrupki kukurydziane' && await h1(p) === 'Twój wybór' && /Więcej soli/.test(one(await p.innerText('.n-pick'))) && !/Podobny rodzaj/.test(one(await p.innerText('.n-pick'))), 'stuknięcie zmienia wybór i mówi, co jest gorsze');
  await p.click('[data-n=swap]'); await p.waitForTimeout(1500); ok(/Chrupki/.test(one(await p.innerText('.n-name'))) && /Zamiast: Ciastka/.test(one(await p.innerText('.n-head'))), 'zamiana na wybrany'); await p.goBack(); await p.waitForTimeout(1300); ok(await p.locator('.n-tiles').count() === 1 && /Ciastka z orzechami/.test(one(await p.innerText('.n-name'))), '„Wstecz” po zamianie: odpowiedź');
  ok(p.errs.length === 0, 'brak błędów JS ' + p.errs.join()); await p.context().close();
  // to, co już kupowane, przed podobnym i przed wyższą oceną
  const q = await mk(b, { me: { allergens: ['milk', 'gluten', 'nuts'] } }); await q.goto(q.U + '#/polki'); await q.waitForTimeout(300); await q.evaluate(c => localStorage.setItem('dcn-d-bought', JSON.stringify({ [c]: { name: 'Chrupki kukurydziane', code: c, n: 2, at: Date.now() } })), W[1]); await q.reload(); await q.waitForTimeout(500); await q.go(N6, 1900); ok(/^Zamiennik: Chrupki/.test(await foot(q)), 'najpierw to, co już kupowane: ' + await foot(q)); await q.context().close();
  [N6, N7, ...W].forEach(c => delete DB[c]); }

// 3e. Zgłoszone na żywych danych: w wąskiej kategorii nic nie pasuje, zamiennik jest dopiero w szerszej („musli z owocami” → „musli”).
{ const wide = ['en:breakfast-cereals', 'en:mueslis'], nar = wide.concat('en:mueslis-with-fruits'), cs = Array.from({ length: 10 }, (_, i) => ean('59000000088' + i));
  cs.slice(0, 9).forEach((c, i) => { DB[c] = { ...base, categories_hierarchy: nar, product_name_pl: 'Musli z owocami i orzechami ' + i, ingredients_text_pl: 'płatki owsiane, rodzynki, orzechy laskowe 8%' }; });
  DB[cs[9]] = { ...base, categories_hierarchy: wide, product_name_pl: 'Musli owocowe', ingredients_text_pl: 'płatki owsiane, rodzynki, suszone śliwki' };
  const p = await mk(b, { me: { allergens: ['nuts'] } }); await p.go(cs[0], 2500); ok(/^Zamiennik: Musli owocowe nie widać orzechów/.test(await foot(p)), 'szuka szerzej, gdy w wąskiej kategorii nic nie pasuje: ' + await foot(p)); await p.context().close();
  delete DB[cs[9]]; const q = await mk(b, { me: { allergens: ['nuts'] } }); await q.go(cs[0], 2500); ok(/^Nie znaleźliśmy zamiennika\. Weź mimo to Skanuj/.test(await foot(q)), 'bez zamiennika mówimy to wprost: ' + await foot(q)); ok(q.errs.length === 0, 'brak błędów JS ' + q.errs.join()); await q.context().close(); cs.forEach(c => delete DB[c]); }

// 4a. Rodzina bez wykluczeń: co jest w produkcie zamiast „Pasuje wszystkim”, lepszy produkt z konkretem, ocena zawsze widoczna.
{ const F0 = [{ id: 'k', name: 'Kuba', p: {} }, { id: 'o', name: 'Ola', p: {} }]; let p = await mk(b, { fam: F0 }); await p.go(K.krem, 1900);
  ok(await h1(p) === 'Dużo cukru i tłuszczu' && /Ogólna ocena składu: 30 na 100/.test(one(await p.innerText('.n'))), 'bez wykluczeń: ' + await h1(p)); ok(/Zamiennik: Krem słonecznikowy z kakao cukier 4,6 g zamiast 56,3 g/.test(await foot(p)), 'lepszy produkt: ' + await foot(p));
  const v = await p.evaluate(() => { const r = document.querySelector('.n-score').getBoundingClientRect(), f = document.querySelector('.n-foot').getBoundingClientRect(); return r.bottom <= f.top + 1; }); ok(v, 'ocena mieści się nad przyciskami');
  await p.click('.n-score button'); await p.waitForTimeout(200); ok(await p.evaluate(() => document.querySelector('.n-scorecard').getBoundingClientRect().top < 400) && /Nutri-Score E\s*0\s*waga 60%/.test(one(await p.innerText('.n-how'))), 'z czego jest ocena'); await p.goBack(); await p.waitForTimeout(200);
  await p.click('[data-n=alts]'); await p.waitForTimeout(250); await p.click('[data-n=swap]'); await p.waitForTimeout(1200); ok(await h1(p) === 'Nic w nadmiarze' && /Zamiast: Krem orzechowy/.test(one(await p.innerText('.n-head'))), 'zamiana bez wykluczeń: ' + await h1(p)); await p.click('[data-n=unswap]'); await p.waitForTimeout(1000); ok(await h1(p) === 'Dużo cukru i tłuszczu', 'zamiana cofnięta');
  await p.go(K.cos); ok(!/Pasuje/.test(await h1(p)), 'kosmetyk bez ustawień: ' + await h1(p)); ok(p.errs.length === 0, 'brak błędów JS ' + p.errs.join()); await p.context().close();
  p = await mk(b, { fam: F0, me: { noScores: true } }); await p.go(K.krem, 1500); ok(!/Ogólna ocena|Zamienni/.test(one(await p.innerText('.n'))), 'tryb bez ocen: bez oceny i zamiennika'); await p.context().close(); }

// 5. Nieznany produkt: skład wpisany i ze zdjęcia (atrapa odczytu), nic nie wychodzi na serwer.
{ const p = await mk(b, { fam: FAM, off }), out = []; p.on('request', r => { if (r.method() === 'POST' && !/goatcounter/.test(r.url())) out.push(r.url()); });
  const X = ean('590000000990'), Y = ean('590000000991'); await p.go(X); ok(await h1(p) === 'Nie znamy tego produktu' && /dla Kuby, Oli i Marka/.test(one(await p.innerText('.nt-ghost'))), 'nieznany produkt');
  await p.click('[data-n=type]'); await p.fill('#nText', 'płatki owsiane, miód, pestki dyni'); await p.click('[data-n=type-ok]'); ok(/Zaznacz, czy/.test(one(await p.innerText('#nMsg'))), 'bez odpowiedzi o śladach nie idziemy dalej');
  await p.click('[data-n=tr][data-id=yes]'); await p.click('[data-n=type-ok]'); ok(/Zaznacz, co/.test(one(await p.innerText('#nMsg'))), 'trzeba wskazać, co może zawierać'); await p.click('[data-n=tr-al][data-id=nuts]'); await p.click('[data-n=type-ok]'); await p.waitForTimeout(500);
  ok(await h1(p) === 'Ślady orzechów' && /wpisany przez Ciebie/.test(one(await p.innerText('.n-head'))), 'wpisany skład: ' + (await tiles(p)).join(' | '));
  await p.evaluate(() => { const s = document.createElement('script'); s.textContent = 'window.Tesseract={createWorker:async()=>({recognize:async()=>window.__ocr,terminate:async()=>{}})}'; document.head.appendChild(s); App.loadScript = async () => { }; window.__ocr = { data: { text: 'xx', confidence: 20 } }; });
  await p.evaluate(c => { location.hash = '#/p/' + c; }, Y); await p.waitForTimeout(1300); await p.setInputFiles('#nShot', { name: 's.png', mimeType: 'image/png', buffer: PNG }); await p.waitForTimeout(600); ok(await h1(p) === 'Nie da się przeczytać', 'nieczytelne zdjęcie: nie zgadujemy');
  await p.evaluate(() => { window.__ocr = { data: { text: 'SKŁAD: mąka pszenna, woda, smalec 2%, sól.\nMoże zawierać sezam.', confidence: 88, words: [{ text: 'smalec', confidence: 50 }] } }; }); await p.setInputFiles('#nShot', { name: 's.png', mimeType: 'image/png', buffer: PNG }); await p.waitForTimeout(700);
  ok(await h1(p) === 'Czy tak jest na etykiecie?' && /smalec/.test(one(await p.innerText('.n-unsure'))) && await p.locator('[data-n=tr]').count() === 0, 'odczyt do sprawdzenia, niepewne słowo zaznaczone'); await p.click('[data-n=type-ok]'); await p.waitForTimeout(600);
  const t = await tiles(p); ok(await h1(p) === 'Marek tego nie je' && t[0] === 'soft:Marek jest smalec' && /Skład z Twojego zdjęcia/.test(one(await p.innerText('.n-head'))) && t.some(x => /^ask:Kuba/.test(x)), 'odpowiedź ze zdjęcia: ' + t.join(' | '));
  ok(!out.length, 'nic nie wysłano na serwer ' + out.join()); ok(p.errs.length === 0, 'brak błędów JS ' + p.errs.join()); await p.context().close(); }

// 6. Mały telefon i bardzo duży tekst: nic nie wystaje w bok.
for (const [vp, fs1] of [[{ width: 320, height: 640 }, ''], [{ width: 390, height: 844 }, '200%']]) { const p = await mk(b, { fam: FAM, off, vp });
  await p.go(K.krem, 1500); if (fs1) { await p.addStyleTag({ content: `html{font-size:${fs1}}` }); await p.evaluate(() => App.rerenderProduct()); }
  const wide = async () => p.evaluate(() => [...document.querySelectorAll('.n *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map(e => e.className || e.tagName).slice(0, 4)); const w = [await wide()];
  for (const s of ['.n-tiles .nt >> nth=0', '[data-n=full]']) { await p.click(s); await p.waitForTimeout(600); w.push(await wide()); }
  ok(w.every(x => !x.length), `${vp.width} px ${fs1}: nic nie wystaje ${JSON.stringify(w)}`); await p.context().close(); }
console.log(bad ? bad + ' BŁĘDÓW' : 'wszystko OK'); await b.close(); process.exit(bad ? 1 : 0);
