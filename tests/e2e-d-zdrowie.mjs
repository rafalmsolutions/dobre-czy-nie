// „Zdrowie i potrzeby” (4.3.0): zestawy, „na plus”, sól z potasem, prywatność. SHOTS=folder zapisuje zrzuty.
import { chromium } from 'playwright'; import { mk, DB } from './lib-n.mjs';
let bad = 0; const ok = (n, c, x) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + n + (c ? '' : '  → ' + JSON.stringify(x))); };
const port = +process.env.PORT || 8790, b = await chromium.launch(), SH = process.env.SHOTS;
const txt = (p, s) => p.$eval(s, e => e.innerText.replace(/\s+/g, ' ').trim()).catch(() => ''), LS = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem('dcn-' + k) || 'null'), k);
const shot = async (p, n, full) => { if (SH) { await p.waitForTimeout(700); await p.screenshot({ path: `${SH}/${n}.png`, fullPage: !!full }); } };
const add = (c, name, ing, cats, [su, sa, st, f, fi], o) => { DB[c] = { brands: 'Testowa', quantity: '200 g', nutriscore_grade: 'c', nova_group: 3, additives_tags: [], last_modified_t: 1794000000, product_name_pl: name, ingredients_text_pl: ing, categories_hierarchy: cats, nutriments: { sugars_100g: su, salt_100g: sa, 'saturated-fat_100g': st, fat_100g: f, fiber_100g: fi }, ...o }; return c; };
const MAK = add('5900000000502', 'Makrela wędzona', 'makrela 97%, sól, dym wędzarniczy', ['en:fishes', 'en:mackerels'], [0, 2.1, 5.5, 22, 0], { allergens_tags: ['en:fish'] });
const CHL = add('5900000000601', 'Chleb żytni razowy', 'mąka żytnia razowa 58%, woda, sól', ['en:breads'], [2, 1.1, .3, 2, 8.5], { allergens_tags: ['en:gluten'] });
const OWS = add('5900000000700', 'Płatki owsiane', 'płatki owsiane', ['en:breakfast-cereals'], [1, .01, 1.2, 7, 10], { nutriscore_grade: 'a', nova_group: 1, allergens_tags: ['en:gluten'] });
const POT = add('5900000000809', 'Sól o obniżonej zawartości sodu', 'sól 66%, chlorek potasu 34%', ['en:condiments'], [0, 66, 0, 0, 0]);
const LOS = add('5900000001004', 'Filet z łososia', 'łosoś', ['en:fishes', 'en:salmons'], [0, .1, 2.4, 13, 0], { allergens_tags: ['en:fish'] });
const NIC = add('5900000000908', 'Śledź z beczki', 'śledź, sól', ['en:fishes'], [undefined, undefined, undefined, undefined, undefined], { allergens_tags: ['en:fish'] });
const marek = { id: 'm', name: 'Marek', p: {} }, tap = async (p, s) => { await p.click(s); await p.waitForTimeout(150); };

