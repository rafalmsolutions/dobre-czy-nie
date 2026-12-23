// „Nasze produkty” (4.2.0): stałe produkty po nazwie domowej, zmiana składu, pytanie po zakupach.
import { chromium } from 'playwright'; import { mk, K, FAM, DB } from './lib-n.mjs';
let bad = 0; const ok = (n, c, x) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + n + (c ? '' : '  → ' + JSON.stringify(x))); };
const port = +process.env.PORT || 8790, b = await chromium.launch();
const LS = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem('dcn-' + k) || 'null'), k), txt = (p, s) => p.$eval(s, e => e.innerText.replace(/\s+/g, ' ').trim()).catch(() => '');
const day = Date.now() - 41 * 864e5, fav = (code, w, s, o = {}) => ({ code, name: DB[code].product_name_pl, categories: DB[code].categories_hierarchy, pct: null, at: day, w, s, st: day, ...o });
const items = p => p.evaluate(() => App.shelves.shelves[0].items.map(i => ({ n: i.name, c: i.code, q: i.qty, u: i.unit, ck: i.checked })));
const add = async (p, t) => { await p.fill('#nAdd', t); await p.press('#nAdd', 'Enter'); await p.waitForTimeout(450); };

{ // 1. zapamiętanie z „Więcej”, potem „jogurt” na liście
  const p = await mk(b, { fam: FAM, port }); await p.go(K.full); await p.click('[data-n=more]'); await p.waitForTimeout(300);
  await p.click('[data-n=fav]'); await p.waitForTimeout(500);
  ok('pytanie z podpowiedzianą nazwą', (await p.inputValue('#nOurW')) === 'Jogurt', await txt(p, '#nSheet'));
  await p.click('[data-x=oursave]'); await p.waitForTimeout(700); const f = await LS(p, 'd-fav');
  ok('zapisana nazwa i skład', f.length === 1 && f[0].w === 'Jogurt' && /kultury/.test(f[0].s) && f[0].code === K.full, f);
  await p.goto(p.U + '#/polki'); await p.waitForTimeout(500); await p.fill('#nAdd', 'jogu'); await p.waitForTimeout(250);
  ok('podpowiedź po nazwie domowej', /Jogurt naturalny, Testowa|Jogurt Jogurt naturalny/.test(await txt(p, '#scr-shelves .n-list')), await txt(p, '#scr-shelves .n-list'));
  await add(p, '2 jogurty'); let l = await items(p); ok('„2 jogurty” to nasz jogurt, dwie sztuki', l.length === 1 && l[0].c === K.full && l[0].n === 'Jogurt' && l[0].q === 2, l);
  ok('pod nazwą widać, który to', /Jogurt naturalny/.test(await txt(p, '#scr-shelves .nr small')) || /sprawdź|nie/.test(await txt(p, '#scr-shelves .nr small')), await txt(p, '#scr-shelves .n-list'));
  await add(p, 'jogurt'); ok('drugi raz: już jest', (await items(p)).length === 1 && /już jest/.test(await txt(p, '#scr-shelves .n-err')), await items(p));
  await p.fill('#nAdd', ''); await p.waitForTimeout(200); await add(p, 'jogurt grecki'); l = await items(p); ok('„jogurt grecki” to co innego', l.length === 2 && !l[1].c, l);
  await p.click('#scr-shelves .nr-main >> nth=0'); await p.waitForTimeout(500); if (!await p.$('[data-x=anyone]')) { await p.keyboard.press('Escape'); await p.waitForTimeout(500); await p.click('#scr-shelves .nr-main >> nth=1'); await p.waitForTimeout(500); }
  await p.click('[data-x=anyone]'); await p.waitForTimeout(600); l = await items(p); ok('„Tym razem inny produkt” zdejmuje kod', l.every(i => !i.c) && l.some(i => i.n === 'Jogurt' && i.q === 2), l);
  ok('bez błędów JS', !p.errs.length, p.errs); await p.context().close();
}
{ // 2. „samo jogurt”, dyktowanie i kilka rzeczy, inny produkt w sklepie zastępuje stały
  const p = await mk(b, { port, extra: { 'd-fav': [fav(K.full, 'Jogurt', 'mleko pasteryzowane, żywe kultury bakterii.')] } }); await p.goto(p.U + '#/polki'); await p.waitForTimeout(600);
  await p.fill('#nAdd', 'jogurt'); await p.waitForTimeout(250); ok('jest „Dopisz samo”', /Dopisz samo „jogurt” dowolny produkt/.test(await txt(p, '#scr-shelves .nr-new')), await txt(p, '#scr-shelves .nr-new'));
  await p.click('.nr-new [data-x=addtext]'); await p.waitForTimeout(400); let l = await items(p); ok('„samo” dopisuje bez kodu', l.length === 1 && !l[0].c, l);
  await p.evaluate(() => { App.shelves.shelves[0].items = []; App.saveShelves(); App.render(); }); await p.waitForTimeout(200);
  await add(p, 'jogurt, chleb'); l = await items(p); ok('kilka rzeczy naraz', l.length === 2 && l[0].c === K.full && !l[1].c, l);
  const g = await p.evaluate(() => { const s = App.shelves.shelves[0], f = (n, c) => (Shelf.findGeneric(s, { name: n, categories: c }, App.guessCategory, App.looseItem) || {}).name || ''; return [f('Jogurt grecki', ['en:yogurts']), f('Makaron', ['en:pastas'])]; });
  ok('inny jogurt zastąpi stały na liście', g[0] === 'Jogurt' && g[1] === '', g);
  const sh = await p.evaluate(() => Shelf.shareText(App.shareNames(App.shelves.shelves[0]))); ok('wysłana lista mówi, który jogurt', /Jogurt \(Jogurt naturalny/.test(sh), sh);
  ok('bez błędów JS', !p.errs.length, p.errs); await p.context().close();
}
{ // 3. zmiana składu: lista, zakładka Stałe, ekran, „zostaje”, „usuń”
  const p = await mk(b, { fam: FAM, port, extra: { 'd-fav': [fav(K.nuts, 'Chleb', 'mąka pszenna, pestki słonecznika 5%'), fav(K.less, 'Makaron', 'mąka pszenna 99%, woda'), { code: null, name: 'Jajka', at: 1 }] } });
  await p.goto(p.U + '#/historia'); await p.waitForTimeout(1500); const t = await txt(p, '#scr-history');
  ok('nagłówek i zakładki', /^Nasze/.test(t) && /Stałe Ostatnie Pasują nam/.test(t), t); ok('zmieniony osobno, reszta bez zmian', /Zmienił się skład Chleb nie dla Kuby.*Bez zmian Jajka Makaron/.test(t), t);
  await p.click('[data-x=ourchg]'); await p.waitForTimeout(700); const c = await txt(p, '#scr-history');
  ok('kogo dotyczy, co doszło, co zniknęło', /Kuba orzechy laskowe, alergia/.test(c) && /Doszło orzechy laskowe Zniknęło pestki słonecznika/.test(c), c);
  ok('alergen zaznaczony', !!await p.$('.n-diff .m-no'), await p.$eval('.n-diff', e => e.innerHTML)); ok('przy alergii najpierw „innego”', /innego/.test(await txt(p, '#scr-history .n-btn')), await txt(p, '#scr-history .n-btn'));
  await p.click('[data-x=ourkeep]'); await p.waitForTimeout(700); ok('po „zostaje” nie ma już zmiany, ale ostrzeżenie zostaje', !/Zmienił się/.test(await txt(p, '#scr-history')) && /nie dla Kuby/.test(await txt(p, '#scr-history')), await txt(p, '#scr-history'));
  await p.click('#toast [data-x=ourundo]'); await p.waitForTimeout(400); ok('cofnięcie', /Zmienił się/.test(await txt(p, '#scr-history')), await txt(p, '#scr-history'));
  await p.click('[data-x=ourchg]'); await p.waitForTimeout(600); await p.click('[data-x=ourdrop]'); await p.waitForTimeout(700); ok('usunięcie ze stałych', (await LS(p, 'd-fav')).length === 2, await LS(p, 'd-fav'));
  await p.click('[data-x=ouradd] >> nth=0'); await p.waitForTimeout(400); ok('dopisanie z zakładki', (await items(p))[0].n === 'Jajka', await items(p));
  ok('bez błędów JS', !p.errs.length, p.errs); await p.context().close();
}
{ // 4. literówka, procenty i kolejność to nie zmiana; ulubione sprzed zmiany dostają skład
  const p = await mk(b, { port, extra: { 'd-fav': [{ code: K.full, name: 'Jogurt naturalny', categories: ['en:yogurts'], pct: 80, at: 5 }] } }); await p.goto(p.U + '#/historia'); await p.waitForTimeout(1500);
  const f = (await LS(p, 'd-fav'))[0]; ok('dawne ulubione zostają stałymi', /kultury/.test(f.s) && /Moje.*Jogurt/.test(await txt(p, '#scr-history')), [f, await txt(p, '#scr-history')]);
  const r = await p.evaluate(c => { const N = App.N, P = N.prodOf(c), one = (a, z) => { App.store.set('d-fav', [{ code: c, name: 'x', s: a, st: Math.random() }]); P.ingredients = z; return N.ours.changed(c); };
    return [one('mąka pszenna 60%, woda, sól', 'woda, mąka pszenna (62%), sól.'), one('mąka pszena, woda, sól', 'mąka pszenna, woda, sól'), one('mąka pszenna, woda, sól', 'mąka pszenna, woda, sól, cukier'), one('mąka pszenna, woda. Może zawierać orzechy', 'mąka pszenna, woda. Może zawierać orzechy, soję')]; }, K.full);
  ok('procenty i kolejność', r[0] === null, r[0]); ok('literówka', r[1] === null, r[1]); ok('dodany cukier', r[2] && r[2].add.join() === 'cukier' && !r[2].del.length, r[2]); ok('nowe ślady', !!r[3] && r[3].add.length === 1, r[3]);
  const s = await p.evaluate(() => { const s = App.N.ours.same; return [s('jogurt', 'Jogurty'), s('mleka', 'Mleko'), s('woda', 'wódka'), s('ser', 'sernik'), s('jogurt', 'jogurt grecki'), s('masło', 'maślanka')]; }); ok('odmiana nazw', s.join() === 'true,true,false,false,false,false', s);
  await p.context().close();
}
{ // 5. koniec zakupów
  const p = await mk(b, { fam: FAM, port, extra: { 'd-bought': { [K.full]: { name: 'Jogurt naturalny', code: K.full, n: 2, at: 1 } } } });
  for (const c of [K.full, K.less, K.nuts]) { await p.go(c, 800); await p.evaluate(c => { const P = App.currentProduct(); App.addToShelf(P.prod, P.pm, true); const i = App.shelves.shelves[0].items.find(x => x.code === c); if (!i.checked) { const r = Shelf.toggleItem(App.shelves, App.shelves.active, i.id); App.shelves = r.state; App.saveShelves(); App.rememberBought(r.item); } }, c); }
  await p.goto(p.U + '#/polki'); await p.waitForTimeout(700); await p.click('[data-x=finish]'); await p.waitForTimeout(900); const t = await txt(p, '#scr-shelves');
  ok('pytamy o dwa, nie o produkt z alergenem', /Kupujecie to stale\?/.test(t) && (await p.$$('[data-x=oursw]')).length === 2 && !/orzechowa/.test(t.split('stale?')[1] || ''), t); ok('zaznaczony tylko częsty', /Zapamiętaj 1/.test(t), t);
  await p.click(`[data-x=oursw][data-id="${K.less}"]`); await p.waitForTimeout(300); ok('przełącznik zmienia liczbę', /Zapamiętaj 2/.test(await txt(p, '#scr-shelves')), await txt(p, '#scr-shelves'));
  await p.click('[data-x=doneours]'); await p.waitForTimeout(600); ok('zapamiętane oba', (await LS(p, 'd-fav')).map(x => x.w).sort().join() === 'Jogurt,Makaron', await LS(p, 'd-fav'));
  const again = await p.evaluate(c => { App.store.set('d-fav', []); App.store.set('d-ours-no', { [c]: 3 }); const B = App.store.get('d-bought', {}); B[c].n = 4; App.store.set('d-bought', B); const a = App.N.oursAsk([{ code: c }]).length; B[c].n = 6; App.store.set('d-bought', B); return [a, App.N.oursAsk([{ code: c }]).length]; }, K.full);
  ok('po odmowie pytamy dopiero po trzech zakupach', again.join() === '0,1', again); ok('bez błędów JS', !p.errs.length, p.errs); await p.context().close();
}
await b.close(); console.log(bad ? `Błędów: ${bad}` : 'Wszystko OK'); process.exit(bad ? 1 : 0);
