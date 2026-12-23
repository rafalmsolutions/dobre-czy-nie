/* Lupka – odczyt składu ze zdjęcia (4.4.0): czysta logika, bez ekranów (testy: tests/unit-label.cjs).
   Zdjęcie czytamy dwa razy: zwykłe i z wyrównanym światłem. Na 66 etykietach z Open Food Facts jeden odczyt znajdował 66 z 74 alergenów, dwa razem 72 z 74.
   Zasada: w razie wątpliwości ostrzegamy albo pytamy, nigdy nie zakładamy, że alergenu nie ma. */
'use strict';
const Label = (() => {
  const MIN_CONF = 50, KEYS = PROFILE_OPTIONS.allergens.map(o => o.key);
  const letters = s => String(s || '').replace(/[^A-Za-zÀ-ž]/g, '').length;
  const tidy = raw => String(raw || '').replace(/\r/g, '').replace(/-\n/g, '').replace(/\n+/g, ' ').replace(/\s{2,}/g, ' ').trim();
  /* Od polskiego „Skład / Składniki”. Obcojęzycznego nagłówka nie szukamy: na wielojęzycznej etykiecie ucięłoby to polski skład. */
  function cut(s) {
    const i = fold(s).search(/(^|[^a-z])sklad(niki)?([^a-z]|$)/), t = (i > 0 ? s.slice(i) : s).replace(/^[^A-Za-zÀ-ž]*sk[łl]ad(niki)?\s*[:.;]?\s*/i, '');
    return letters(t) >= 25 ? t.trim() : s;
  }
  /* Po składzie bywa „Masa netto…”, „Przechowywać…”. Ucinamy, ale „może zawierać” zostaje, gdziekolwiek stoi. */
  const STOP = /(masa netto|najlepiej spoz|nalezy spoz|spozyc przed|przechowyw|wartosc odzyw|wartosci odzyw|informacja (o wart|zywien)|producent|wyprodukowan|dystrybut|numer partii|nr partii|sposob przygot|kraj pochodz)/;
  function tail(s) {
    const f = fold(s); if (f.length !== s.length) return s; const i = f.search(STOP); if (i < 25) return s;
    const at = traceAt(s.slice(i)), head = s.slice(0, i).replace(/[\s,;(]+$/, ''); if (at < 0) return head;
    const rest = s.slice(i + at), j = fold(rest).search(STOP); return head.replace(/\.?$/, '. ') + (j > 15 ? rest.slice(0, j).trim() : rest);
  }
  const good = p => !!p && p.conf >= MIN_CONF && letters(p.text) >= 12;
  /* Alergen (albo własny składnik) w tekście: 'fail' jest, 'trace' może być, 'no' nie widać. */
  function status(text, it) {
    const p = normalizeProduct({ code: '1', product_name_pl: 'x', ingredients_text_pl: text, categories_hierarchy: [] }, 'off');
    const m = matchProfile(p, analyze(p), cleanProfile(it.own ? { custom: [it.word] } : { allergens: [it.key] }));
    return m.fails.length ? 'fail' : m.traces.length ? 'trace' : 'no';
  }
  /* Wspólny wynik obu odczytów. „Jest w składzie” wygrywa zawsze, chyba że w tym odczycie zginął sam napis „może zawierać”, a drugi go widzi. */
  const verdict = (ok, it) => { const l = ok.map(p => { const t = tidy(p.text), x = status(t, it); return x === 'fail' && traceAt(t) < 0 ? 'fail?' : x; }); return l.includes('fail') ? 'fail' : l.includes('trace') ? 'trace' : l.includes('fail?') ? 'fail' : 'no'; };
  const words = p => (p.words || []).filter(w => w && w.t);
  const hits = (p, it) => words(p).filter(w => status(w.t, it) === 'fail' || (it.key === 'peanuts' && /^(orzesz|ziemn)/.test(fold(w.t))));

  function insert(text, add, trace) {
    const at = traceAt(text), a = at >= 0 ? text.slice(0, at).replace(/[\s.,;]+$/, '') : text.replace(/[\s.,;]+$/, ''), b = at >= 0 ? text.slice(at).trim() : '';
    if (!trace) return a + ', ' + add + '.' + (b ? ' ' + b : '');
    return b ? a + '. ' + b.replace(/[\s.,;]+$/, '') + ', ' + add + '.' : a + '. Może zawierać: ' + add + '.';
  }
  const nameOf = it => it.own ? it.word : (PROFILE_OPTIONS.allergens.find(o => o.key === it.key) || {}).label.toLowerCase();
  /* passes: [{ text, conf, words: [{ t, c, b }], lines: [{ t, b }] }], own: własne składniki rodziny. Zwraca { bad } albo { text, found: { klucz: stan }, passes }. */
  function merge(passes, own) {
    const ok = (passes || []).filter(good); if (!ok.length) return { bad: true };
    const max = Math.max(...ok.map(p => letters(p.text))), main = ok.slice().sort((a, b) => b.conf * Math.min(1, letters(b.text) / max * 1.15) - a.conf * Math.min(1, letters(a.text) / max * 1.15))[0];
    let text = tail(cut(tidy(main.text))); const found = {};
    KEYS.map(key => ({ key })).concat((own || []).map(word => ({ own: true, key: 'c:' + word, word }))).forEach(it => {
      const all = verdict(ok, it); found[it.key] = all; if (all === 'no') return;
      const now = status(text, it); if (now === all || now === 'fail') return;
      const w = ok.flatMap(p => hits(p, it))[0]; text = insert(text, w && w.t.length > 3 ? w.t.toLowerCase().replace(/[^a-zà-ž-]/g, '') : nameOf(it), all === 'trace');
      if (status(text, it) === 'no') text = insert(text, nameOf(it), all === 'trace');
    });
    return { text, found, passes: ok };
  }

  /* ---------- Słowa podobne do alergenu („GRCYCY” zamiast „gorczycy”) ----------
     Pytamy o nie człowieka, nawet gdy czytnik jest pewny odczytu. */
  const NEAR = { gluten: ['pszen', 'pszenic', 'jeczmie', 'gluten', 'orkisz', 'zytni', 'owsian'], milk: ['mleko', 'mleka', 'mleczn', 'serwatk', 'smietan', 'laktoz', 'maslan'], eggs: ['jajka', 'jajeczn', 'zoltk'], nuts: ['orzech', 'migdal', 'laskow', 'nerkowc', 'pistacj'],
    peanuts: ['orzeszk', 'arachid', 'fistaszk'], soy: ['sojow', 'sojowe', 'soja', 'soje'], sesame: ['sezam'], celery: ['seler'], mustard: ['gorczyc', 'musztard'], sulphites: ['siarczyn'], fish: ['losos', 'dorsz', 'tunczyk', 'makrel'], crustaceans: ['skorupiak', 'krewet'], molluscs: ['mieczak'], lupin: ['lubin'] };
  const ASK = { gluten: 'pszenica', milk: 'mleko', eggs: 'jaja', nuts: 'orzechy', peanuts: 'orzeszki ziemne', soy: 'soja', sesame: 'sezam', celery: 'seler', mustard: 'gorczyca', sulphites: 'siarczyny', fish: 'ryby', crustaceans: 'skorupiaki', molluscs: 'mięczaki', lupin: 'łubin' };
  const FIX = { 0: 'o', 1: 'l', 3: 'e', 4: 'a', 5: 's', 6: 'g', 8: 'b', '|': 'l', '!': 'l', '€': 'e', '$': 's' };
  const norm = t => { const s = fold(t); return (/[a-z]{2}/.test(s) ? s.replace(/[013456 8|!€$]/g, c => FIX[c] || c) : s).replace(/[^a-z]/g, ''); };
  function dist(a, b) { let r = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(r[j] + 1, n[j - 1] + 1, r[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); r = n; } return r[b.length]; }
  function near(tok, stem) {
    const L = stem.length, d = L >= 7 ? 2 : 1; if (tok.length < L - d || tok.length > L + (L < 5 ? 1 : tok[0] === stem[0] ? 6 : 2)) return 9; let m = 9;
    for (let k = L - d; k <= L + d; k++) if (k <= tok.length || k === L - d) m = Math.min(m, dist(tok.slice(0, k), stem));
    return m <= d ? m : 9;
  }
  /* Zwykłe słowa z polskich składów, które są o literę od alergenu (sprawdzone na 4114 słowach z bazy i na słowach z opakowań). */
  const PLAIN = new Set('mieszanka mieszanina mieszance mieszanki pieczarki pieczarka porzeczki porzeczka sokow mleczan zolty zolta przechowywac sole maslak maslaki penicillium mieta laktaza lakton lubczyk lubczyka sodowa sodowy siarczanowy siarczany solankowy selen selenian mleczko mleczarskie lekarskiego wieczko wieczku wieczka soba moja moje swoje sola soda sosem swietlnej swietlne lekarz lekarza lekow lekach mlecz siarczan siarka czytnik recznie przenosic trzech postac postaci selekcja select selected selen lublin lubelski lubianka lubie lubicie losowo losowy gorszy gorsza jaka zolte zoltych orzezwiajacy orzezwienie przeszkod szampon glukoza'.split(' '));
  function doubts(res, items) {
    if (!res || res.bad) return []; const out = [];
    items.forEach(it => {
      if ((res.found[it.key] || 'no') !== 'no') return; const stems = it.own ? [fold(it.word).replace(/[^a-z]/g, '')].filter(s => s.length >= 5) : NEAR[it.key] || []; let best = null;
      res.passes.forEach(p => words(p).forEach(w => {
        const t = norm(w.t); if (t.length < 4 || PLAIN.has(t) || (it.key === 'molluscs' && t === 'peczak') || KEYS.some(k => k !== it.key && status(w.t, { key: k }) === 'fail')) return;
        stems.forEach(s => { if (s.length < 5 && w.c >= 70) return; const d = near(t, s); if (d < 9 && (!best || d < best.d)) best = { d, w, p }; });
      }));
      if (best) out.push({ key: it.key, ask: it.own ? it.word : ASK[it.key], own: it.own, word: it.word, box: best.w.b, token: best.w.t });
    });
    return out;
  }
  const confirm = (text, d) => insert(text, d.ask, false);
  /* Ramki linii składu: od „Składniki” do „może zawierać” albo do pierwszej linii, która już nie jest składem. */
  function area(p) {
    const l = (p.lines || []).filter(x => letters(x.t) > 2), f = l.map(x => fold(x.t)); let a = f.findIndex(t => /(^|[^a-z])sklad(niki)?([^a-z]|$)/.test(t)); if (a < 0) a = 0;
    let b = l.length; for (let i = a + 1; i < l.length; i++) if (/przechowywa|najlepiej spozy|nalezy spozy|wartosc|odzywcz|masa netto|producent|wyprodukowan|dystrybu|partii/.test(f[i])) { b = i; break; }
    f.forEach((t, i) => { if (i >= b && /moze zawierac|mozliwa obecnosc|sladow/.test(t)) b = i + 1; });
    return l.slice(a, b).map(x => x.b).filter(Boolean);
  }
  /* Słowa, których telefon nie doczytał w żadnym z dwóch odczytów (tylko w zaznaczonym składzie): pokazujemy je na żółto. */
  const over = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > .5 * (a[2] - a[0]) && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > .3 * (a[3] - a[1]);
  function unread(p, others, zone) {
    return words(p).filter(w => w.b && letters(w.t) > 3 && w.c < 50 && zone.some(z => over(w.b, z)) && !others.some(o => words(o).some(x => x.b && x.c >= 70 && over(w.b, x.b)))).map(w => w.b);
  }
  return { MIN_CONF, KEYS, ASK, NEAR, letters, tidy, cut, tail, good, status, merge, doubts, confirm, hits, area, unread, norm, near, PLAIN };
})();
if (typeof module !== 'undefined' && typeof document === 'undefined') module.exports = Label;