{ const p = await mk(b, { fam: [marek], port, extra: { name: 'Ola', 'd-look-told': true } }); const sent = []; p.on('request', r => sent.push(r.url() + ' ' + (r.postData() || '')));
  await p.goto(p.U + '#/rodzina/m'); await p.waitForTimeout(600); await shot(p, '1-osoba');
  ok('wiersz na stronie osoby', /Zdrowie i potrzeby/.test(await txt(p, '#scr-family .n-menu')), await txt(p, '#scr-family'));
  await tap(p, '#scr-family .n-menu button:first-child'); await p.waitForTimeout(500); await shot(p, '2-pusto');
  const t0 = await txt(p, '#scr-family'); ok('bez nazw chorób, z zastrzeżeniem', !/serce|cukrzyc|nadciśn|cholesterol|zawa/i.test(t0) && /nie jest wyrobem medycznym/.test(t0), t0);
  await tap(p, '[data-x=need][data-id="m|three"]'); let f = (await LS(p, 'd-family') || [])[0];
  ok('zestaw zapisany od razu', f && f.p.needs.join() === 'three' && f.p.watch.join() === 'salt,satfat,sugar', f);
  ok('podgląd: chleb razowy', /Marek średnio soli pełne ziarno/.test(await txt(p, '.n-demo')), await txt(p, '.n-demo')); ok('ostrzeżenie o potasie', /Najpierw zapytaj lekarza.*nerek.*jelit/i.test(await txt(p, '.n-caution')), await txt(p, '.n-caution'));
  await shot(p, '3-zestaw', true);
  await tap(p, '[data-x=needdemo][data-id="4"]'); ok('podgląd: parówki', /dużo soli i tłuszczu/.test(await txt(p, '.n-demo')) && !(await p.$('.n-demo .n-plus')), await txt(p, '.n-demo'));
  await tap(p, '[data-x=needdemo][data-id="1"]'); ok('podgląd: makrela bez plusa', /dużo soli/.test(await txt(p, '.n-demo')) && !(await p.$('.n-demo .n-plus'))); await tap(p, '[data-x=needp][data-id="m|grain"]'); await tap(p, '[data-x=needdemo][data-id="0"]'); ok('wyłączone „pełne ziarno” znika', !/pełne/.test(await txt(p, '.n-demo')), await txt(p, '.n-demo'));
  await tap(p, '[data-x=needp][data-id="m|grain"]'); await tap(p, '[data-x=need][data-id="m|fiber"]'); ok('drugi zestaw dokłada błonnik', /błonnik/.test(await txt(p, '.n-chips:last-of-type')) || !!(await p.$('[data-x=needw][data-id="m|fiber"]')), await txt(p, '#scr-family'));
  await tap(p, '[data-x=need][data-id="m|fiber"]');
  ok('dotyk co najmniej 44 px', await p.$$eval('#scr-family button', l => l.filter(e => e.offsetParent).every(e => e.getBoundingClientRect().height >= 44)));
  await tap(p, '.n-foot [data-x=up]'); await p.waitForTimeout(500); ok('skrót u osoby', /mniej soli, cukru i tłuszczu nasyconego/.test(await txt(p, '#scr-family .n-menu')), await txt(p, '#scr-family .n-menu')); await shot(p, '4-osoba-po');
  await p.go(MAK); ok('makrela: samo ostrzeżenie', /Uwaga, dużo soli/.test(await txt(p, '#scr-product h1')) && !(await p.$('#scr-product .n-plus')), await txt(p, '#scr-product')); await shot(p, '5-makrela');
  await p.go(CHL); await tap(p, '.nt-mid'); await p.waitForTimeout(500); ok('„Dlaczego?” też ma plus', /pełne ziarno/.test(await txt(p, '.nt-head')), await txt(p, '#scr-product')); await shot(p, '6-dlaczego');
  await p.go(CHL); ok('chleb razowy', /pełne ziarno/.test(await txt(p, '.n-tiles')), await txt(p, '#scr-product')); await shot(p, '7-chleb');
  await p.go(OWS); ok('płatki owsiane na zielono', !!(await p.$('.nt-yes .n-plus')) && /Pasuje wszystkim/.test(await txt(p, '#scr-product h1')), await txt(p, '#scr-product')); await shot(p, '8-platki');
  await p.go(POT); ok('sól z potasem: ostrzeżenie', /ma też potas/.test(await txt(p, '.nt-warn')), await txt(p, '#scr-product')); await shot(p, '9-potas'); await tap(p, '.nt-warn'); await p.waitForTimeout(400); ok('i odesłanie do lekarza', /Zapytaj lekarza lub farmaceutę/.test(await txt(p, '#scr-product')), await txt(p, '#scr-product'));
  await p.go(LOS); ok('świeży łosoś: ryba na plus', /ryba/.test(await txt(p, '.n-tiles')), await txt(p, '#scr-product')); await shot(p, '13-losos');
  await p.go(NIC); ok('brak danych: bez plusa', !(await p.$('#scr-product .n-plus'))); ok('brak danych = nie wiemy', /Nie wiemy/i.test(await txt(p, '#scr-product h1')), await txt(p, '#scr-product')); await shot(p, '10-nie-wiemy');
  const out = sent.filter(u => !/^http:\/\/localhost/.test(u)).map(u => decodeURIComponent(u)); ok('wybór nie wychodzi z telefonu', !out.some(u => /needs|three|potrzeb|\/zdrowie|satfat|sugar/i.test(u)), out.filter(u => /needs|three|potrzeb|\/zdrowie|satfat|sugar/i.test(u)));
  ok('bez błędów skryptów', !p.errs.length, p.errs); await p.context().close(); }
{ const p = await mk(b, { fam: [{ id: 'm', name: 'Marek', p: { allergens: ['gluten'], needs: ['three'], watch: ['salt', 'satfat', 'sugar'], plus: ['grain'], nw: ['salt'] } }], port, extra: { name: 'Ola', 'd-look-told': true } });
  await p.go(OWS); ok('alergia: żadnego plusa', /Nie dla|gluten|owsian/i.test(await txt(p, '#scr-product')) && !(await p.$('#scr-product .n-plus')), await txt(p, '#scr-product'));
  await p.go(MAK); ok('alergik przy innym produkcie: też bez plusa', !(await p.$('#scr-product .n-plus')), await txt(p, '#scr-product')); await p.context().close(); }
{ const p = await mk(b, { me: { watch: ['kcal', 'carbs', 'processing', 'palm', 'sweeteners'] }, port, extra: { 'd-look-told': true } }); await p.goto(p.U + '#/rodzina/me/zdrowie'); await p.waitForTimeout(600); await tap(p, '[data-id="me|three"]');
  ok('limit: mówi, co zrobić', /najwyżej 6 rzeczy/.test(await txt(p, '#scr-family .n-err')) && !(await LS(p, 'd-profile') || {}).needs, await txt(p, '#scr-family .n-err')); await p.context().close(); }
{ const p = await mk(b, { me: { needs: ['three'], watch: ['salt', 'satfat', 'sugar'], plus: ['grain', 'fish'], nw: ['salt', 'satfat', 'sugar'] }, port, extra: { 'd-look-told': true } });
  await p.go(CHL); ok('jedna osoba: plus przy pierwszym kaflu', /pełne ziarno/.test(await txt(p, '.nt-mid')) && (await p.$$('#scr-product .n-plus')).length === 1, await txt(p, '#scr-product')); await shot(p, '11-solo'); await p.go(OWS); ok('jedna osoba: pasuje', /Pasuje Ci/.test(await txt(p, '#scr-product h1')) && /pełne ziarno/.test(await txt(p, '.nt-yes')), await txt(p, '#scr-product')); await shot(p, '12-solo-ok');
  await p.goto(p.U + '#/rodzina/me/wazne'); await p.waitForTimeout(500); await p.click('[data-x=watch][data-id="me|salt"]'); await p.waitForTimeout(200); await p.goto(p.U + '#/rodzina/me/zdrowie'); await p.waitForTimeout(500); ok('oba ekrany mówią to samo', (await p.getAttribute('[data-x=needw][data-id="me|salt"]', 'aria-pressed')) === 'false'); await p.context().close(); }
