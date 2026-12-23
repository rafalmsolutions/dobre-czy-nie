// Odczyt składu ze zdjęcia (app/label.js). Uruchom: node tests/unit-label.cjs
const fs = require('fs'), vm = require('vm'), path = require('path'); const ctx = { console, Intl, URL, setTimeout }; vm.createContext(ctx);
for (const f of ['data.js', 'core.js', 'label.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../app', f), 'utf8').replace(/^'use strict';/m, ''), ctx, { filename: f });
const L = vm.runInContext('Label', ctx); let bad = 0, n = 0; const ok = (c, t) => { n++; if (!c) { bad++; console.log('✗ ' + t); } };
const P = (text, conf = 85) => ({ text, conf, words: text.split(/\s+/).map(t => ({ t, c: 90, b: [0, 0, .1, .1] })), lines: text.split('\n').map((t, i) => ({ t, b: [0, i / 10, 1, (i + 1) / 10] })) });
const A = 'Bułka z ziarnami\nSkładniki: mąka pszenna 58%, woda, orzechy laskowe, sól.\nMoże zawierać: sezam, mleko.\nMasa netto: 80 g. Najlepiej spożyć przed: data na opakowaniu.';
let r = L.merge([P(A), P(A)], []);
ok(/^mąka pszenna/.test(r.text) && !/Masa|Bułka/.test(r.text) && /mleko\.?$/.test(r.text), 'od „Składniki” do „może zawierać”: ' + r.text);
ok(r.found.nuts === 'fail' && r.found.gluten === 'fail' && r.found.milk === 'trace' && r.found.sesame === 'trace' && r.found.fish === 'no', 'stany alergenów');
// jeden odczyt gubi alergen, drugi go widzi
r = L.merge([P(A.replace('orzechy laskowe', 'om7hy lxsxuwe'), 90), P(A, 70)], []); ok(r.found.nuts === 'fail' && L.status(r.text, { key: 'nuts' }) === 'fail', 'alergen z drugiego odczytu trafia do składu: ' + r.text);
r = L.merge([P(A.replace('mleko', 'mxxko'), 90), P(A, 70)], []); ok(r.found.milk === 'trace' && L.status(r.text, { key: 'milk' }) === 'trace', 'ślady z drugiego odczytu zostają śladami: ' + r.text);
r = L.merge([P(A.replace('Może zawierać:', 'Mxzx zxwxerxć'), 90), P(A, 70)], []); ok(r.found.milk === 'trace', 'zgubiony napis „może zawierać”: ślady, nie skład');
r = L.merge([P('Składniki: mąka pszenna, mleko w proszku, cukier, sól, woda', 90), P('Składniki: mąka pszenna, xxxko w proszku, cukier, sól, woda', 70)], []); ok(r.found.milk === 'fail', 'alergen bez „może zawierać”: jest');
r = L.merge([P('Składniki: cukier, mleko w proszku, sól. Może zawierać orzechy.', 90), P('Składniki: cukier, mxxxko w prxszku. Może zawierać orzechy, mleko.', 70)], []); ok(r.found.milk === 'fail', 'gdy jeden odczyt widzi alergen w składzie, a drugi w śladach: jest w składzie');
// nieczytelne
ok(L.merge([P(A, 40), P(A, 49)], []).bad && L.merge([P('mk1 .. 8', 95), P('', 95)], []).bad && L.merge([], []).bad, 'pewność poniżej 50 albo za mało liter = nieczytelne'); ok(!L.merge([P(A, 40), P(A, 60)], []).bad, 'wystarczy jeden dobry odczyt');
// ucinanie końca nie gubi „może zawierać”
ok(L.tail('mąka pszenna, cukier, sól morska, woda. Przechowywać w suchym miejscu. Może zawierać orzechy. Producent: Dolina') === 'mąka pszenna, cukier, sól morska, woda. Może zawierać orzechy.', '„może zawierać” po przechowywaniu: ' + L.tail('mąka pszenna, cukier, sól morska, woda. Przechowywać w suchym miejscu. Może zawierać orzechy. Producent: Dolina'));
ok(L.tail('mąka, woda') === 'mąka, woda', 'krótki skład bez zmian'); ok(L.cut('Ingredients: flour. Skład: mąka pszenna, woda, drożdże, sól') === 'mąka pszenna, woda, drożdże, sól', 'polski skład na wielojęzycznej etykiecie'); ok(L.cut('mąka pszenna, woda. Skład') === 'mąka pszenna, woda. Skład', '„Skład” na końcu nie ucina wszystkiego');
// słowa podobne
const D = (t, k, own) => L.doubts(L.merge([P(t), P(t)], own ? [own] : []), own ? [{ own: true, key: 'c:' + own, word: own }] : k.map(key => ({ key }))).map(d => d.ask);
ok(D('Składniki: mąka pszenna, GRCYCY nasiona, sól, woda', ['mustard']).join() === 'gorczyca', 'GRCYCY → gorczyca'); ok(D('Składniki: cukier, orzcchy, sól, woda, kakao', ['nuts']).join() === 'orzechy', 'orzcchy → orzechy'); ok(D('Składniki: cukier, m1eko, sól, woda, kakao, olej', ['milk']).join() === 'mleko', 'm1eko → mleko'); ok(D('Składniki: cukier, se2am sezarn, woda, kakao', ['sesame']).join() === 'sezam', 'sezarn → sezam');
ok(D(A, ['nuts', 'gluten', 'milk', 'sesame']).length === 0, 'o znalezione nie pytamy'); ok(D(A, ['fish', 'celery', 'mustard', 'lupin', 'eggs', 'peanuts', 'soy']).length === 0, 'zwykły skład bez zbędnych pytań: ' + D(A, ['fish', 'celery', 'mustard', 'lupin', 'eggs', 'peanuts', 'soy']));
ok(D('Składniki: mieszanka ziół, pieczarki, porzeczki, koncentrat soków, mleczan sodu, żółty barwnik, sól, lubczyk', L.KEYS).length === 0, 'zwykłe słowa podobne do alergenów: ' + D('Składniki: mieszanka ziół, pieczarki, porzeczki, koncentrat soków, mleczan sodu, żółty barwnik, sól, lubczyk', L.KEYS));
ok(D('Składniki: kukurvdza, sól, woda, olej słonecznikowy', [], 'kukurydza').join() === 'kukurydza', 'własny składnik też'); ok(L.merge([P('Składniki: kukurydza, sól, woda, olej rzepakowy')], ['kukurydza']).found['c:kukurydza'] === 'fail', 'własny składnik znaleziony');
for (const k of L.KEYS) { const t = L.confirm('mąka kukurydziana, woda, sól. Może zawierać: xyz.', { ask: L.ASK[k] }); ok(L.status(t, { key: k }) === 'fail', 'po „Tak” alergen jest w składzie, nie w śladach: ' + k + ' ' + t); }
ok(L.area(P(A)).length === 2, 'zaznaczenie: tylko linie składu'); ok(!/\(\?<[=!]/.test(fs.readFileSync(path.join(__dirname, '../app/label.js'), 'utf8')), 'bez zapisu, którego nie znają starsze iPhone’y');
{ const w = (t, c, x) => ({ t, c, b: [x, .1, x + .1, .2] }), z = [[0, .1, 1, .2]]; ok(L.unread({ words: [w('cukier', 90, 0), w('mxkxa', 30, .2), w('sxl', 20, .4), w('wzda', 40, .6)] }, [{ words: [w('woda', 85, .6)] }], z).length === 1, 'niedoczytane: bez krótkich i bez przeczytanych w drugim odczycie'); ok(!L.unread({ words: [w('mxkxa', 30, .2)] }, [], [[0, .5, 1, .6]]).length, 'niedoczytane: tylko w składzie'); }
console.log(bad ? bad + ' BŁĘDÓW z ' + n : 'OK, ' + n + ' testów'); process.exit(bad ? 1 : 0);