for (const [n, o, w] of [['320', {}, 320], ['ciemny', { dark: true }, 390], ['duzy', {}, 390]]) {
  const p = await mk(b, { fam: [{ id: 'm', name: 'Marek', p: { needs: ['three', 'sugar'], watch: ['salt', 'satfat', 'sugar'], plus: ['grain', 'fish', 'oil', 'nuts', 'beans', 'fiber'], nw: ['salt', 'satfat', 'sugar'] } }], vp: { width: w, height: 760 }, port, extra: { name: 'Ola', 'd-look-told': true }, ...o });
  if (n === 'duzy') await p.addInitScript(() => { const s = () => { document.documentElement.style.fontSize = '32px'; }; if (document.documentElement) s(); else new MutationObserver((m, o) => { if (document.documentElement) { s(); o.disconnect(); } }).observe(document, { childList: true }); });
  for (const [s, h] of [['zdrowie', '#/rodzina/m/zdrowie'], ['odp', '#/p/' + CHL]]) { await p.goto(p.U + h); if (n === 'duzy') await p.reload(); await p.waitForTimeout(1300); const v = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); ok(`${n}: ${s} mieści się`, v[0] <= v[1], v.concat(await p.evaluate(() => [document.body.className, ...[...document.querySelectorAll('.n *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.n-demos')).slice(0, 4).map(e => e.className + ':' + e.textContent.trim().slice(0, 20))]))); await shot(p, `w-${n}-${s}`, s === 'zdrowie'); }
  ok(n + ': bez błędów', !p.errs.length, p.errs); await p.context().close(); }
await b.close(); console.log(bad ? `BŁĘDY: ${bad}` : 'OK'); process.exit(bad ? 1 : 0);
