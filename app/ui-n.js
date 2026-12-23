/* Lupka – nowy wygląd (3.0.36, etap 3 i 4 planu z 22.12.2026): skaner i odpowiedź po skanie.
   Od 4.1.0 domyślny (CONFIG.newLook). Kto woli stary, wybiera go w Ustawieniach albo linkiem ?wyglad=stary; wtedy ten plik niczego nie zmienia. Reguły (alergie, progi, dopasowanie) liczy ten sam kod co w starym wyglądzie:
   matchProfile i watchInsights z core.js. Tu jest tylko kolejność, słowa i układ. Style: n.css. */
'use strict';
(() => {
  const A = App, esc = A.esc, N = A.N = { on: false };

  /* ---------- Przełącznik ---------- */
  try {
    const u = new URL(location.href), w = (u.searchParams.get('wyglad') || '').toLowerCase();
    if (w === 'nowy' || w === 'stary') { A.store.set('look', w); N.told = w; u.searchParams.delete('wyglad'); history.replaceState(null, '', u.pathname + u.search + u.hash); }
  } catch (e) { }
  const saved = A.store.get('look', '');
  N.on = saved === 'nowy' || (A.CFG.newLook === true && saved !== 'stary');
  N.set = on => { A.store.set('look', on ? 'nowy' : 'stary'); A.store.set('d-look-told', true); A.store.set('d-look-msg', on ? 'nowy' : 'stary'); location.reload(); };
  const msg = A.store.get('d-look-msg', ''); if (msg) { A.store.set('d-look-msg', ''); N.told = msg; }
  // Adres po włączeniu wraca do /app/, więc mówimy, że się udało i gdzie to widać.
  if (N.told) addEventListener('load', () => setTimeout(() => A.toast(N.told === 'nowy' ? 'Nowy wygląd włączony. Do starego wrócisz w: Rodzina, Ustawienia.' : 'Wrócił stary wygląd. Do nowego wrócisz w: Profil, Ustawienia.', '', 8000), 1800));
  if (!N.on) { const h = document.documentElement; if (h.classList.contains('pre-n')) { h.classList.remove('pre-n', 'pre-d'); const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = '#E8E9EB'; } return; }

  const FONT = 'https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700&display=swap';
  /* Pierwszy ekran czeka na style (najwyżej 1,5 s), żeby nie mignął goły tekst. Na czcionkę nie czeka. */
  const css = ['n.css', 'n2.css', FONT].map(h => { const l = document.createElement('link'); l.rel = 'stylesheet'; const p = new Promise(r => { l.onload = l.onerror = r; }); l.href = h; document.head.appendChild(l); return p; });
  N.ready = Promise.race([Promise.all(css.slice(0, 2)), new Promise(r => setTimeout(r, 1500))]);
  document.body.classList.add('look-n');
  const mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  const dark = () => { const t = A.settings.theme; document.documentElement.classList.toggle('pre-d', document.body.classList.toggle('n-dark', t === 'dark' || (t !== 'light' && !!(mq && mq.matches)))); document.documentElement.style.colorScheme = t === 'dark' || t === 'light' ? t : ''; paintBar(); };
  N.theme = dark;
  const barMeta = document.querySelector('meta[name=theme-color]'), oldBar = barMeta ? barMeta.content : '';
  function paintBar() {
    if (!barMeta) return;
    const d = document.body.classList.contains('n-dark'), scan = !A.$('scanner').hidden || !!document.querySelector('#scr-product.on .n-navy');
    barMeta.content = scan ? (d ? '#050C16' : '#10243E') : document.body.classList.contains('n-full') ? (d ? '#0B1626' : '#E3ECF6') : oldBar;
  }
  if (mq && mq.addEventListener) mq.addEventListener('change', dark);
  // W nowym wyglądzie nie ma punktów ani gratulacji. Liczą się dalej w tle, więc powrót do starego niczego nie gubi.
  A.quiet = () => true;
  A.albumNote = () => { };

  /* ---------- Słowa ---------- */
  const and = l => l.length < 2 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' i ' + l[l.length - 1];
  const low = s => String(s || '').toLowerCase(), cap = s => String(s || '').replace(/^./, c => c.toUpperCase()), uniq = l => [...new Set(l)];
  const PLUR = new Set(['nuts', 'peanuts', 'eggs', 'sulphites', 'fish', 'crustaceans', 'molluscs']); // „mogą być orzechy”, ale „może być mleko”
  const DIET = {
    vegan: { t: 'Dieta wegańska', ok: 'roślinne', unk: 'wegańskie?' }, vegetarian: { t: 'Mięso', ok: 'bez mięsa', unk: 'mięso?', words: MEAT_WORDS },
    pescetarian: { t: 'Mięso', ok: 'bez mięsa', unk: 'mięso?', words: MEAT_WORDS }, nomilk: { t: 'Mleko', ok: 'bez mleka', unk: 'mleko?', text: true }, lactose: { t: 'Laktoza', ok: 'bez laktozy', unk: 'laktoza?', text: true },
    lowsodium: { t: 'Sód', ok: 'mało sodu', unk: 'sód?' }, lowcarb: { t: 'Węglowodany', ok: 'mało węglowodanów', unk: 'węglowodany?' }, diabetes: { t: 'Cukrzyca', ok: 'bez uwag przy cukrzycy', unk: 'cukrzyca?' },
    cardio: { t: 'Serce', ok: 'bez uwag dla serca', unk: 'dla serca?' }, mediterranean: { t: 'Śródziemnomorska', ok: 'pasuje do diety', unk: 'dieta?' }, lightdiet: { t: 'Lekkostrawne', ok: 'lekkostrawne', unk: 'lekkostrawne?' }
  };
  const AVOID = {
    sugar: { t: 'Dodany cukier', ok: 'bez dodanego cukru', words: SUGAR_WORDS, text: true }, kidsugar: { t: 'Cukier', ok: 'niedużo cukru' }, salt: { t: 'Sól', ok: 'niedużo soli' }, satfat: { t: 'Tłuszcz nasycony', ok: 'niedużo tłuszczu nasyconego' },
    palm: { t: 'Olej palmowy', ok: 'bez oleju palmowego', words: ['palmow'], text: true }, hydrogenated: { t: 'Tłuszcz utwardzony', ok: 'bez tłuszczu utwardzonego', text: true }, sweeteners: { t: 'Słodziki', ok: 'bez słodzików' },
    nitrites: { t: 'Azotyny', ok: 'bez azotynów' }, controversial: { t: 'Dodatki', ok: 'bez dodatków z zastrzeżeniami' }, ultra: { t: 'Przetworzenie', ok: 'nie za mocno przetworzone' },
    alcohol: { t: 'Alkohol', ok: 'bez alkoholu', text: true }, caffeine: { t: 'Kofeina', ok: 'bez kofeiny', text: true }, pork: { t: 'Wieprzowina', ok: 'bez wieprzowiny', text: true }
  };
  const W = {
    sugar: { t: 'Cukier', g: 'cukru', unk: 'cukier?', words: SUGAR_WORDS, cell: 'sugars' }, salt: { t: 'Sól', g: 'soli', unk: 'sól?', words: ['sol '], cell: 'salt' }, satfat: { t: 'Tłuszcz nasycony', g: 'tłuszczu nasyconego', unk: 'tłuszcz?', cell: 'sat' },
    kcal: { t: 'Kalorie', g: 'kalorii', unk: 'kalorie?' }, carbs: { t: 'Węglowodany', g: 'węglowodanów', unk: 'węglowodany?' },
    processing: { t: 'Przetworzenie', high: 'mocno przetworzone', mid: 'średnio przetworzone', low: 'mało przetworzone', unk: 'przetworzenie?' },
    palm: { t: 'Olej palmowy', yes: 'jest olej palmowy', no: 'bez oleju palmowego', unk: 'olej palmowy?', words: ['palmow'] }, sweeteners: { t: 'Słodziki', yes: 'są słodziki', no: 'bez słodzików', unk: 'słodziki?' },
    caffeine: { t: 'Kofeina', yes: 'jest kofeina', no: 'bez kofeiny', unk: 'kofeina?' }, protein: { t: 'Białko', g: 'białka', unk: 'białko?' }, fiber: { t: 'Błonnik', g: 'błonnika', unk: 'błonnik?' }
  };
  /* Słowa do znalezienia na opakowaniu („Sprawdzam etykietę”). */
  const LABEL = {
    gluten: ['pszenica', 'żyto', 'jęczmień', 'owies', 'orkisz', 'gluten', 'semolina', 'słód'], milk: ['mleko', 'serwatka', 'śmietanka', 'masło', 'ser', 'jogurt', 'laktoza', 'kazeina'], eggs: ['jaja', 'białko jaja', 'żółtko', 'albumina', 'lizozym'],
    nuts: ['orzechy', 'laskowe', 'włoskie', 'migdały', 'nerkowce', 'pistacje', 'pekan', 'makadamia', 'brazylijskie'], peanuts: ['orzeszki ziemne', 'arachidy', 'orzechy arachidowe'], soy: ['soja', 'lecytyna sojowa', 'białko sojowe', 'tofu'],
    sesame: ['sezam', 'tahini', 'olej sezamowy'], celery: ['seler'], mustard: ['gorczyca', 'musztarda'], sulphites: ['siarczyny', 'dwutlenek siarki', 'pirosiarczyn', 'E220–E228'], fish: ['ryby', 'łosoś', 'tuńczyk', 'dorsz', 'śledź', 'anchois', 'sos rybny'],
    crustaceans: ['skorupiaki', 'krewetki', 'krab', 'homar', 'langusta'], molluscs: ['mięczaki', 'małże', 'ostrygi', 'kalmary', 'ośmiornica'], lupin: ['łubin', 'mąka łubinowa']
  };

  /* ---------- Skład pocięty na składniki ---------- */
  function cut(text) {
    const s = String(text || '').replace(/(\d),(\d)/g, '$1\u0001$2').replace(/\.(\s|$)/g, '\u0002$1');
    return (s.match(/[^,;:()[\]\u0002]+|[,;:()[\]\u0002]/g) || []).map(t => t.replace(/\u0001/g, ',').replace(/\u0002/g, '.'));
  }
  const isSep = t => /^[,;:()[\].]$/.test(t);
  const MILK_WORDS = PROFILE_OPTIONS.allergens.find(x => x.key === 'milk').words;
  /* 3.0.39: te same rzeczy nazwane w obcym języku, tylko do zaznaczenia w składzie. */
  const F_KEY = new Map(PROFILE_OPTIONS.allergens.map(x => [x.words, x.key])), F_SUGAR = /(^|[^a-z])(sugar|zucker|sucre |zucchero|azucar|cukr|cukor|glucose|fructose|syrup|sirup|sirop)/, F_PALM = /(^|[^a-z])palm/;
  const hitF = (seg, words) => F_KEY.has(words) ? foreignHas(seg, F_KEY.get(words)) : words === SUGAR_WORDS ? F_SUGAR.test(fold(seg) + ' ') : words === W.palm.words && F_PALM.test(fold(seg));
  const hit = (seg, words) => { const c = cleanForMatch(seg); if (words === MILK_WORDS && /kultur/.test(c) && !/ mlek| mlecz/.test(c)) return false; return Array.isArray(words) ? words.some(w => c.includes(' ' + fold(w))) || (words === MILK_WORDS && hasButter(seg)) : hasWords(c, words); };
  function sides(prod) {
    const ing = String(prod.ingredients || ''), at = traceAt(ing);
    return at >= 0 ? [ing.slice(0, at), ing.slice(at)] : [ing, ''];
  }
  const tidy = t => t.replace(/\s*\d+([.,]\d+)?\s*%/g, '').replace(/[*_•]/g, '').replace(/\s+/g, ' ').trim();
  function foundIn(prod, words) {
    const out = uniq(cut(sides(prod)[0]).filter(t => !isSep(t) && hit(t, words)).map(t => low(tidy(t)))).filter(t => t.length > 2 && t.length <= 32);
    return out.slice(0, 2);
  }

  /* ---------- Powody: co ten produkt znaczy dla jednej osoby ----------
     k: no (alergia, jest), trace (ślady), unk (nie wiemy), soft (jest, nie je z wyboru), warn (dużo), ask (nie widać, sprawdź etykietę), mid (średnio), yes (pasuje).
     Kolejność: im niżej, tym ważniejsze. Ślady są przed „nie wiemy” (3.0.35). Brak danych poza alergią jest mniej ważny niż „dużo”. */
  const RANK = { no: 0, trace: 1, unk: 2, soft: 3, warn: 4, unk2: 4.5, ask: 5, na: 5.5, mid: 6, yes: 7 };
  const rk = r => RANK[r.k === 'unk' && !r.al ? 'unk2' : r.k];
  const isSoft = (p, k) => (p.soft || []).includes(k);
  const allergyItems = p => p.allergens.filter(k => !isSoft(p, k)).map(k => { const o = PROFILE_OPTIONS.allergens.find(x => x.key === k); return { key: k, fail: o.label, tr: o.label, gen: o.gen, t: o.label, words: o.words, list: LABEL[k] || [low(o.label)], pl: PLUR.has(k) }; })
    .concat(p.diet.includes('glutenfree') && (!p.allergens.includes('gluten') || isSoft(p, 'gluten')) ? [(o => ({ key: 'gluten', fail: 'Bezglutenowa', tr: 'Gluten', gen: o.gen, t: 'Gluten', words: o.words, list: LABEL.gluten }))(PROFILE_OPTIONS.allergens.find(x => x.key === 'gluten'))] : [])
    // Własne składniki: jak alergia, dopóki ktoś nie wybierze w Rodzinie „Nie chce” (ostrożniej).
    .concat(p.custom.filter(c => !isSoft(p, 'c:' + fold(c))).map(c => ({ key: 'c:' + c, own: true, fail: cap(c), tr: c, unk: c, gen: c, t: cap(c), words: customMatcher(c), list: [c] })));
  function reasons(prod, an, prof) {
    const p = cleanProfile(prof), m = matchProfile(prod, an, p), out = [];
    const fail = l => m.fails.find(f => f.label === l), unk = l => m.unknowns.includes(l);
    const readable = String(prod.ingredients || '').trim() ? ingredientsReadable(prod.ingredients) : !!prod.ingOk;
    const amt = v => String(v || '').split(' na ')[0].split(',  ')[0];
    if (prod.kind === 'cosmetic') {
      [['fragrance', 'Substancje zapachowe', 'Zapachy', 'zapachy', 'bez zapachów', 'zapachy?'], ['parabens', 'Parabeny', 'Parabeny', 'parabeny', 'bez parabenów', 'parabeny?']].filter(x => p.cosmetic.includes(x[0])).forEach(([, l, t, bad, ok, q]) => {
        const f = fail(l), names = f ? String(f.why || '').split(', ').filter(Boolean) : [];
        out.push({ k: f ? 'warn' : unk(l) ? 'unk' : 'yes', t, why: f ? bad : unk(l) ? q : ok, solo: f ? 'są: ' + names.join(', ') : unk(l) ? 'nie wiemy' : 'nie ma', words: names.length ? names : null, note: f ? 'Reakcja zależy od skóry.' : '' });
      });
      if (freshCos(p)) {
        const f = (an.flags || []).filter(x => x.level >= 2), names = f.map(x => low(x.name));
        if (f.length) out.push({ k: 'warn', t: 'Uwagi', why: 'składniki z uwagami', solo: names.slice(0, 3).join(', ') + (names.length > 3 ? ' i inne' : ''), words: f.map(x => x.name), note: 'Opis tych składników jest w pełnym składzie.' });
        else out.push(an.count ? { k: 'yes', t: 'Skład', why: 'bez większych uwag', solo: 'bez większych uwag' } : { k: 'unk', t: 'Skład', why: 'skład?', solo: 'nie wiemy' });
      }
      if (allergyItems(p).length) out.push({ k: 'na', t: 'Alergie', why: 'alergii tu nie sprawdzamy', solo: 'tu nie sprawdzamy' });
      return out;
    }
    allergyItems(p).forEach(o => {
      const f = fail(o.fail), base = { al: true, key: o.key, t: o.t, gen: o.own ? '„' + o.gen + '”' : o.gen, words: o.words, list: o.list, own: o.own };
      if (f) { const w = foundIn(prod, o.words), kat = /^to (.+) \(kategoria/.exec(f.why || ''); out.push(Object.assign(base, { k: 'no', kat: kat && kat[1], why: w.length ? and(w) : low(o.t), solo: o.own ? 'jest w składzie' : (o.pl ? 'są' : 'jest') + ', a masz alergię', seen: !!w.length })); }
      else if (m.traces.includes(o.tr)) out.push(Object.assign(base, { k: 'trace', why: (o.pl ? 'mogą być ' : 'może być ') + low(o.t), solo: (o.pl ? 'mogą' : 'może') + ' być, a masz alergię' }));
      else if (unk(o.unk || o.fail)) out.push(Object.assign(base, { k: 'unk', why: low(o.t) + '?', solo: 'nie wiemy' }));
      else out.push(Object.assign(base, { k: 'ask', why: 'nie widać ' + base.gen, solo: 'nie widać' }));
    });
    // 4.0: „Nie chce” (bez alergii): mówimy tylko, gdy jest w składzie. Bez śladów i bez prośby o etykietę.
    p.allergens.filter(k => isSoft(p, k)).map(k => { const o = PROFILE_OPTIONS.allergens.find(x => x.key === k); return { l: o.label, t: o.label, gen: o.gen, words: o.words, u: o.label }; })
      .concat(p.custom.filter(c => isSoft(p, 'c:' + fold(c))).map(c => ({ l: cap(c), t: cap(c), gen: '„' + c + '”', words: customMatcher(c), u: c }))).forEach(o => {
        const f = fail(o.l), w = f ? foundIn(prod, o.words) : [];
        if (f) out.push({ k: 'soft', t: o.t, words: o.words, why: w.length ? (w.length > 1 ? 'są: ' : 'jest ') + and(w) : 'jest ' + low(o.t), solo: w.length ? and(w) + ', a nie chcesz' : 'jest w składzie' });
        else if (unk(o.u)) out.push({ k: 'unk', t: o.t, why: low(o.t) + '?', solo: 'nie wiemy', find: low(o.t) });
        else out.push({ k: 'yes', t: o.t, why: 'bez ' + o.gen, solo: 'nie ma' });
      });
    p.diet.filter(k => k !== 'glutenfree').forEach(k => {
      const o = PROFILE_OPTIONS.diet.find(x => x.key === k), d = DIET[k] || { t: o.label, ok: 'pasuje', unk: low(o.label) + '?' }, l = o.label + (o.approx ? ' (orientacyjnie)' : ''), f = fail(l);
      const w = f && d.words ? foundIn(prod, d.words) : [], kat = f && /^to (.+) \(kategoria/.exec(f.why || '');
      if (f) out.push({ k: 'soft', t: d.t, words: d.words, why: w.length ? (w.length > 1 ? 'są: ' : 'jest ') + and(w) : kat ? 'to ' + kat[1] : f.why || low(d.t), solo: w.length ? and(w) + ', a nie jesz' : f.why || 'nie pasuje' });
      else if (unk(l) || (d.text && !readable)) out.push({ k: 'unk', t: d.t, why: d.unk, solo: 'nie wiemy', find: low(d.t) });
      else out.push({ k: 'yes', t: d.t, why: d.ok, solo: d.t === 'Mięso' ? 'nie ma' : d.ok });
    });
    p.avoid.forEach(k => {
      const o = PROFILE_OPTIONS.avoid.find(x => x.key === k); if (!o) return;
      const d = AVOID[k] || { t: o.label, ok: 'bez: ' + low(o.label) }, l = o.noun || o.label, f = fail(l), w = f && d.words ? foundIn(prod, d.words) : [];
      if (f) out.push({ k: 'soft', t: d.t, words: d.words || o.words, why: /^Dużo/.test(l) ? low(l) : w.length ? 'jest ' + and(w) : 'jest ' + low(d.t), solo: f.why && f.why !== 'zawiera' ? f.why : 'jest' });
      else if (unk(l) || (d.text && !readable)) out.push({ k: 'unk', t: d.t, why: low(d.t) + '?', solo: 'nie wiemy' });
      else out.push({ k: 'yes', t: d.t, why: d.ok, solo: d.ok });
    });
    const watch = N.fresh(p) ? ['sugar', 'satfat', 'salt'] : p.watch;
    watchInsights(prod, an, watch).forEach(x => {
      const d = W[x.key] || { t: x.label, g: low(x.label), unk: low(x.label) + '?' }, lv = x.level, v = amt(x.value), base = { t: d.t, g: d.g, words: d.words, cell: d.cell, value: v, watch: x.key };
      if (lv == null) { out.push(Object.assign(base, { k: 'unk', why: d.unk, solo: 'nie wiemy' })); return; }
      if (x.good) { out.push(Object.assign(base, { k: 'yes', t: 'Tłuszcz', g: 'dobry tłuszcz', fat: true, why: 'tłuszcz głównie nienasycony', solo: 'głównie nienasycony' })); return; }
      if (x.key === 'salt' && potassiumSalt(prod)) { out.push(Object.assign(base, { k: 'warn', why: 'dużo soli, ma też potas', solo: 'dużo, ma też potas', note: 'Potas może szkodzić przy chorobie nerek i niektórych lekach. Zapytaj lekarza lub farmaceutę.' })); return; }
      const word = d[lv] || ({ high: 'dużo ', mid: x.kind === 'more' ? 'źródło ' : 'średnio ', low: 'mało ' }[lv] + d.g);
      const k = x.kind === 'more' ? (lv === 'low' ? 'mid' : 'yes') : x.kind === 'contains' ? (lv === 'yes' ? 'warn' : 'yes') : { high: 'warn', mid: 'mid', low: 'yes' }[lv];
      out.push(Object.assign(base, { k, why: word, solo: d.g && v ? { high: 'dużo, ', mid: x.kind === 'more' ? '' : 'średnio, ', low: 'mało, ' }[lv] + v : word }));
    });
    return out;
  }
  /* 4.3.0: „na plus”. Zawsze pod powodem i nigdy zamiast niego. Przy alergii, „dużo”, „nie wiemy” i rzeczach, których ktoś nie je, milczymy, żeby plus nie rozmył ostrzeżenia. */
  const plusOf = (prod, p, rs) => (p.plus || []).length && prod.kind !== 'cosmetic' && !rs.some(r => r.al || ['soft', 'warn', 'unk'].includes(r.k)) ? uniq(plusFound(prod, p.plus.filter(k => k !== 'fiber' || !p.watch.includes('fiber')))).slice(0, 2) : [];
  const plusLine = l => l && l.length ? `<span class="n-plus">${ic('M12 5v14M5 12h14')}${esc(and(l))}</span>` : '';
  const freshCos = p => !p.cosmetic.length && !allergyItems(p).length;
  /* 3.0.38: nikt z liczonych osób nie ma wykluczeń ani niczego nie pilnuje. Wtedy nie piszemy „Pasuje wszystkim”, tylko co jest w produkcie. */
  const noRules = prod => A.activeRows().every(r => { const p = cleanProfile(r.p); return prod.kind === 'cosmetic' ? freshCos(p) : N.fresh(p); });
  N.fresh = p => !(p.watch.length + (p.plus || []).length + p.allergens.length + p.diet.length + p.avoid.length + p.custom.length);
  const sortR = l => l.map((r, i) => ({ r, i })).sort((a, b) => rk(a.r) - rk(b.r) || a.i - b.i).map(x => x.r);

  /* 3.0.41: „mleko, gluten, orzechy i 2 inne”: przy wielu alergiach nazwy alergenów zamiast składników, reszta policzona, nigdy pominięta po cichu. */
  const few = (l, max) => l.length <= max ? and(l) : l.slice(0, max).join(', ') + ' i ' + (l.length - max) + ' ' + plural(l.length - max, 'inny', 'inne', 'innych');
  /* Osoby (albo – przy jednej osobie – powody) jako kafle. */
  /* Czego brakuje w bazie (skład, wartości albo zdjęcie) – tylko wtedy jest co uzupełniać. */
  N.lacks = (p, snap) => { if (!A.CFG.offProxyUrl || p.kind !== 'food' || p.source !== 'off') return false; const m = A.missingParts(p, snap); return m.ingr || m.nut || m.name || (m.front && !A.frontSent(p.code)); };
  N.people = cur => {
    const { prod, an } = cur, noScores = !!A.profile.noScores, act = A.activeRows(), rows = act.length > 1 && noRules(prod) ? act.slice(0, 1) : act;
    return rows.map(r => {
      const me = r.id === 'me', name = me ? (A.userName() || 'Ty') : r.name, p = cleanProfile(r.p);
      let rs = prod.kind !== 'cosmetic' && N.fresh(p) && rows.length > 1 ? [{ k: 'yes', t: name, why: 'bez ograniczeń', solo: '' }] : sortR(reasons(prod, an, p));
      if (noScores) rs = rs.filter(x => !x.watch && x.t !== 'Skład');
      const top = rs[0] || { k: 'yes', why: 'bez uwag' }, same = !rs.length ? [top] : rs.filter(x => x.k === top.k && !!x.al === !!top.al);
      let why = top.k === 'ask' ? 'nie widać ' + askNames(uniq(same.map(x => x.gen))) : and(uniq(same.map(x => x.why)).slice(0, 2)) + (same.length > 2 && top.k !== 'yes' ? ' i inne' : '');
      const als = uniq(same.map(x => low(x.t)));
      if (top.k === 'no' && als.length > 1) why = few(als, 3);
      if (top.k === 'trace') why = als.length > 1 ? 'mogą być ' + few(als, 3) : same[0].why;
      if (top.k === 'unk') why = als.length > 1 ? few(als, 3) + '?' : same[0].why;
      const asks = rs.filter(x => x.k === 'ask');
      if (asks.length && ['soft', 'warn'].includes(top.k)) why += ', sprawdź etykietę';
      return { id: r.id, me, name, rs, plus: plusOf(prod, p, rs), k: top.k, al: top.al, why, asks, look: askNames(uniq(rs.filter(x => x.al).map(x => x.gen))), noRs: !rs.length };
    }).filter(x => !(noScores && x.noRs));
  };

  /* ---------- „Etykieta sprawdzona” ---------- */
  const HALF_YEAR = 183 * 864e5;
  const sig = p => p.ingredients ? fold([p.ingredients, (p.allergens || []).slice().sort().join(), (p.traces || []).slice().sort().join()].join('|')).replace(/\s+/g, ' ') : '';
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + '.' + s.length; };
  const askKeys = ppl => uniq(ppl.flatMap(x => x.asks.map(r => r.key)));
  /* 'now' – sprawdzona i nic się nie zmieniło; 'late' – minęło pół roku; 'old' – wpis w bazie się zmienił; '' – nie sprawdzano (albo nie mamy z czym porównać). */
  N.seen = (cur, ppl) => {
    const s = (A.store.get('d-labels', {}) || {})[cur.prod.code], g = sig(cur.prod);
    if (!s || !g || cur.snapshot || !askKeys(ppl).length || !askKeys(ppl).every(k => (s.al || []).includes(k))) return '';
    return s.h !== hash(g) ? 'old' : Date.now() - s.at > HALF_YEAR ? 'late' : 'now';
  };
  function markSeen(cur, ppl) {
    const all = A.store.get('d-labels', {}) || {}, g = sig(cur.prod); if (!g) return;
    const prev = all[cur.prod.code], h = hash(g);
    all[cur.prod.code] = { at: Date.now(), h, al: uniq((prev && prev.h === h ? prev.al || [] : []).concat(askKeys(ppl))) };
    Object.keys(all).sort((a, b) => all[b].at - all[a].at).slice(300).forEach(k => delete all[k]);
    A.store.set('d-labels', all);
  }
  const day = t => new Date(t).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' });
  const monthIn = t => ['w styczniu', 'w lutym', 'w marcu', 'w kwietniu', 'w maju', 'w czerwcu', 'w lipcu', 'w sierpniu', 'we wrześniu', 'w październiku', 'w listopadzie', 'w grudniu'][new Date(t).getMonth()];

  /* ---------- Znaki i drobne elementy ---------- */
  const GLYPH = { yes: 'M10 17.500l5 5 9.500-10.500', warn: 'M17 9.500v9M17 24.500v.1', no: 'M11.500 11.500l11 11M22.500 11.500l-11 11', unk: 'M12.500 13a4.500 4.500 0 1 1 6.500 4c-1.500.8-2 1.600-2 3M17 25v.1', ask: 'M8 9.500h18M8 17h18M8 24.500h11', mid: 'M7.500 19.500c3-6 6.500-6 9.500-2s6.500 4 9.500-2', seen: 'M9.500 17.500l5 5.500 10.500-12' };
  const shape = k => ({ trace: 'warn', soft: 'no', na: 'unk', plain: '' }[k] ?? k);
  const sym = (k, seen) => shape(k) ? `<span class="ns ns-${shape(k)}" aria-hidden="true"><svg viewBox="0 0 34 34"><path d="${GLYPH[seen ? 'seen' : shape(k)]}"/></svg></span>` : '';
  const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const BACK = 'M15 5l-7 7 7 7', DOTS = 'M5 12h.01M12 12h.01M19 12h.01', X = 'M6 6l12 12M18 6L6 18', GO = 'M9 5l7 7-7 7';
  const rbtn = (n, label, d, cls) => `<button class="n-round${cls ? ' ' + cls : ''}" type="button" data-n="${n}" aria-label="${label}">${ic(d)}</button>`;
  const btn = (n, t, sec, extra) => `<button class="n-btn${sec ? ' sec' : ''}" type="button" data-n="${n}"${extra || ''}>${t}</button>`;
  /* Rysunki kategorii (img/n), gdy produkt nie ma zdjęcia. Kategorie bez rysunku pokazują dotychczasowe zdjęcie z img/cat. */
  const ART = { 'en:chocolates': 'slodycze', 'en:eggs': 'jajka', 'en:cheeses': 'sery', 'en:yogurts': 'jogurty', 'en:dairy-desserts': 'desery', 'en:quarks': 'twarog', 'en:milks': 'mleko', 'en:creams': 'smietana', 'en:pastas': 'makaron', 'en:breakfast-cereals': 'platki', 'en:mueslis': 'platki', 'en:pizzas': 'pizza', 'en:pierogi': 'pierogi', 'en:rices': 'ryz', 'en:butters': 'maslo', 'en:fresh-meats': 'mieso', 'en:sausages': 'parowki', 'en:prepared-meats': 'wedliny', 'en:fresh-vegetables': 'warzywa', 'en:frozen-vegetables': 'mrozonki', 'en:canned-vegetables': 'puszka', 'en:pickles': 'ogorki', 'en:biscuits': 'ciastka', 'en:crisps': 'chipsy', 'en:salty-snacks': 'paluszki', 'en:nuts': 'orzechy', 'en:sauces': 'sosy', 'en:ketchup': 'sosy', 'en:vegetable-oils': 'oleje', 'en:soups': 'zupy', 'en:fruit-juices': 'soki', 'en:waters': 'woda', 'en:coffees': 'kawa', 'en:teas': 'herbata', 'en:fresh-fruits': 'owoce', 'en:fishes': 'ryby', 'en:canned-fishes': 'puszka-ryby', 'en:breads': 'pieczywo', 'en:candies': 'cukierki', 'en:jams': 'dzemy', 'en:ice-creams': 'lody', 'en:plant-based-milk-alternatives': 'roslinne', 'en:sweet-spreads': 'kremy', 'en:hummus': 'hummus', 'en:groats': 'kasze', 'en:legumes': 'straczki', 'en:meals': 'dania', 'en:dried-fruits': 'bakalie', 'en:sodas': 'gazowane' };
  const pic = (p, cls) => {
    const img = A.safeImg(p.image), draw1 = ART[A.prodCatKey(p)], dish = A.prodCatImg(p);
    if (img) return `<img class="n-pic ${cls || ''}" src="${esc(img)}" alt="">`;
    if (draw1) return `<img class="n-pic art ${cls || ''}" src="img/n/${draw1}.webp" alt="">`;
    if (dish) return `<img class="n-pic dish ${cls || ''}" src="${esc(dish)}" alt="">`;
    if (p.kind !== 'cosmetic') return `<img class="n-pic art ${cls || ''}" src="img/n/koszyk.webp" alt="">`;
    return `<span class="n-pic none ${cls || ''}" aria-hidden="true">${ic('M7 3h10l1 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V8zM6 8h12M10 13h4')}</span>`;
  };
  const LENS = inner => `<div class="n-lens" aria-hidden="true"><i class="n-handle"></i><span class="n-glass">${inner}</span></div>`;

  /* ---------- Ekrany ---------- */
  const box = () => A.$('scr-product');
  let last = '';
  /* 3.0.41: bez wiszących „i”, „z”, „w” na końcu wiersza i bez liczby oderwanej od słowa („2 inne”, „350 g”). Resztę równoważy text-wrap w n.css. */
  const ONE = /(^|[\s(„])([aiouwz]) +(?=\S)/gi; // bez (?<=…): starszy iPhone nie wczytałby całego pliku
  const typo = el => { const w = document.createTreeWalker(el, 4); let n; while ((n = w.nextNode())) if (!n.parentElement.closest('textarea,table')) { const t = n.data.replace(/większych uwag/g, 'większych\u00a0uwag').replace(ONE, '$1$2\u00a0').replace(ONE, '$1$2\u00a0').replace(/(\d) +(?=(g|ml|kg|l|kcal|inn[aey]|innych|os[oó]b|alergen|na)(?![\p{L}]))/gu, '$1\u00a0'); if (t !== n.data) n.data = t; } };
  /* 3.0.41: przejścia między ekranami według Material 3 (transition patterns). Podekran: 30 px z boku i rozjaśnienie, „Wstecz” odwrotnie.
     Zamiennik: przycisk rozrasta się w kartę (container transform). „Sprawdzam…” przenika w odpowiedź. Dolne przyciski stoją w miejscu.
     Własne animacje zamiast View Transitions: rysujemy od razu, więc odpowiedź o alergii nigdy nie czeka na ruch. */
  const EASE = 'cubic-bezier(.27,1.06,.18,1)', FADE = 'cubic-bezier(.34,.8,.34,1)', still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate;
  let dir = '', ghosts = [];
  const rect = e => { const r = e.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height, bg: getComputedStyle(e).backgroundColor, rad: getComputedStyle(e).borderRadius }; };
  const ghost = (e, frames, ms, easing) => { e.setAttribute('aria-hidden', 'true'); e.classList.add('n-ghost'); document.body.append(e); ghosts.push(e); const end = () => e.remove(); const a = e.animate(frames, { duration: ms, easing, fill: 'forwards' }); a.onfinish = end; setTimeout(end, ms + 250); };
  const HERO = { a: '.n-swap', z: '.n-pick' };
  function leaving(el, view) { // zdjęcie starego ekranu, zanim zniknie
    const n = el.querySelector('.n'), way = dir; dir = ''; ghosts.forEach(g => g.remove()); ghosts = [];
    if (!n || !last || last === view || still()) return null;
    const from = last[0] === 'l' && last.startsWith('load') ? 'load' : last.split('|')[0], to = view.split('|')[0], kind = from === 'load' ? 'through' : way; if (!kind || to === 'load') return null;
    const hero = kind === 'fwd' && HERO[from] && HERO[to] && from !== to ? n.querySelector(HERO[from]) : null, r = n.getBoundingClientRect(), c = n.cloneNode(true);
    c.querySelectorAll('[id],[data-n],[name]').forEach(x => { x.removeAttribute('id'); x.removeAttribute('data-n'); x.removeAttribute('name'); }); const f = c.querySelector('.n-foot'); if (f) f.style.visibility = 'hidden';
    const h = hero && { ...rect(hero), pic: hero.querySelector('.n-pic') && rect(hero.querySelector('.n-pic')) }; if (h) { const x = c.querySelector(HERO[from]); x.style.visibility = 'hidden'; }
    c.classList.remove('in', 'sub', 'sel'); const w = document.createElement('div'); w.append(c); c.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;margin:0`;
    return { kind, w, h, to };
  }
  function entering(el, t) {
    const n = el.querySelector('.n'), x = t.kind === 'fwd' ? 30 : t.kind === 'back' ? -30 : 0, hero = t.h && n.querySelector(HERO[t.to]);
    ghost(t.w, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${hero ? 0 : -x}px)` }], t.kind === 'through' ? 200 : 110, FADE);
    if (t.kind === 'through') return; // odpowiedź ma własne wejście kafli
    [...n.children].forEach(c => { if (c.classList.contains('n-foot') || c === hero) return; c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: FADE }); if (!hero) c.animate([{ transform: `translateX(${x}px)` }, { transform: 'none' }], { duration: 350, easing: EASE }); });
    if (hero) morph(t.h, hero);
  }
  function morph(a, hero) {
    const b = rect(hero), g = document.createElement('div'), px = o => ({ left: o.left + 'px', top: o.top + 'px', width: o.width + 'px', height: o.height + 'px', backgroundColor: o.bg, borderRadius: o.rad }); if (!b.width) return;
    g.style.position = 'fixed'; ghost(g, [px(a), px(b)], 350, EASE); g.classList.add('n-grow');
    hero.animate([{ backgroundColor: 'transparent', boxShadow: 'none', offset: 0 }, { backgroundColor: 'transparent', boxShadow: 'none', offset: 0.99 }, {}], { duration: 350 });
    const pc = hero.querySelector('.n-pic'), q = pc && pc.getBoundingClientRect();
    [...hero.children].forEach(c => { if (c !== pc) c.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], { duration: 350, easing: 'linear' }); });
    if (pc && a.pic && q.width) pc.animate([{ transform: `translate(${a.pic.left - q.left}px,${a.pic.top - q.top}px) scale(${a.pic.width / q.width})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 350, easing: EASE });
  }
  /* 4.0.3: „Dlaczego?”, wybór innej osoby (M3, container transform): stuknięta pigułka rozrasta się w duży kafel, a poprzedni kafel zwija się na jej miejsce.
     Imię i znak jadą razem z tłem. Skład się nie zmienia, więc stoi; podświetla się tylko to, co dotyczy tej osoby. */
  function swapWho(change) {
    const root = box(), all = () => new Map([...root.querySelectorAll('[data-who]')].map(e => [e.dataset.who, e])), part = e => e && e.getBoundingClientRect(), size = e => parseFloat(getComputedStyle(e).fontSize);
    if (still()) { change(); return; }
    const was = new Map([...all()].map(([k, e]) => { const b = e.querySelector('b'); return [k, { ...rect(e), b: part(b), fs: size(b), s: part(e.querySelector('.ns')) }]; })), card0 = part(root.querySelector('.n-ing'));
    ghosts.forEach(g => g.remove()); ghosts = []; const y0 = scrollY; change(); if (scrollY !== y0) scrollTo(0, y0);
    const n = root.querySelector('.n'); n.classList.remove('in'); n.classList.add('swp');
    const T = 420, px = o => ({ left: o.left + 'px', top: o.top + 'px', width: o.width + 'px', height: o.height + 'px', backgroundColor: o.bg, borderRadius: o.rad });
    [...all()].reverse().forEach(([k, e]) => { // duży kafel na końcu, czyli na wierzchu
      const a = was.get(k), b = rect(e); if (!a || !b.width) return; const same = Math.abs(a.top - b.top) + Math.abs(a.left - b.left) + Math.abs(a.width - b.width) + Math.abs(a.height - b.height) < 2; if (same) return;
      const g = document.createElement('div'); g.style.position = 'fixed'; ghost(g, [px(a), px(b)], T, EASE); g.classList.add('n-grow');
      e.animate([{ backgroundColor: 'transparent' }, { backgroundColor: 'transparent' }], { duration: T });
      const nm = e.querySelector('b'), sy = e.querySelector('.ns'), move = (x, p, q, r) => x && p && x.animate([{ transform: `translate(${p.left - q.left}px,${p.top - q.top}px) scale(${r})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: T, easing: EASE }), dim = x => x && x.animate([{ opacity: 1 }, { opacity: 0, offset: .12 }, { opacity: 0, offset: .3 }, { opacity: 1, offset: .55 }, { opacity: 1 }], { duration: T }); // zwijany kafel mija się z rosnącym: jego imię na chwilę znika, żeby dwa napisy nie leżały na sobie
      nm.style.display = getComputedStyle(nm).display === 'inline' ? 'inline-block' : ''; const q = part(nm), qs = part(sy); move(nm, a.b, q, a.fs / size(nm)); if (sy) move(sy, a.s, qs, a.s ? a.s.width / qs.width : 1); if (e.matches('.n-pill') && a.height > b.height * 1.3) { dim(nm); dim(sy); }
      const w = nm.nextElementSibling; if (w && w !== sy) w.animate([{ opacity: 0 }, { opacity: 0, offset: .35 }, { opacity: 1 }], { duration: T, easing: 'linear' });
    });
    const card = root.querySelector('.n-ing'), dy = card && card0 ? card0.top - part(card).top : 0; if (!card) return;
    if (Math.abs(dy) > 1) card.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: T, easing: EASE });
    card.querySelectorAll('mark').forEach(m => m.animate([{ backgroundSize: '0 100%', backgroundColor: 'transparent', color: 'inherit' }, { backgroundColor: getComputedStyle(m).backgroundColor }], { duration: 260, delay: 120, easing: FADE, fill: 'backwards' }));
    card.querySelectorAll('.n-strong,.n-facts,small').forEach(x => x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 210, delay: 90, easing: FADE, fill: 'backwards' }));
  }
  function put(view, html, opts) {
    if (last && last !== view && !view.startsWith('a|') && !view.startsWith('load|')) A.$('toast').hidden = true; // komunikat z poprzedniego ekranu nie zasłania nowego
    const el = box(), key = view, same = last === key && el.querySelector('.n'), act = document.activeElement, keep = same && el.contains(act) ? [act.dataset.n, act.dataset.id, act.id] : null, tr = leaving(el, view), togs = same && !still() ? togsBefore(same) : null;
    el.innerHTML = `<div data-v="${esc(view)}" class="n n-v-${view.split('|')[0]}${same ? '' : tr && tr.kind !== 'through' ? ' sub' : ' in'}${opts && opts.navy ? ' n-navy' : ''}">${html}</div>`;
    typo(el); document.body.classList.add('n-full'); paintBar();
    // Bardzo duży tekst (telefon albo przeglądarka): kafle jeden pod drugim, przyciski płyną z treścią.
    document.body.classList.toggle('n-large', innerWidth / (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) < 19);
    if (keep) { const b = keep[2] ? A.$(keep[2]) : [...el.querySelectorAll('[data-n]')].find(x => x.dataset.n === keep[0] && x.dataset.id === keep[1]); if (b) b.focus({ preventScroll: true }); }
    else if (!same && last) { window.scrollTo({ top: 0 }); const h = el.querySelector('h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
    last = key; if (tr) entering(el, tr); if (togs) togsAfter(togs, el.querySelector('.n'));
  }

  /* ---------- Wspólne dla wszystkich ekranów (4.0) ---------- */
  /* Ekran poza odpowiedzią (Zakupy, Szukaj, Historia, Rodzina…). Zachowuje fokus przy odświeżeniu tego samego widoku. */
  /* 4.0.3: zakładki (M3): zaznaczenie przejeżdża na wybraną, a treść pod nimi wjeżdża z tej strony, w którą idziesz. To, co się nie zmieniło, stoi.
     Działa samo na każdym ekranie, na którym po ponownym narysowaniu zmienił się wciśnięty przycisk w grupie. */
  let run = null; const TT = 350, SEG = '.n-seg[role=group],.n-quick[role=group]', pressed = g => [...g.querySelectorAll('button')].findIndex(b => b.getAttribute('aria-pressed') === 'true');
  const tabsBefore = n => ({ n, r: n.getBoundingClientRect(), kids: [...n.children], y: new Map([...n.children].map(x => [x, x.getBoundingClientRect().top])), g: new Map([...n.querySelectorAll(SEG)].map(g => [g.getAttribute('aria-label'), { i: pressed(g), n: g.querySelectorAll('button').length, x: g.scrollLeft }])) });
  function tabsAfter(was, n, only) {
    let hot = null;
    n.querySelectorAll(SEG).forEach(g => {
      const id = g.getAttribute('aria-label'), o = was.g.get(id), i = pressed(g); if (!o) return; if (o.x) g.scrollLeft = o.x; if (g.querySelectorAll('button').length !== o.n || i < 0) return;
      const fresh = o.i >= 0 && o.i !== i; if (fresh) run = { id, from: o.i, to: i, t0: performance.now() }; if (!run || run.id !== id || run.to !== i || performance.now() - run.t0 > TT) return;
      hot = { g, fresh, at: performance.now() - run.t0 }; // dane doszły w trakcie ruchu: rysujemy od nowa, a ruch trwa dalej od tego samego miejsca
    });
    if (!hot) { // lista doszła dopiero po ruchu: zamiast nagle wskoczyć, rozjaśnia się w miejscu szarych wierszy
      if (!only && was.n.querySelector('.n-sk') && !n.querySelector('.n-sk')) { const old = new Set(was.kids.map(x => x.outerHTML)); [...n.children].forEach(x => { if (!old.has(x.outerHTML) && !x.matches('.n-foot,.n-top,' + SEG)) x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 210, easing: FADE }); }); } return;
    }
    const { g, fresh, at } = hot, play = (e, f, o) => { const a = e.animate(f, o); a.currentTime = at; return a; }, bs = [...g.querySelectorAll('button')], a = bs[run.from], b = bs[run.to], W = g.scrollWidth, H = g.offsetHeight;
    g.style.position = 'relative'; const c = g.cloneNode(true), box = e => `inset(${e.offsetTop}px ${W - e.offsetLeft - e.offsetWidth}px ${H - e.offsetTop - e.offsetHeight}px ${e.offsetLeft}px round 1.5rem)`, off = getComputedStyle(a);
    const top = document.createElement('div'); top.className = g.className + ' n-segon'; top.setAttribute('aria-hidden', 'true'); top.append(...c.children); top.querySelectorAll('button').forEach(x => { x.setAttribute('aria-pressed', 'true'); x.tabIndex = -1; ['data-x', 'data-id', 'data-n', 'id'].forEach(k => x.removeAttribute(k)); });
    top.style.cssText = `position:absolute;left:0;top:0;width:${W}px;max-width:none;height:${H}px;margin:0;overflow:hidden;pointer-events:none`; g.append(top);
    const done = () => top.remove(); play(top, [{ clipPath: box(a) }, { clipPath: box(b) }], { duration: TT, easing: EASE, fill: 'forwards' }).onfinish = done; setTimeout(done, TT + 200);
    play(b, [{ backgroundColor: off.backgroundColor, color: off.color }, { backgroundColor: off.backgroundColor, color: off.color }], { duration: TT });
    const mine = [...n.children], me = mine.findIndex(x => x.contains(g)), old = new Set(was.kids.map(x => x.outerHTML)), side = (run.to > run.from ? 1 : -1) * 30; if (only || mine[me] !== g) return;
    const ch = mine.filter((x, i) => i !== me && !x.classList.contains('n-foot') && !old.has(x.outerHTML));
    ch.forEach(x => { if (mine.indexOf(x) < me) { const p = was.kids[mine.indexOf(x)], had = new Set(p ? [...p.children].map(y => y.outerHTML) : []); [...x.children].forEach(y => { if (!had.has(y.outerHTML)) play(y, [{ opacity: 0 }, { opacity: 1 }], { duration: 210, easing: FADE }); }); return; } play(x, [{ opacity: 0 }, { opacity: 1 }], { duration: 210, easing: FADE }); play(x, [{ transform: `translateX(${side}px)` }, { transform: 'none' }], { duration: TT, easing: EASE }); });
    const at0 = new Map(was.kids.map(x => [x.outerHTML, was.y.get(x)])); mine.forEach((x, i) => { const y = i > me && !ch.includes(x) && !x.classList.contains('n-foot') ? at0.get(x.outerHTML) : null; if (y == null) return; const dy = y - x.getBoundingClientRect().top; if (Math.abs(dy) > 1 && Math.abs(dy) < innerHeight) play(x, [{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: TT, easing: EASE }); });
    if (!fresh || !ch.length) return;
    const now = new Set(mine.map(x => x.outerHTML)), w = document.createElement('div'), k = was.n, oi = was.kids.findIndex(x => x.querySelector('button') && x.getAttribute('aria-label') === run.id); // stara treść wychodzi w przeciwną stronę
    was.kids.forEach((x, i) => { if (i <= oi || now.has(x.outerHTML) || x.classList.contains('n-foot')) x.style.visibility = 'hidden'; }); k.querySelectorAll('[id],[name]').forEach(x => { x.removeAttribute('id'); x.removeAttribute('name'); });
    k.style.cssText = `position:absolute;left:${was.r.left}px;top:${was.r.top}px;width:${was.r.width}px;margin:0;background:none`; k.inert = true; w.append(k); ghosts.forEach(x => x.remove()); ghosts = []; ghost(w, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-side}px)` }], 110, FADE);
  }
  /* 4.0.3: przełączniki i zaznaczenia. Ekran rysuje się od nowa, więc przycisk na chwilę dostaje poprzedni stan i dopiero z niego przechodzi w nowy (przejścia są w n2.css). */
  const TOG = 'button[data-x],button[data-n]', keyOf = b => [b.dataset.x || b.dataset.n, b.dataset.id].join('|'), stOf = b => b.getAttribute('aria-checked') || b.getAttribute('aria-pressed') || (b.classList.contains('on') ? 'on' : '');
  const errOf = n => [...n.querySelectorAll('.n-err')].map(x => x.textContent.trim()), togsBefore = n => ({ err: errOf(n), ask: !!n.querySelector('.n-ask'), m: new Map([...n.querySelectorAll(TOG)].filter(b => !b.closest(SEG)).map(b => [keyOf(b), stOf(b)])) });
  function togsAfter(was, n) {
    const l = [...n.querySelectorAll(TOG)].map(b => ({ b, o: was.m.get(keyOf(b)), v: stOf(b), at: b.hasAttribute('aria-checked') ? 'aria-checked' : 'aria-pressed' })).filter(x => x.o != null && x.o !== x.v && !x.b.closest(SEG)), t = l.filter(x => x.b.hasAttribute(x.at));
    if (t.length) { n.classList.add('n-hold'); t.forEach(x => x.b.setAttribute(x.at, x.o)); void n.offsetWidth; n.classList.remove('n-hold'); t.forEach(x => x.b.setAttribute(x.at, x.v)); }
    l.forEach(x => { const s = x.v === 'true' || x.v === 'on' ? x.b.querySelector(':scope>svg:last-child') : null; if (s) s.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: FADE }); });
    // Nowe przyciski (np. „Pokaż wszystkie możliwości”) i nowy komunikat o błędzie pojawiają się miękko. Wiersze list rusza N.flipRows.
    if (!N.flipping) n.querySelectorAll(TOG).forEach(b => { if (was.m.has(keyOf(b)) || b.closest(SEG + ',.n-ask,.n-foot')) return; const r = b.closest('.nr'), m = r && r.querySelector('.nr-main'); if (m && (m === b || !was.m.has(keyOf(m)))) return; b.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: EASE }); });
    n.querySelectorAll('.n-err').forEach((x, i) => { const v = x.textContent.trim(); if (v && v !== was.err[i]) x.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: EASE }); });
    if (!was.ask) n.querySelectorAll('.n-ask').forEach(x => x.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: EASE }));
  }
  /* Jasne ↔ ciemne: nowe kolory rozchodzą się kołem od stukniętego przycisku. Bez View Transitions (starszy telefon) stary kolor tylko się rozpływa. */
  N.themeSwap = (el, go) => {
    const t = A.settings.theme, was = document.body.classList.contains('n-dark'), will = t === 'dark' || (t !== 'light' && !!(mq && mq.matches)), root = document.documentElement;
    if (still() || was === will) { go(); return; }
    if (!document.startViewTransition) { const d = document.createElement('div'); d.style.cssText = `background:${getComputedStyle(document.body).backgroundColor};z-index:99`; go(); ghost(d, [{ opacity: 1 }, { opacity: 0 }], 260, FADE); return; }
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)); root.classList.add('n-vt');
    const v = document.startViewTransition(go); v.ready.then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: 480, easing: 'cubic-bezier(.3,0,.1,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => { }); v.finished.catch(() => { }).then(() => root.classList.remove('n-vt'));
  };
  N.screen = (id, view, html, o = {}) => {
    const el = A.$(id), was = el.querySelector('.n'), same = !!was && was.dataset.v === view, act = document.activeElement;
    const tabs = was && was.dataset.v.split('|')[0] === view.split('|')[0] && el.classList.contains('on') && !still() ? tabsBefore(was) : null, togs = same && !still() ? togsBefore(was) : null;
    const keep = same && el.contains(act) && act !== document.body ? { id: act.id, n: act.dataset.x || act.dataset.n, d: act.dataset.id, at: act.selectionStart } : null;
    el.innerHTML = `<div data-v="${esc(view)}" class="n n-s${o.nav === false ? '' : ' tabs'}${o.cls ? ' ' + o.cls : ''}">${html}</div>`;
    typo(el); document.body.classList.add('n-full'); document.body.classList.toggle('n-tabs', o.nav !== false); paintBar(); N.paintNav(); large();
    if (keep) { const b = keep.id ? A.$(keep.id) : [...el.querySelectorAll('[data-x],[data-n]')].find(x => (x.dataset.x || x.dataset.n) === keep.n && x.dataset.id === keep.d); if (b) { b.focus({ preventScroll: true }); if (keep.at != null && b.setSelectionRange) try { b.setSelectionRange(keep.at, keep.at); } catch (e) { } } }
    if (tabs) tabsAfter(tabs, el.querySelector('.n')); if (togs) togsAfter(togs, el.querySelector('.n'));
    return el.querySelector('.n');
  };
  const large = () => document.body.classList.toggle('n-large', innerWidth / (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) < 19);
  N.h = { and, low, cap, uniq, few: (l, m) => few(l, m), sym, shape, ic, btn, rbtn, pic, typo, foot2: l => foot2(l), quiet: (n, t) => quiet(n, t), day: t => day(t), BACK, X, GO, EASE, FADE, still, hit, ART, reasons, plusOf, plusLine, sortR, allergyItems, noRules };

  N.loading = code => {
    put('load|' + code, `${rbtn('leave', 'Zamknij', X, 'on-navy')}${LENS('<i class="n-wait"></i>')}<div class="n-sheet"><h1>Sprawdzam…</h1><p role="status">Kod ${esc(code)}</p></div>`, { navy: true });
    return true;
  };

  const srcLine = cur => {
    const p = cur.prod, has = !!String(p.ingredients || '').trim(), when = p.modAt ? ', wpis z ' + new Date(p.modAt).toLocaleDateString('pl-PL', { month: '2-digit', year: 'numeric' }) : '';
    if (cur.swapFrom) return 'Zamiast: ' + cur.swapFrom.name;
    if (cur.local || p.localIngr) return p.via === 'photo' ? 'Skład z Twojego zdjęcia' : 'Skład wpisany przez Ciebie';
    if (A.profile.noScores) return 'Tryb bez ocen';
    if (!has && !(cur.snapshot && p.ingOk)) return p.kind === 'cosmetic' ? 'Nie ma składu w bazie kosmetyków' : 'Nie ma składu w bazie';
    if (has && p.kind !== 'cosmetic' && !ingredientsReadable(p.ingredients)) return ingredientsState(p.ingredients) === 'cut' ? 'Skład w bazie jest urwany' : 'Skład w bazie nie jest po polsku';
    if (cur.cached) return 'Zapisane wcześniej w telefonie';
    return (p.kind === 'cosmetic' ? 'Skład z bazy kosmetyków' : 'Skład z bazy') + when;
  };

  /* 3.0.40: następny skan zawsze pod ręką, także przy „Nie dla Kuby”. */
  // Zawsze ten sam przycisk: prawy dolny róg, ten sam rozmiar i kolor, z podpisem (Material 3: główna akcja w prawym dolnym rogu, wraca w to samo miejsce).
  const foot2 = left => `<div class="n-foot2">${left || '<i></i>'}<button class="n-btn n-scan" type="button" data-n="scan"><svg aria-hidden="true"><use href="#i-scan"/></svg>Skanuj</button></div>`;
  const quiet = (n, t) => btn(n, t, true).replace('n-btn sec', 'n-btn quiet'); // „mimo to”: dostępne, ale nie kusi
  /* Nagłówek odpowiedzi. */
  function headOf(cur, ppl, solo, seen) {
    const top = ppl[0], k = top.k, act = A.activeRows().length, off = A.offRows().length, r0 = solo ? top.rs[0] : null;
    const all = ppl.filter(x => x.k === k), names = all.map(x => x.me ? 'Ty' : x.name), hi = solo ? top.rs.filter(r => r.k === 'warn') : [];
    const fresh = solo && noRules(cur.prod), cos = cur.prod.kind === 'cosmetic';
    if (fresh && cos) return { warn: 'Składniki z uwagami', yes: 'Bez większych uwag' }[k] || 'Nie znamy składu';
    if (fresh && k === 'unk') { const u = top.rs.filter(r => r.k === 'unk'); return u.length > 2 ? 'Nie znamy wartości' : 'Nie wiemy, ile ' + and(u.map(r => r.g.replace(' nasyconego', ''))); }
    if (k === 'no') return !solo && names.length > 2 ? (names.length === act ? 'Nie dla Was' : `Nie dla ${names.length} z ${act} osób`) : A.notFor(solo ? ['Ty'] : names);
    if (k === 'trace') { const g = uniq(all.flatMap(x => x.rs.filter(r => r.k === 'trace').map(r => r.gen))); return g.length === 1 ? 'Ślady ' + g[0] : 'Uwaga na ślady'; }
    if (k === 'unk') return 'Nie wiemy';
    if (k === 'soft') return solo || (all.length === 1 && all[0].me) ? 'Tego nie jesz' : all.length === 1 ? all[0].name + ' tego nie je' : names.length > 2 ? `${names.length} z ${act} osób tego nie je` : names.includes('Ty') ? A.notFor(names) : and(names) + ' tego nie jedzą';
    if (k === 'warn') return fresh ? 'Dużo ' + and(hi.map(r => r.g.replace(' nasyconego', ''))) : 'Uwaga, ' + (solo ? hi[0].why : and(uniq(all.map(x => x.rs[0].why)).slice(0, 2)));
    if (k === 'ask') return seen === 'old' ? 'Skład się zmienił' : seen === 'late' ? 'Sprawdź jeszcze raz' : seen === 'now' ? 'Nie widać przeszkód' : 'Sprawdź etykietę';
    if (k === 'na') return 'Sprawdź etykietę';
    if (fresh) return 'Nic w nadmiarze';
    if (k === 'mid') return cap((r0 || top.rs[0]).why);
    if (cur.prod.kind === 'food' && !A.profile.noScores && cur.an && cur.an.score != null && cur.an.score < 50) return `Pasuje, ocena ${cur.an.score} na\u00a0100`; // liczba z metody zamiast słowa „słaby”: to nasza ocena, nie fakt o produkcie
    if (solo) return 'Pasuje Ci';
    if (off || act !== A.familyRows().length) return ppl.length === 1 ? 'Pasuje: ' + top.name : `Pasuje ${ppl.length} osobom`;
    return 'Pasuje wszystkim';
  }

  /* Kafle: { name, why, k, size, id } + wysokości wierszy. */
  function tilesOf(cur, ppl, solo, seen) {
    const src = cur.local || cur.prod.localIngr ? (cur.prod.via === 'photo' ? 'W składzie ze zdjęcia' : 'We wpisanym składzie') : 'W składzie z bazy';
    const s = (A.store.get('d-labels', {}) || {})[cur.prod.code];
    const askText = look => seen === 'now' ? `Etykieta sprawdzona ${day(s.at)}. Przypomnimy ${monthIn(s.at + HALF_YEAR)}.` : seen === 'late' ? `Etykietę sprawdzono ${day(s.at)}. Minęło pół roku, zajrzyj jeszcze raz.` : seen === 'old' ? 'Baza zmieniła skład po Twoim sprawdzeniu. Zajrzyj jeszcze raz.' : `${src} nie ma ${look}. Sprawdź etykietę.`;
    let list;
    if (solo) {
      const fresh = cur.prod.kind !== 'cosmetic' && noRules(cur.prod);
      const me = ppl[0], g = {}, many = k => me.rs.filter(x => x.k === k).length > 3; me.rs.forEach(r => { const key = r.fat && fresh ? 'yes|' + r.t : ['ask', 'yes'].includes(r.k) || (r.k === 'unk' && r.al) || (['no', 'trace'].includes(r.k) && many(r.k)) ? r.k : r.k + '|' + r.t; (g[key] = g[key] || []).push(r); });
      list = Object.values(g).map((rs, i, l) => {
        const k = rs[0].k, one = rs.length === 1, names = rs.length > 3 ? (rs[0].al ? (k === 'ask' || k === 'unk' ? 'Alergeny' : rs.length + '\u00a0' + plural(rs.length, 'alergen', 'alergeny', 'alergenów')) : rs.length + ' rzeczy') : cap(and(rs.map((r, j) => j ? low(r.t) : r.t)));
        if (k === 'yes' && !one) return { id: 'yes', k, name: l.length === 1 ? (fresh ? 'Mało' : 'Wszystko pasuje') : fresh ? 'Mało' : 'Reszta pasuje', why: fresh ? and(rs.map(r => r.g.replace(' nasyconego', ''))) : uniq(rs.map(r => r.why)).slice(0, 4).join(', ') };
        const ls = and(rs.map(r => low(r.t))), all = rs.length > 3 && rs[0].al;
        return { id: k + '|' + (all ? '*' : rs[0].t), k, name: names, why: k === 'ask' ? null : all ? (k === 'no' ? 'są: ' + ls : k === 'trace' ? 'mogą być: ' + ls : 'nie wiemy, czy są: ' + ls) : rs[0].solo || rs[0].why, look: askNames(rs.map(r => r.gen)) };
      });
      if (!list.length) list = [{ id: 'yes', k: 'yes', name: 'Bez uwag', why: 'nic nie zgłaszamy' }];
    } else {
      const ok = ppl.filter(x => x.k === 'yes'), rest = ppl.filter(x => x.k !== 'yes');
      const join = ok.length > 1 && !rest.some(x => x.k !== 'ask') && !(ok.length < 4 && ok.some(x => x.plus.length)); // z „na plus” każdy ma własny kafel
      const own = s => s.replace('alergenów z Twojej listy', 'zaznaczonych alergenów'), group = k => { const l = rest.filter(x => x.k === k && (k !== 'unk' || x.al)); return l.length > 2 ? l : []; };
      const merged = ['unk', 'ask', 'na'].map(k => [k, group(k)]).filter(x => x[1].length), inG = new Set(merged.flatMap(x => x[1].map(y => y.id)));
      list = rest.filter(x => !inG.has(x.id)).map(x => ({ id: x.id, k: x.k, al: x.al, name: x.name, why: x.k === 'ask' ? null : x.why, look: own(x.look) }))
        .concat(merged.map(([k, l]) => ({ id: l[0].id, k, al: true, name: l.length === ppl.length ? 'Wszyscy' : l.length + ' ' + plural(l.length, 'osoba', 'osoby', 'osób'), why: k === 'ask' ? null : k === 'na' ? 'alergii w kosmetykach nie sprawdzamy' : 'nie wiemy: ' + few(uniq(l.flatMap(x => x.rs.filter(r => r.k === 'unk' && r.al).map(r => low(r.t)))), 6), look: own(askNames(uniq(l.flatMap(x => x.asks.map(r => r.gen))))), who: l.length === ppl.length ? '' : and(l.map(x => x.name)) }))).sort((a, b) => rk(a) - rk(b))
        .concat(join ? [{ id: ok[0].id, k: 'yes', name: and(ok.map(x => x.name)), why: uniq(ok.map(x => x.why)).slice(0, 4).join(', ') }] : ok.map(x => ({ id: x.id, k: x.k, name: x.name, why: x.why })));
    }
    if (A.profile.noScores && cur.prod.kind !== 'cosmetic') {
      const nm = cur.prod.nutriments || {}, f = v => String(Math.round(v * 10) / 10).replace('.', ','), per = cur.prod.drink ? '100 ml' : '100 g';
      if (list.length === 1 && list[0].k === 'yes') list = [];
      [['Cukier', nm.sugars, 'g'], ['Tłuszcz nasycony', nm.sat, 'g'], ['Sól', nm.salt, 'g'], ['Energia', nm.kcal, 'kcal']].forEach(([t, v, u]) => list.push({ id: 'n|' + t, k: 'plain', name: t, why: v == null ? 'nie wiemy' : `${f(v)} ${u} w ${per}` }));
    }
    const top = list[0] ? list[0].k : 'yes', n = list.length;
    const asks = list.filter(t => t.k === 'ask').length, noes = list.filter(t => t.k === 'no').length, good = ['ask', 'yes'].includes(top) && list.every(t => ['ask', 'yes'].includes(t.k));
    let full = 1, share = n > 4 ? 0.42 : n === 2 ? 0.6 : 0.56;
    if (top === 'plain') { full = 0; }
    else if (good) { full = n; share = 0.64; }
    else if (n < 4 && list.every(t => t.k === top)) full = n;
    else if (noes > 3) full = 0; // cztery i więcej „nie”: siatka po dwa, żeby wszystkich było widać bez przewijania
    else if (noes > 1) full = noes;
    const small = n - full, rows = [];
    for (let i = 0; i < full; i++) rows.push(good ? (list[i].k === 'ask' ? (asks < n ? 0.64 : 1) / asks : asks ? 0.36 : 1 / n) : full === n ? 1 / n : full > 1 ? 0.72 / full : share);
    const sr = Math.ceil(small / 2), left = 1 - rows.reduce((a, b) => a + b, 0);
    for (let i = 0; i < sr; i++) rows.push((left > 0.05 ? left : 1) / sr);
    list.forEach((t, i) => {
      t.size = i >= full ? (small % 2 && i === n - 1 ? 'wide' : 'half') : rows[i] > 0.38 ? 'big' : 'wide';
      if (t.k === 'ask') t.why = t.size === 'half' ? 'nie widać ' + t.look : askText(t.look);
      if (t.who) t.why = t.who + '. ' + cap(t.why);
      t.q = i === 0 && t.k !== 'plain'; if (t.size !== 'half') t.plus = solo ? (i === 0 && t.k !== 'plain' ? ppl[0].plus : null) : t.who || t.al ? null : (ppl.find(x => x.id === t.id && x.name === t.name) || {}).plus;
    });
    return { list, rows };
  }
  const tile = (t, seen) => `<button class="nt nt-${t.k} nt-${t.size}${t.name.split(/\s/).some(w => w.length > 8) ? ' long' : ''}${t.k !== 'ask' ? '' : seen === 'old' ? ' changed' : seen === 'now' ? ' seen' : ''}" type="button" data-n="${t.k === 'plain' ? 'full' : 'why'}" data-id="${esc(t.id)}" aria-label="${esc(t.name)}: ${esc(t.why)}.${t.plus && t.plus.length ? ` Na plus: ${esc(and(t.plus))}.` : ''} Dlaczego?">${t.size === 'big' ? `<b class="nt-nm">${esc(t.name)}</b>` : ''}<span class="nt-t">${t.size === 'big' ? '' : `<b>${esc(t.name)}</b>`}<span>${esc(t.why)}</span>${plusLine(t.plus)}${t.q ? '<em>Dlaczego?</em>' : ''}</span>${sym(t.k, t.k === 'ask' && seen === 'now')}</button>`;

  /* Wiersze: pełne kafle pojedynczo, małe po dwa. Wolne miejsce dzielimy według wagi wiersza. */
  function rowsHtml(t, seen) {
    const out = []; let i = 0;
    t.rows.forEach(r => { const half = t.list[i].size === 'half' && t.list[i + 1], l = t.list.slice(i, i + (half ? 2 : 1)); i += l.length; out.push(`<div class="n-row" style="flex-grow:${Math.max(8, Math.round(r * 100))}">${l.map(x => tile(x, seen)).join('')}</div>`); });
    return out.join('');
  }
  /* 4.1.0: ogólna ocena jest na odpowiedzi tylko wtedy, gdy nikt niczego nie ustawił. Gdy pilnujemy konkretnych rzeczy, odpowiada rodzina, a ocena czeka w „Pełnym składzie”.
     3.0.38: ogólna ocena składu pod kaflami. Wyjątek: alergia, ślady i brak składu, tam liczy się tylko ostrzeżenie. */
  function scoreHtml(cur, ppl) {
    const s = cur.an && cur.an.score; if (A.profile.noScores || s == null || !noRules(cur.prod) || ['no', 'trace'].includes(ppl[0].k) || (ppl[0].k === 'unk' && ppl[0].al)) return '';
    return `<div class="n-menu n-score"><button type="button" data-n="score"><span><b>Ogólna ocena składu: ${s} na 100</b><small>${esc(low(grade(s).label))}${cur.an.partial ? ', brakuje części danych' : ''}</small></span>${ic(GO)}</button></div>`;
  }
  /* Z czego jest ocena (Pełny skład). */
  function scoreCard(cur) {
    const an = cur.an, p = cur.prod; if (A.profile.noScores || !an || an.score == null) return '';
    if (p.kind === 'cosmetic') return `<section class="n-card n-scorecard"><h2>Ogólna ocena składu: ${an.score}\u00a0na\u00a0100</h2><p class="n-how">100 punktów minus 15 za każdy składnik z umiarkowanymi zastrzeżeniami i minus 40 za każdy z dużymi.</p></section>`;
    const v = k => (an.parts.find(x => x.key === k) || {}).v, bad = (an.additives || []).filter(a => a.level >= 2).length, nv = Number(p.nova);
    const row = (l, sub, k, w) => `<tr><th scope="row">${l}<small>${esc(sub)}</small></th><td>${v(k) == null ? 'brak' : v(k)}</td><td>waga ${w}%</td></tr>`;
    return `<section class="n-card n-scorecard"><h2>Ogólna ocena składu: ${an.score}\u00a0na\u00a0100</h2><table class="n-how">${row('Wartość odżywcza', an.nutriscore ? 'Nutri-Score ' + String(an.nutriscore).toUpperCase() + (an.nutriscoreEstimated ? ', szacunkowy' : '') : 'nie ma w bazie', 'nutrition', 60)}${row('Dodatki', !an.additivesKnown ? 'nie znamy składu' : bad ? bad + ' z zastrzeżeniami' : 'bez zastrzeżeń', 'additives', 30)}${row('Przetworzenie', nv >= 1 && nv <= 4 ? 'NOVA ' + nv + ' z 4' : 'nie ma w bazie', 'processing', 10)}</table>${an.capped ? `<p class="n-strong">Najwyżej 49, bo w składzie jest ${esc(an.capBy.join(', '))}.</p>` : ''}${an.floored ? '<p class="n-strong">Prosty produkt dostaje co najmniej 25.</p>' : ''}<p class="n-how">Każda część ma od 0 do 100 punktów. Porównuj podobne produkty: jogurt z jogurtem, nie z olejem.</p></section>`;
  }
  const needPhoto = (cur, ppl) => ppl.some(x => x.k === 'unk') && !(String(cur.prod.ingredients || '').trim() && ingredientsReadable(cur.prod.ingredients)) && !(cur.snapshot && cur.prod.ingOk);
  const fileBtn = (label, sec) => `<span class="n-btn n-file${sec ? ' sec' : ''}">${label}<input type="file" id="nShot" accept="image/*" capture="environment" aria-label="${label}"></span>`;

  function buttons(cur, ppl, solo, seen) {
    const k = ppl[0].k, need = ppl.some(x => x.asks.length) && seen !== 'now', none = noRules(cur.prod), fresh = none && cur.prod.kind !== 'cosmetic' && A.activeRows().length === 1;
    if (cur.taken) return foot2(btn('list', 'Pokaż listę', true));
    // 3.0.41: przycisk mówi, dlaczego warto, i otwiera listę. Zamiana dopiero po obejrzeniu powodów.
    const swapBtn = why => { const l = cur.nAlts, a = l[0]; return `<button class="n-swap" type="button" data-n="alts">${pic(a.pr, 'sm')}<span><b>Zamiennik: ${esc(a.pr.name)}</b><small>${esc(why)}</small></span>${ic(GO)}</button>`; };
    const wait = t => `<div class="n-swap wait" role="status">${t}</div>`;
    const undo = cur.swapFrom ? btn('unswap', 'Cofnij zamianę', true) : '', tell = fresh ? btn('profile', 'Czego nie jesz?', true) : '';
    if (k === 'no') {
      const a = cur.nAlt, take = quiet('take', 'Weź mimo to');
      if (cur.swapFrom) return btn('unswap', 'Cofnij zamianę') + foot2(take);
      return (a === undefined ? wait('Szukam zamiennika…') : a ? swapBtn(altWhy(cur)) : cur.prod.kind === 'food' ? '<p class="n-none">Nie znaleźliśmy zamiennika.</p>' : '') + foot2(take);
    }
    if (k === 'trace') return (undo ? btn('unswap', 'Cofnij zamianę') : '') + foot2(quiet('take', 'Biorę mimo śladów'));
    if (wantsBetter(cur, ppl) && cur.nAlt !== null) {
      const a = cur.nAlt;
      return (a ? swapBtn(a.gain) : wait('Szukam lepszego…')) + foot2(btn('take', 'Do koszyka', true));
    }
    if (k === 'unk' && !none) {
      if (needPhoto(cur, ppl)) { const sec = undo || (ppl[0].al ? '' : btn('take', 'Do koszyka', true)); return sec ? fileBtn('Sfotografuj skład') + foot2(sec) : foot2(fileBtn('Sfotografuj skład')); }
      if (ppl[0].al) return (undo ? btn('unswap', 'Cofnij zamianę') : '') + foot2(quiet('take', 'Weź mimo to'));
    }
    if (need) return btn('label', 'Sprawdzam etykietę') + foot2(undo || btn('take-home', 'Sprawdzę w domu', true));
    return undo || tell ? btn('take', 'Do koszyka') + foot2(undo || tell) : foot2(btn('take', 'Do koszyka'));
  }

  /* W domu, gdy coś się kończy: skan i „Na listę”, bez odkładania do koszyka. W tym samym miejscu widać, że już tam jest. */
  const toList = (cur, ppl) => { const p = cur.prod, on = Shelf.hasCode(A.shelves, p.code); return p.kind !== 'food' || cur.taken || (ppl[0].k === 'no' && !on) ? '' : `<button class="n-pillb" type="button" data-n="${on ? 'list' : 'add'}">${on ? 'Na liście' : 'Na listę'}</button>`; };
  function lessHtml(p) {
    const q = p.qchg && p.qchg.length > 1 ? p.qchg : null; if (!q) return '';
    const a = q[q.length - 2], z = q[q.length - 1], x = parseFloat(String(a[2]).replace(',', '.')), y = parseFloat(String(z[2]).replace(',', '.'));
    const unit = s => String(s).replace(/[\d.,\s]/g, ''); if (!(x > 0 && y > 0 && y < x) || unit(a[2]) !== unit(z[2])) return '';
    return `<div class="n-card n-less"><b>W opakowaniu jest o ${String(Math.round((x - y) * 100) / 100).replace('.', ',')} ${esc(unit(z[2]))} mniej</b><p><span>Było</span><i style="width:100%"></i><b>${esc(a[2])}</b></p><p class="now"><span>Jest</span><i style="width:${Math.round(y / x * 100)}%"></i><b>${esc(z[2])}</b></p><small>Według wpisów w Open Food Facts.</small></div>`;
  }
  function answer(cur) {
    const ppl = N.people(cur).sort((a, b) => rk(a) - rk(b)), solo = A.activeRows().length === 1 || noRules(cur.prod), p = cur.prod;
    const list = ppl.length ? ppl : [{ id: 'me', me: true, name: 'Ty', rs: [], k: 'yes', why: '', asks: [], look: '' }];
    const seen = N.seen(cur, list), t = tilesOf(cur, list, solo, seen), off = A.offRows();
    const plainHead = A.profile.noScores && !['no', 'trace', 'unk', 'soft', 'ask'].includes(list[0].k), head = plainHead ? (N.nm(p.name) || 'Produkt bez nazwy') : headOf(cur, list, solo, seen);
    cur.nPpl = list; // przyciski (powód zamiennika) czytają osoby już przy rysowaniu
    put('a|' + p.code, `<div class="n-bar">${rbtn('leave', 'Wróć', BACK)}${toList(cur, list)}${rbtn('more', 'Więcej', DOTS)}</div>
      <header class="n-head"><div><h1>${esc(head).replace(/ ([aiouwz]) /g, ' $1\u00a0')}</h1><p class="n-name">${esc(plainHead ? p.quantity || p.brand || '' : N.nm(p.name) || 'Produkt bez nazwy')}</p><p>${esc(srcLine(cur))}</p></div><button class="n-picbtn" type="button" data-act="photo-open" aria-label="Powiększ zdjęcie produktu"${A.safeImg(p.image) ? '' : ' disabled'}>${pic(p)}</button></header>
      <div class="n-tiles${t.rows.length > 1 && scoreHtml(cur, list) ? ' tight' : ''}${t.list.filter(x => x.size === 'half').length > 3 ? ' crowd' : ''}">${rowsHtml(t, seen)}</div>${scoreHtml(cur, list)}
      ${off.map(r => { const items = allergyItems(cleanProfile(r.p)); return `<div class="n-off"><span>Nie liczymy: <b>${esc(r.id === 'me' ? 'Ciebie' : r.name)}</b>${items.length ? `<br>nie sprawdzamy ${esc(askNames(uniq(items.map(i => i.own ? '„' + i.gen + '”' : i.gen))))}` : ''}</span><button type="button" data-n="count" data-id="${esc(r.id)}">Przywróć</button></div>`; }).join('')}
      ${N.ours && seen !== 'old' && N.ours.changed(p.code) ? `<button class="n-link" type="button" data-x="ourchg" data-id="${esc(p.code)}">Zmienił się skład. Zobacz, co doszło</button>` : ''}${lessHtml(p)}${A.profile.noScores ? '<p class="n-note">Bez kolorów i słów „dużo” czy „mało”. Ostrzeżenie o alergii zostaje.</p>' : ''}
      <div class="n-foot">${buttons(cur, list, solo, seen)}</div>`);
    cur.nPpl = list; cur.nSolo = solo; cur.nTiles = t.list;
    if ((list[0].k === 'no' || wantsBetter(cur, list)) && cur.nAlt === undefined && !cur.nAltBusy) findAlt(cur);
    if (N.afterAnswer) N.afterAnswer(cur);
    if (cur.nBuzz) { cur.nBuzz = false; try { if (navigator.vibrate && A.settings.sound !== false) navigator.vibrate({ no: [70, 50, 70, 50, 140], trace: [60, 60, 60], unk: [60, 60, 60], warn: [40, 60, 40], soft: [40, 60, 40] }[list[0].k] || 30); } catch (e) { } }
  }
  /* 3.0.38: lepszy produkt także bez alergii: gdy czegoś jest dużo albo ocena składu jest poniżej 50. */
  const highs = ppl => ppl.flatMap(x => x.rs.filter(r => r.k === 'warn' && r.watch));
  const wantsBetter = (cur, ppl) => {
    const p = cur.prod, k = ppl[0].k, s = cur.an && cur.an.score;
    if (p.kind !== 'food' || A.profile.noScores || cur.swapFrom || cur.taken || s == null || !['warn', 'mid', 'yes'].includes(k)) return false;
    return highs(ppl).length > 0 || (s < 50 && !(A.dataGaps && A.dataGaps(p).length));
  };
  /* Ta sama kategoria, ocena co najmniej 50 i o 10 wyższa, pasuje wszystkim, a tego, czego było dużo, jest wyraźnie mniej. */
  const CELL = { sugar: ['sugars', 'cukier'], satfat: ['sat', 'tłuszcz nasycony'], salt: ['salt', 'sól'] };
  function betterPick(cur, list) {
    const p = cur.prod, bad = highs(cur.nPpl), keys = uniq(bad.map(r => r.watch)), num = keys.find(k => CELL[k]), f = v => String(Math.round(v * 10) / 10).replace('.', ',') + ' g';
    const lv = (x, an) => watchInsights(x, an, uniq(keys.concat('sugar', 'satfat', 'salt'))).filter(w => w.level === 'high' || w.level === 'yes').map(w => w.key), was = lv(p, cur.an);
    let best = null;
    (list || []).forEach(x => {
      if (!x || !x.code || x.code === p.code || !x.name) return;
      const an = analyze(x); if (an.score == null || an.parts.length < 2 || an.score < Math.max(50, cur.an.score + 10)) return;
      let ask = false; for (const r of A.activeRows()) { const s = A.personState(x, an, r.p); if (s.st === 'ask') ask = true; else if (s.st !== 'ok') return; }
      const now = lv(x, an); if (now.some(k => !was.includes(k)) || (keys.length && now.includes(keys[0]))) return;
      const a = num && (p.nutriments || {})[CELL[num][0]], b = num && (x.nutriments || {})[CELL[num][0]]; if (num && (a == null || b == null || b > a * 0.75)) return;
      const my = !!(A.inMyStore && A.inMyStore(x)), c = { pr: x, min: an.score, my, ask, n: now.length, gain: (num ? `${CELL[num][1]} ${f(b)} zamiast ${f(a)}` : `ocena składu ${an.score} zamiast ${cur.an.score}`) + (ask ? ', sprawdź etykietę' : '') };
      if (!best || my > best.my || (my === best.my && (c.n < best.n || (c.n === best.n && c.min > best.min)))) best = c;
    });
    return best;
  }
  /* Dlaczego ten zamiennik: czego w nim nie widać, a w zeskanowanym produkcie jest. */
  const altWhy = cur => { const g = uniq(cur.nPpl.flatMap(x => x.rs.filter(r => r.k === 'no').map(r => r.gen))); return 'nie widać ' + (g.length > 3 ? 'tych alergenów' : and(g)); };
  /* 3.0.41: Lupka wybiera za kupującego. Jeden produkt z krótkim powodem, dwa inne do stuknięcia, liczby dopiero po „Dlaczego ten?”.
     Kolejność: co już kupujecie albo lubicie, co jest w Waszym sklepie, co jest najbardziej podobne, na końcu ocena składu.
     Smaku, zapachu i ceny nie znamy, więc podobieństwo i Wasze wcześniejsze zakupy zastępują zgadywanie. */
  const known = x => A.isFav(x.code) ? 'fav' : ((A.store.get('d-bought', {}) || {})[x.code] || {}).n >= 1 ? 'bought' : '';
  const stems = x => { const br = fold(x.brand || '').split(/[^a-z0-9]+/); return fold(x.name || '').split(/[^a-z0-9]+/).filter(w => w.length >= 5 && !br.includes(w)).map(w => w.slice(0, 5)); };
  const alike = (p, x, nar) => { const own = (p.categories || []).slice(-1)[0], s = stems(p); return (!!own && own !== nar && (x.categories || []).includes(own)) || stems(x).some(w => s.includes(w)); };
  /* Ocena każdego produktu raz, porcjami, żeby ekran nie zamierał na długiej kategorii. pick([x]) = wynik jednego produktu albo null. */
  async function ranked(cur, list, pick, nar) {
    const p = cur.prod, was = cur.an.score, out = []; let t0 = performance.now();
    for (const x of list) {
      if (performance.now() - t0 > 12) { await new Promise(r => setTimeout(r, 0)); t0 = performance.now(); }
      const c = pick([x]); if (!c) continue;
      const s = analyze(x).score, fine = s != null && (s >= 50 || (was != null && s >= was));
      out.push({ ...c, t: known(x) ? 0 : fine && A.inMyStore(x) ? 1 : fine && alike(p, x, nar) ? 2 : 3 });
    }
    return out.sort((a, b) => a.t - b.t || (a.n || 0) - (b.n || 0) || b.min - a.min);
  }
  /* Wybór innego: oba zdjęcia zamieniają się miejscami, żeby było widać, co się stało. Bez ruchu, gdy telefon ma ograniczone animacje. */
  function flip(change, was, now) {
    const el = c => { const b = document.querySelector(`.n [data-n=altsel][data-id="${c}"]`), s = document.querySelector('.n [data-n=swap]'); return b ? b.querySelector('.n-pic') : s && s.dataset.id === c ? document.querySelector('.n-pick>.n-pic') : null; };
    const at = [was, now].map(c => { const e = el(c); return e && e.getBoundingClientRect(); }); change(); window.scrollTo({ top: 0 });
    const n = document.querySelector('.n'); if (n) { n.classList.remove('in', 'sub'); n.classList.add('sel'); const s = n.querySelector('.n-pick h2'); if (s) { s.tabIndex = -1; s.focus({ preventScroll: true }); } }
    if (still()) return;
    [was, now].forEach((c, i) => { const e = el(c), a = at[i]; if (!e || !a || !e.animate) return; const b = e.getBoundingClientRect(); if (b.width) e.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.25,1)' }); });
  }
  /* Czym inny produkt różni się od pokazanego: krótkie określenia, najważniejsze pierwsze. */
  function traits(cur, x, m) {
    const p = cur.prod, nar = cur.nNar, a = x.nutriments || {}, b = m.nutriments || {}, less = (k, min) => a[k] != null && b[k] != null && b[k] - a[k] >= min && a[k] <= b[k] * 0.75, k = known(x), s = A.inMyStore(x), g = analyze(x).score - analyze(m).score;
    const t = [k === 'fav' && 'kupowane stale', k === 'bought' && 'już kupowane', s && !A.inMyStore(m) && 'jest w: ' + A.storeLabel(s), alike(p, x, nar) && !alike(p, m, nar) && 'bardziej podobne'];
    if (!A.profile.noScores) t.push(less('sugars', 2) && 'mniej cukru', less('sat', 1) && 'mniej tłuszczu', less('salt', 0.2) && 'mniej soli', g >= 10 && 'wyższa ocena składu', g <= -10 && 'niższa ocena składu');
    return t.filter(Boolean).concat(A.profile.noScores ? 'ta sama kategoria' : 'podobny skład');
  }
  function alts(cur) {
    const p = cur.prod; if (!(cur.nAlts || []).length) return answer(cur);
    if (!cur.nOrd) { // pokazany wybór, potem dwa możliwie różne, potem reszta
      const [m, ...rest] = cur.nAlts, seen = new Set(), two = rest.filter(a => { const t = traits(cur, a.pr, m.pr).find(y => !seen.has(y) && !/^(podobny|niższa|ta sama)/.test(y)); return t && seen.add(t); }).slice(0, 2);
      cur.nOrd = [m].concat(two, rest.filter(a => !two.includes(a)));
    }
    const l = cur.nOrd, a = l[0], x = a.pr, { pros, cons } = diff(p, cur.an, x, analyze(x)), k = known(x), st = A.inMyStore(x), li = (s, t) => `<li>${sym(s)}<span>${esc(t)}</span></li>`, up = s => s[0].toUpperCase() + s.slice(1);
    const why = [cur.nPpl[0].k === 'no' ? up(altWhy(cur)) : '', k ? (k === 'fav' ? 'Kupowane stale' : 'Już to kupowane') : st ? 'Jest w: ' + A.storeLabel(st) : alike(p, x, cur.nNar) ? 'Podobny rodzaj' : '', pros.length ? up(short(pros)) : ''].filter(Boolean);
    const others = l.slice(1, cur.nMore ? 99 : 3), left = l.length - 1 - others.length, used = new Set(), tag = o => { const ts = traits(cur, o.pr, x), t = ts.find(y => !used.has(y)) || ts[0]; used.add(t); return t; }; // dwa produkty obok siebie: dwa różne powody
    put('z|' + p.code + x.code, `<div class="n-top">${rbtn('back', 'Wróć do odpowiedzi', BACK)}<div><h1>${a === cur.nAlts[0] ? 'Nasz wybór' : 'Twój wybór'}</h1><p>zamiast: ${esc(p.name || 'ten produkt')}</p></div></div>
      <section class="n-card n-pick">${pic(x)}<h2>${esc(x.name)}</h2><p>${esc([x.brand, x.quantity].filter(Boolean).join(', '))}</p>
        <ul>${why.map(t => li('yes', t)).join('')}${cons.length ? li('warn', up(short(cons))) : ''}</ul>
        <button class="n-link" type="button" data-n="altwhy" aria-expanded="${!!cur.nWhy}">Dlaczego ten?</button>
        ${cur.nWhy ? `<div class="n-pickwhy">${pros.concat(cons).length ? `<table><tr><th>w ${p.drink ? '100 ml' : '100 g'}</th><th>ten</th><th>teraz</th></tr>${pros.concat(cons).map(o => `<tr><td>${esc(o.n)}</td><td><b>${esc(o.is)}</b></td><td>${esc(o.was)}</td></tr>`).join('')}</table>` : ''}
          <p>Najpierw bierzemy to, co już było kupowane, potem produkty z wybranych sklepów, potem podobny rodzaj, na końcu wyższą ocenę składu. Smaku i ceny nie znamy.</p><button class="n-link" type="button" data-n="see" data-id="${esc(x.code)}">Zobacz cały skład</button></div>` : ''}</section>
      ${cur.nPpl[0].k === 'no' || a.ask ? '<p class="n-note">Dane z bazy. Przed zakupem sprawdź etykietę.</p>' : ''}
      ${others.length ? `<h2 class="n-h2">Wolisz coś innego?</h2><div class="n-others">${others.map(o => `<button type="button" data-n="altsel" data-id="${esc(o.pr.code)}">${pic(o.pr, 'sm')}<b>${esc(o.pr.name)}</b><small>${esc(tag(o))}</small></button>`).join('')}</div>${left > 0 ? `<button class="n-link n-morealt" type="button" data-n="altmore">Pokaż jeszcze ${left}</button>` : ''}` : ''}
      <div class="n-foot">${foot2(btn('swap', 'Zamień', false, ` data-id="${esc(x.code)}" aria-label="Zamień na: ${esc(x.name)}"`))}</div>`);
  }
  /* „Dużo mniej cukru i tłuszczu”: słowa zamiast liczb, najwyżej dwie rzeczy o tej samej sile. */
  const short = l => l[0].k ? `${l[0].much ? 'dużo ' : ''}${l[0].dir} ${and(l.filter(o => o.k && o.much === l[0].much).slice(0, 2).map(o => o.k))}` : l[0].dir;
  /* Tylko różnice, które coś znaczą, w obie strony („mniej cukru”, ale też „więcej soli”). Najpierw to, czego teraz jest dużo. */
  function diff(p, an, x, ax) {
    const f = v => String(Math.round(v * 10) / 10).replace('.', ',') + ' g', pros = [], cons = [], a = p.nutriments || {}, b = x.nutriments || {}; if (A.profile.noScores) return { pros, cons };
    [['sugars', 'cukru', 2, 'sugars', 'cukier'], ['sat', 'tłuszczu', 1, 'saturated-fat', 'tłuszcz nasycony'], ['salt', 'soli', 0.2, 'salt', 'sól']].map(m => ({ m, was: a[m[0]], is: b[m[0]], hi: nutrientLevel(m[3], a[m[0]], p.drink) === 'high' })).filter(o => o.was != null && o.is != null).sort((q, r) => r.hi - q.hi).forEach(({ m, was, is }) => {
      const o = { k: m[1], n: m[4], is: f(is), was: f(was) };
      if (was - is >= m[2] && is <= was * 0.75) pros.push({ ...o, dir: 'mniej', much: is <= was * 0.5 });
      else if (is - was >= m[2] && was <= is * 0.75) cons.push({ ...o, dir: 'więcej', much: was <= is * 0.5 });
    });
    if (an && ax && an.score != null && ax.score != null && Math.abs(ax.score - an.score) >= 10) (ax.score > an.score ? pros : cons).push({ n: 'ocena składu', is: ax.score, was: an.score, dir: ax.score > an.score ? 'wyższa ocena składu' : 'niższa ocena składu' });
    return { pros, cons };
  }
  async function findAlt(cur) {
    cur.nAltBusy = true; let a = [];
    const p = cur.prod, no = cur.nPpl[0].k === 'no'; let late = false; const wait = new Promise(r => setTimeout(() => { late = true; r(); }, 8000));
    try {
      if (p.kind === 'food' && (p.categories || []).length) await Promise.race([wait, (async () => {
        const full = l => (A.withDetail ? l.map(A.withDetail) : l).filter(x => A.sameUse(p, x)), g = await A.pickCompareCats(p, c => A.fetchCategory(c)), use = full(g.list), nar = cur.nNar = g.cats[0];
        const pick = no ? l => A.familyAltPick(p, l) : l => betterPick(cur, l), done = new Set([p.code]);
        const add = async l => {
          l = l.filter(x => !done.has(x.code)); l.forEach(x => done.add(x.code)); if (late || !l.length) return;
          const top = (await ranked(cur, l, pick, nar)).slice(0, 40); if (!top.length || late) return;
          for (const c of await ranked(cur, await A.fullData(top.map(c => c.pr)), pick, nar)) if (!late && a.length < 5 && !a.some(y => fold(y.pr.name) === fold(c.pr.name))) a.push(c); // ta sama nazwa (inna wielkość) nie zajmuje drugiego miejsca
        };
        await add(nar ? use.filter(x => (x.categories || []).includes(nar)) : use);
        // 3.0.42: w wąskiej kategorii („musli z owocami”) może nie być nic dla tej rodziny. Szukamy szerzej („musli”, „płatki”), aż będzie z czego wybrać.
        if (nar && (no ? a.length < 2 : !a.length)) await add(use);
        for (const c of (A.widerCats ? A.widerCats(p, g.cats) : [])) { if (late || a.length >= (no ? 2 : 1)) break; await add(full(await A.fetchCategory(c))); }
      })()]);
    } catch (e) { }
    cur.nAlts = a || []; cur.nAlt = cur.nAlts[0] || null; cur.nAltBusy = false;
    const hs = history.state || {}; if (!cur.nv && hs.nv === 'z' && hs.c === p.code && cur.nAlt) cur.nv = 'z'; // powrót z „Zobacz cały skład”
    if (A.currentProduct() === cur && ['a', 'z'].includes(cur.nv || 'a') && A.current.screen === 'product') draw();
  }

  /* „Dlaczego?”: powód jednej osoby (albo jeden powód) i jej składnik w składzie. */
  function why(cur) {
    const solo = cur.nSolo, tiles = cur.nTiles.filter(t => t.k !== 'plain'), p = cur.prod;
    const items = solo ? tiles : cur.nPpl.map(x => ({ id: x.id, k: x.k, name: x.name, why: x.why }));
    const sel = items.find(t => t.id === cur.narg) || items[0]; if (!sel) return answer(cur);
    const rs = solo ? cur.nPpl[0].rs.filter(r => sel.id === 'yes' ? r.k === 'yes' : r.k === sel.k && (r.k === 'ask' || (r.k === 'unk' && r.al) || sel.id.endsWith('|*') || r.t === sel.id.split('|')[1])) : cur.nPpl.find(x => x.id === sel.id).rs;
    const bad = rs.filter(r => ['no', 'trace', 'soft', 'warn', 'mid'].includes(r.k) && r.words), top = rs[0] || { k: 'yes' }, has = !!String(p.ingredients || '').trim(), [main, tr] = sides(p);
    const st = has && !(cur.local || p.localIngr) ? ingredientsState(p.ingredients) : '', alien = has && ingredientsState(p.ingredients) === 'foreign';
    let any = false; const now = N.seen(cur, cur.nPpl) === 'now', ok = t => t.k === 'ask' && now ? ' seen' : '';
    const paint = (txt, isTr) => cut(txt).map(t => { if (isSep(t)) return esc(t); const r = bad.find(x => (isTr ? x.k === 'trace' : x.k !== 'trace') && (hit(t, x.words) || (alien && hitF(t, x.words)))); if (!r) return esc(t); any = true; return `${/^\s/.test(t) ? ' ' : ''}<mark class="m-${r.k}">${esc(t.trim())}</mark>`; }).join('');
    const body = paint(main, false) + (tr ? ' ' + paint(tr, true) : '');
    const src = cur.local || p.localIngr ? (p.via === 'photo' ? 'z Twojego zdjęcia' : 'wpisany przez Ciebie') : has ? 'z bazy, sprawdź etykietę' : cur.snapshot && p.ingOk ? 'bez połączenia' : 'brak w bazie';
    const al = rs.filter(r => r.al), g = askNames(uniq(al.map(r => r.gen))), per = p.drink ? '100 ml' : '100 g';
    const note = top.note || (top.k === 'no' ? (any ? (alien ? `Skład nie jest po polsku. Zaznaczone słowo oznacza: ${low(top.t)}.` : '') : top.kat ? `W tekście składu tego nie widać, ale to ${top.kat}.` : alien ? `Baza zaznacza alergen: ${low(top.t)}. Skład nie jest po polsku i nie umiemy wskazać tego słowa.` : `Baza zaznacza alergen: ${low(top.t)}. W tekście składu go nie widać.`) : top.k === 'trace' ? (any ? 'Tak podaje producent.' : `Baza zaznacza możliwe ślady: ${low(top.t)}.`) : top.k === 'unk' ? (top.al ? (st === 'foreign' ? `Skład nie jest po polsku. Nie znaleźliśmy w nim ${g}, ale nie mamy pewności. Sprawdź polską etykietę.` : st === 'cut' ? `Skład w bazie jest urwany. Poszukaj na opakowaniu: ${g}.` : `Poszukaj na opakowaniu: ${g}.`) : top.watch ? 'Baza nie podaje tej wartości.' : 'Sprawdź to na opakowaniu.') : top.k === 'ask' ? `W składzie nie ma ${g}. Decyduje etykieta.` : top.cell && top.value ? { warn: 'To dużo: ', mid: 'Średnio: ', yes: 'To mało: ' }[top.k] + `${top.value} w ${per}.` : top.k === 'yes' ? 'Nie ma tu nic, co przeszkadza.' : '');
    const nm = p.nutriments || {}, f = v => v == null ? 'brak' : String(Math.round(v * 10) / 10).replace('.', ',') + ' g', trs = uniq((p.traces || []).map(x => low(ALLERGENS[x] || String(x).replace(/^[a-z]{2}:/, '').replace(/-/g, ' '))));
    const wp = top.k === 'warn' || top.k === 'mid' || top.k === 'yes', cell = (k, v, on) => `<div${on ? ` class="on-${top.k}"` : ''}><span>${k}</span><b>${esc(v)}</b></div>`;
    const facts = p.kind === 'cosmetic' ? '' : top.cell && wp ? cell('Cukier', f(nm.sugars), top.cell === 'sugars') + cell('Tł. nasyc.', f(nm.sat), top.cell === 'sat') + cell('Sól', f(nm.salt), top.cell === 'salt')
      : cell('Skład', cur.local || p.localIngr ? 'Twój' : has ? ({ pl: 'w bazie', cut: 'urwany', foreign: 'nie po polsku' }[ingredientsState(p.ingredients)]) : 'brak', false) + cell('Ślady', p.trSeen === 'none' ? 'nie ma' : trs.length ? trs.slice(0, 2).join(', ') : tr ? 'podane' : 'nie wiemy', top.k === 'trace') + (p.modAt && !cur.local ? cell('Wpis z', new Date(p.modAt).toLocaleDateString('pl-PL', { month: '2-digit', year: 'numeric' })) : '');
    put('w|' + p.code + sel.id, `<div class="n-top">${rbtn('back', 'Wróć do odpowiedzi', BACK)}<div><h1>Dlaczego?</h1><p>${esc([N.nm(p.name) || 'Produkt', p.quantity].filter(Boolean).join(', '))}</p></div></div>
      <div class="nt nt-${sel.k}${ok(sel)}${sel.name.length > 9 ? ' long' : ''} nt-head" data-who="${esc(sel.id)}"><span class="nt-t"><b>${esc(sel.name)}</b><span>${esc(sel.k === 'ask' && solo ? 'nie widać ' + g : sel.why)}${!solo && ['no', 'trace'].includes(sel.k) ? (rs[0].own ? '' : ', alergia') : ''}</span>${plusLine((cur.nPpl.find(x => solo || x.id === sel.id) || {}).plus)}</span>${sym(sel.k)}</div>
      ${items.length > 1 ? `<div class="n-pills">${items.filter(t => t !== sel).map(t => `<button class="n-pill nt-${t.k}${ok(t)}" type="button" data-n="who" data-id="${esc(t.id)}" data-who="${esc(t.id)}" aria-label="${esc(t.name)}: ${esc(t.why)}"><b>${esc(t.name)}</b>${sym(t.k)}</button>`).join('')}</div>` : ''}
      <section class="n-card n-ing"><header><h2>Skład</h2><span>${src}</span></header><div class="n-txt">${has ? body : `<p class="n-blank">${cur.snapshot && p.ingOk ? 'Skład pokażemy po połączeniu z internetem' : 'Nie mamy składu'}</p><i></i><i></i><i></i>`}${note ? `<p class="n-strong">${esc(note)}</p>` : ''}</div>
      ${facts ? `<div class="n-facts">${facts}</div><small>${top.cell && wp ? `w ${per} produktu` : cur.local || p.localIngr ? (p.via === 'photo' ? 'Zdjęcie czytał telefon, mógł się pomylić.' : 'Skład zostaje w Twoim telefonie.') : 'Bazę tworzą ludzie, może być nieaktualna.'}</small>` : ''}</section>
      <div class="n-foot">${foot2(has ? btn('full', 'Pełny skład', true) : btn('back', 'Wróć', true))}</div>`);
  }

  /* Pełny skład i wartości. */
  function full(cur) {
    const p = cur.prod, nm = p.nutriments || {}, an = cur.an, per = p.drink ? '100 ml' : '100 g', f = v => String(Math.round(v * 100) / 100).replace('.', ',');
    const [main, tr] = sides(p), ppl = cur.nPpl, noS = !!A.profile.noScores, alien = ingredientsState(p.ingredients) === 'foreign';
    const rows = cut(main).filter(t => !isSep(t) && t.trim()).map(t => {
      const m = ppl.flatMap(x => x.rs.filter(r => ['no', 'soft', 'warn'].includes(r.k) && r.words && (hit(t, r.words) || (alien && hitF(t, r.words)))).map(r => ({ k: r.k, t: (cur.nSolo ? '' : x.name + ': ') + (r.k === 'no' ? 'alergia' : r.k === 'soft' ? 'nie je' : r.g ? 'dużo ' + r.g : 'uwaga') }))).sort((a, b) => RANK[a.k] - RANK[b.k])[0];
      return `<li${m ? ` class="m-${m.k}"` : ''}><b>${esc(t.trim())}</b>${m ? `<span>${esc(m.t)}</span>` : ''}</li>`;
    }).join('');
    const nr = (l, v, u, key) => { if (v == null) return ''; const lv = key && !noS && !(key === 'saturated-fat' && goodFat(p)) ? nutrientLevel(key, v, p.drink) : null; return `<tr><th scope="row">${l}</th><td>${f(v)} ${u}</td><td>${lv ? { low: 'mało', mid: 'średnio', high: 'dużo' }[lv] : ''}</td></tr>`; };
    const nut = nr('Energia', nm.kcal, 'kcal') + nr('Tłuszcz', nm.fat, 'g', 'fat') + nr('w tym nasycony', nm.sat, 'g', 'saturated-fat') + nr('Węglowodany', nm.carbs, 'g') + nr('w tym cukier', nm.sugars, 'g', 'sugars') + nr('Błonnik', nm.fiber, 'g') + nr('Białko', nm.proteins, 'g') + nr('Sól', nm.salt, 'g', 'salt');
    const adds = ((p.kind === 'cosmetic' ? an.flags : an.additives) || []).map(a => `<details><summary><b>${esc([a.code, a.name].filter(Boolean).join(' '))}</b><span>${esc(a.level == null ? 'bez opisu' : low(LEVELS[a.level].label))}</span></summary><p>${esc(a.note || '')}</p></details>`).join('');
    const off = `${p.source === 'obf' ? OBF : OFF}/product/${encodeURIComponent(p.code)}`;
    put('f|' + p.code, `<div class="n-top">${rbtn('back', 'Wróć', BACK)}<div><h1>Pełny skład</h1><p>${esc([N.nm(p.name) || 'Produkt', p.quantity].filter(Boolean).join(', '))}</p></div></div>
      <section class="n-card"><h2>Składniki, od największej ilości</h2>${rows ? `<ul class="n-rows">${rows}</ul>` : '<p>Nie mamy składu tego produktu.</p>'}${tr ? `<p class="n-strong">${esc(tr.trim())}</p>` : ''}</section>
      ${scoreCard(cur)}${nut ? `<section class="n-card"><h2>W ${per}</h2><table>${nut}</table></section>` : ''}
      ${adds ? `<section class="n-card"><h2>${p.kind === 'cosmetic' ? 'Składniki z uwagami' : 'Dodatki'}</h2>${adds}</section>` : ''}
      <p class="n-note">${cur.local ? 'Skład wpisany przez Ciebie, zapisany tylko w tym telefonie.' : `Dane: <a href="${off}" target="_blank" rel="noopener">${p.source === 'obf' ? 'Open Beauty Facts' : 'Open Food Facts'}</a> (licencja ODbL). Baza może być niepełna. Przy alergii zawsze sprawdź etykietę.`}</p>
      <div class="n-foot">${foot2(cur.local ? btn('back', 'Wróć', true) : '<button class="n-btn sec" type="button" data-act="report">Zgłoś błąd</button>')}</div>`);
  }

  /* „Sprawdzam etykietę”. */
  function label(cur) {
    const ppl = cur.nPpl.filter(x => x.asks.length), words = uniq(ppl.flatMap(x => x.asks.flatMap(r => r.list || [])));
    const by = new Map(); ppl.forEach(x => x.asks.forEach(r => { const g = by.get(r.t) || by.set(r.t, { l: r.list || [], w: [] }).get(r.t); g.w.push(x.name); })); const long = by.size > 2;
    const who = long ? '' : ppl.map(x => `${cur.nSolo ? 'Szukaj' : x.name + ': szukaj'} ${askNames(uniq(x.asks.map(r => r.gen)))}.`).join(' ');
    const rows = () => [...by].map(([t, g]) => `<li><b>${esc(t)}</b><span>${esc(g.l.filter(w => low(w) !== low(t)).join(', '))}</span>${cur.nSolo || by.size < 2 ? '' : `<small>${esc(g.w.length === ppl.length && ppl.length > 1 ? 'wszyscy' : g.w.join(', '))}</small>`}</li>`).join('');
    put('l|' + cur.prod.code, `<div class="n-bar">${rbtn('back', 'Wróć', BACK)}${pic(cur.prod, 'sm')}</div><h1 class="n-big">Czy na opakowaniu jest któreś z tych słów?</h1><p class="n-lead">${esc(who)} Sprawdź też zdanie „może zawierać”.</p>
      ${long ? `<ul class="n-card n-wrows">${rows()}</ul>` : `<ul class="n-card n-words">${words.map(w => `<li>${esc(w)}</li>`).join('')}</ul>`}<div class="n-foot">${btn('label-ok', 'Nie ma żadnego, biorę')}${btn('label-bad', 'Jest, zostawiam', true)}</div>`);
  }

  /* „Więcej”: wszystko, co było na dawnym ekranie produktu. */
  function more(cur) {
    const p = cur.prod, food = p.kind === 'food', on = A.isFav && A.isFav(p.code), row = (attr, t, s) => `<button type="button" ${attr}><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span>${ic(GO)}</button>`;
    put('m|' + p.code, `<div class="n-top">${rbtn('back', 'Wróć', BACK)}<div><h1>Więcej</h1><p>${esc(N.nm(p.name) || 'Produkt')}</p></div></div><div class="n-menu">
      ${row('data-n="full"', 'Pełny skład i wartości')}
      ${Shelf.hasCode(A.shelves, p.code) ? '' : row('data-n="add"', 'Dopisz do listy', 'kupisz później')}
      ${food ? row(`data-n="fav" aria-pressed="${!!on}"`, on ? 'Usuń ze stałych' : A.family.length ? 'Kupujemy to stale' : 'Kupuję to stale', on ? '' : 'poznamy po nazwie i damy znać o zmianie') : ''}
      ${row('data-n="type"', 'Wpisz skład z opakowania', 'zostaje w Twoim telefonie')}
      ${cur.local || p.localIngr ? row('data-act="local-clear"', 'Usuń mój skład', 'wrócą dane z bazy') : ''}
      ${row('data-act="share"', 'Udostępnij')}${row('data-act="report"', 'Zgłoś błąd')}
      ${food ? row('data-n="cmp"', 'Porównaj z innym') : ''}${food && N.lacks(p, cur.snapshot) ? row('data-n="fill"', 'Uzupełnij dane w bazie', 'dla innych, jeśli chcesz') : ''}
</div>`);
  }

  /* Nie znamy produktu / brak połączenia. */
  /* ---------- Uzupełnianie bazy ----------
     Te same formularze i ten sam zapis co w starym wyglądzie, tylko same, bez reszty dawnego ekranu. */
  const formTop = (h, s) => `<div class="n-top">${rbtn('back', 'Wróć', BACK)}<div><h1>${h}</h1>${s ? `<p>${esc(s)}</p>` : ''}</div></div>`;
  const formEl = html => { const el = A.$('scr-product'); el.innerHTML = `<div class="n n-form" data-v="form">${html}</div>`; typo(el); last = ''; document.body.classList.add('n-full'); document.body.classList.remove('n-tabs'); paintBar(); window.scrollTo({ top: 0 }); return el.firstChild; };
  function fillForm(cur) {
    const p = cur.prod, m = A.missingParts(p, cur.snapshot), full = m.ingr || m.nut || m.name;
    formEl(`${formTop('Uzupełnij dane', p.name || 'Produkt bez nazwy')}<div id="completeBox">${full ? '' : `<div class="panel stack" id="frontBox"><b>Zdjęcie przodu</b><p>Pomaga rozpoznać produkt na liście i w wyszukiwarce. Trafi do Open Food Facts dla wszystkich.</p><span class="btn btn-gold filebtn" id="frontBtn">Zrób zdjęcie opakowania<input type="file" accept="image/*" capture="environment" data-front-photo="${esc(p.code)}" aria-label="Zdjęcie przodu opakowania"></span><p class="msg" id="frontMsg" role="status"></p></div>`}</div>`);
    if (full) A.startComplete();
  }
  function addForm(cur) {
    A.redrawMissing(cur); const f = A.$('addForm'), c = A.$('fixCodeForm'); if (!f) return;
    const box = formEl(formTop('Dodaj do bazy', 'dla innych, trzy zdjęcia wystarczą')); if (c) box.append(c); box.append(f);
  }
  N.missing = cur => {
    const code = cur.prod.code, err = A.ERR_TEXT[cur.reason], names = A.activeRows().map(r => r.id === 'me' ? 'Ciebie' : A.nameGen(r.name) || r.name);
    if (cur.nForm && document.querySelector('#scr-product .n-form')) return true;
    if (err) {
      put('e|' + code + cur.reason, `<div class="n-top">${rbtn('leave', 'Wróć', BACK)}<div><p>kod ${esc(code)}</p></div></div><h1 class="n-big">${esc(err[0])}</h1><p class="n-lead">${esc(err[1])}</p><div class="n-foot"><button class="n-btn" type="button" data-act="retry" data-code="${esc(code)}">Spróbuj ponownie</button>${foot2(btn('type', 'Wpisz skład', true))}</div>`);
      return true;
    }
    put('x|' + code, `<div class="n-top">${rbtn('leave', 'Wróć', BACK)}<div><p>kod ${esc(code)}</p></div></div><h1 class="n-big">Nie znamy tego produktu</h1>
      ${validBarcode(code) ? '' : '<p class="n-lead">Cyfry kodu się nie zgadzają, pewnie jedna jest błędna. Zeskanuj jeszcze raz.</p>'}
      <div class="nt nt-ghost"><span class="nt-t"><b>Skład jest na opakowaniu</b><span>Pokaż go nam, a odpowiemy dla ${esc(and(names))}. Zdjęcie zostaje w telefonie.</span></span>${sym('unk')}</div>
      <div class="n-menu"><button type="button" data-n="old"><span><b>Dodaj go do bazy</b><small>dla innych, tylko jeśli chcesz</small></span>${ic(GO)}</button></div>
      <div class="n-foot">${fileBtn('Zrób zdjęcie składu')}${foot2(btn('type', 'Wpisz skład', true))}</div>`);
    return true;
  };

  /* ---------- Skład ze zdjęcia i wpisany ręcznie ---------- */
  let form = null; // { code, text, tr: '', al: [], photo, unsure: [], name, kind, msg }
  const trOf = t => /mo[zż]e zawiera[cć]/i.test(t) ? 'yes' : '';
  const TR_ALLERGENS = ['nuts', 'peanuts', 'milk', 'gluten', 'soy', 'sesame', 'eggs', 'fish', 'celery', 'mustard', 'sulphites', 'lupin', 'crustaceans', 'molluscs'];
  function typing(cur) {
    if (!form || form.code !== cur.prod.code) form = { code: cur.prod.code, text: cur.prod.ingredients || '', tr: trOf(cur.prod.ingredients || ''), al: [], name: cur.prod.name || '', kind: cur.prod.kind || 'food', unsure: [] };
    const f = form, inText = trOf(f.text) === 'yes', chip = (n, v, t, on) => `<button class="n-chip" type="button" data-n="${n}" data-id="${v}" aria-pressed="${on}">${t}</button>`, food = f.kind === 'food';
    put('t|' + f.code, `<div class="n-top">${rbtn('back', 'Wróć', BACK)}<div><h1>${f.photo ? 'Czy tak jest na etykiecie?' : 'Wpisz skład'}</h1><p>zostaje w telefonie</p></div></div>
      ${f.photo ? `<img class="n-shot" src="${f.photo}" alt="Twoje zdjęcie składu">` : ''}
      ${f.unsure.length ? `<p class="n-unsure"><b>Telefon nie jest pewny tych słów:</b> ${f.unsure.map(w => `<mark>${esc(w)}</mark>`).join(' ')} Porównaj je z opakowaniem.</p>` : ''}
      <label class="n-lab" for="nText">${f.photo ? 'Odczytany skład, możesz poprawić' : 'Skład z opakowania, po przecinku'}</label><textarea class="n-field" id="nText" rows="6" maxlength="5000" placeholder="np. mąka pszenna, cukier, olej rzepakowy">${esc(f.text)}</textarea>
      ${cur.prod.name ? '' : `<label class="n-lab" for="nName">Nazwa, jeśli chcesz</label><input class="n-field" id="nName" maxlength="80" autocomplete="off" value="${esc(f.name)}">`}
      <div class="n-chips" role="group" aria-label="Rodzaj produktu">${chip('kind', 'food', 'Jedzenie', food)}${chip('kind', 'cosmetic', 'Kosmetyk', !food)}</div>
      ${food ? `<div id="nTr">${inText ? '' : `<p class="n-lab">Czy jest napis „może zawierać”?</p><div class="n-chips">${chip('tr', 'yes', 'Jest', f.tr === 'yes')}${chip('tr', 'none', 'Nie ma', f.tr === 'none')}${chip('tr', 'unk', 'Nie widzę', f.tr === 'unk')}</div>
      ${f.tr === 'yes' ? `<p class="n-lab">Co może zawierać?</p><div class="n-chips">${TR_ALLERGENS.map(k => { const o = PROFILE_OPTIONS.allergens.find(x => x.key === k); return chip('tr-al', k, o.label, f.al.includes(k)); }).join('')}</div>` : f.tr === 'unk' ? '<p>Wtedy o śladach powiemy „nie wiemy”.</p>' : ''}`}</div>` : ''}
      <p class="n-msg" id="nMsg" role="alert">${esc(f.msg || '')}</p>
      <div class="n-foot">${btn('type-ok', f.photo ? 'Zgadza się' : 'Pokaż odpowiedź')}${f.photo ? fileBtn('Zrób jeszcze raz', true) : ''}</div>`);
  }
  const grab = () => { if (!form) return; const t = A.$('nText'), n = A.$('nName'); if (t) form.text = t.value; if (n) form.name = n.value; };
  const say = t => { form.msg = t; const m = A.$('nMsg'); if (m) m.textContent = t; };
  function typeOk() {
    grab(); const f = form; let text = f.text.replace(/\s+/g, ' ').trim();
    if (text.length < 4) { say('Wpisz skład z opakowania, przynajmniej kilka składników.'); A.$('nText').focus(); return; }
    let seen = '';
    if (f.kind === 'food' && !trOf(text)) {
      if (!f.tr) { say('Zaznacz, czy na opakowaniu jest napis „może zawierać”.'); const b = document.querySelector('[data-n=tr]'); if (b) b.focus(); return; }
      if (f.tr === 'yes') { if (!f.al.length) { say('Zaznacz, co produkt może zawierać.'); return; } text = text.replace(/[.,;\s]+$/, '') + '. Może zawierać: ' + f.al.map(k => low(PROFILE_OPTIONS.allergens.find(x => x.key === k).label)).join(', ') + '.'; }
      seen = f.tr;
    }
    const via = f.photo ? 'photo' : 'typed'; if (f.photo) URL.revokeObjectURL(f.photo);
    form = null; A.track('n-sklad-' + via);
    history.back();
    A.saveLocalIng({ code: f.code, kind: f.kind, text, name: f.name.trim().slice(0, 80), via, trSeen: seen });
  }
  async function readPhoto(file) {
    const cur = A.currentProduct(); if (!cur || !cur.prod) return;
    const url = URL.createObjectURL(file), code = cur.prod.code, here = () => A.currentProduct() === cur && cur.nv === 'r';
    if (form && form.photo) URL.revokeObjectURL(form.photo);
    form = { code, text: '', tr: '', al: [], name: cur.prod.name || '', kind: cur.prod.kind || 'food', unsure: [], photo: url };
    open('r', url, cur.nv === 't' || cur.nv === 'r');
    const bar = v => { const b = A.$('nBar'); if (b) b.style.width = v + '%'; };
    try {
      await A.loadScript([TESSERACT_URL]);
      const img = await A.downscale(file, 2000);
      const w = await Tesseract.createWorker(form.kind === 'cosmetic' ? 'eng' : 'pol', 1, { logger: m => { if (m.status === 'recognizing text') bar(Math.round(15 + m.progress * 85)); } });
      const { data } = await w.recognize(img); await w.terminate();
      let s = String(data.text || '').replace(/\r/g, '').replace(/-\n/g, '').replace(/\n+/g, ' ').replace(/\s{2,}/g, ' ').trim();
      const i = fold(s).search(/sklad|ingredients|ingredienti|zutaten/); if (i > 0) s = s.slice(i);
      if (!here()) return;
      s = s.replace(/^(sk[łl]ad(niki)?|ingredients)\s*[:.]?\s*/i, '');
      // Zdjęcie nieczytelne: mało liter albo niska pewność odczytu. Nie zgadujemy, prosimy o nowe.
      if (s.replace(/[^A-Za-zÀ-ž]/g, '').length < 12 || (data.confidence != null && data.confidence < 45)) { cur.narg = 'bad'; draw(); return; }
      form.text = s; form.tr = trOf(s);
      form.unsure = uniq((data.words || []).filter(x => x && x.confidence < 70 && /[A-Za-zÀ-ž]{3}/.test(x.text)).map(x => x.text.replace(/[.,;:()]+$/, ''))).filter(x => s.includes(x)).slice(0, 8);
      open('t', null, true);
    } catch (e) { if (here()) { cur.narg = 'fail'; draw(); } }
  }
  function reading(cur) {
    const st = cur.narg === 'bad' || cur.narg === 'fail' ? cur.narg : '';
    put('r|' + st, `${rbtn('back', 'Wróć', BACK, 'on-navy')}<div class="n-frame">${form && form.photo ? `<img src="${form.photo}" alt="Twoje zdjęcie składu">` : ''}${st ? '' : '<i class="n-scanline"></i>'}</div>
      <div class="n-sheet"><h1>${st === 'bad' ? 'Nie da się przeczytać' : st ? 'Odczyt nie zadziałał' : 'Czytam skład…'}</h1><p role="status">${st === 'bad' ? 'Za ciemno albo telefon drgnął. Włącz światło i oprzyj opakowanie.' : st ? 'Do pierwszego odczytu potrzebny jest internet. Możesz też wpisać skład ręcznie.' : 'Telefon robi to sam. Zdjęcie nigdzie nie jest wysyłane. Pierwszy raz trwa dłużej.'}</p>
      ${st ? `<div class="n-foot">${fileBtn('Jeszcze raz')}${btn('type', 'Wpisz skład ręcznie', true)}</div>` : '<div class="n-prog" role="progressbar" aria-label="Czytanie składu"><i id="nBar"></i></div>'}</div>`, { navy: true });
  }

  /* ---------- Przechodzenie między ekranami odpowiedzi (działa też przycisk „Wstecz” telefonu) ---------- */
  function draw() {
    const cur = A.currentProduct(); if (!cur || !cur.prod || A.current.screen !== 'product') return;
    const v = cur.nv || 'a';
    if (v === 't') return typing(cur);
    if (v === 'r') return reading(cur);
    if (cur.missing) return N.missing(cur);
    if (!cur.nPpl || v === 'a') answer(cur);
    ({ w: why, f: full, l: label, m: more, z: alts }[v] || (() => { }))(cur);
  }
  function open(v, arg, replace) {
    const cur = A.currentProduct(); if (!cur) return;
    cur.nv = v; cur.narg = arg; dir = replace ? '' : 'fwd';
    history[replace ? 'replaceState' : 'pushState']({ nv: v, narg: arg, c: cur.prod.code }, '', location.href);
    draw();
  }
  window.addEventListener('popstate', e => {
    const cur = A.currentProduct(), m = location.hash.match(/^#\/?p\/?(\d{6,14})$/);
    if (!cur || !cur.prod || !m || m[1] !== cur.prod.code) return;
    const s = e.state && e.state.c === cur.prod.code ? e.state : {};
    grab(); cur.nv = s.nv === 'r' ? 'a' : s.nv || 'a'; cur.narg = s.narg;
    dir = N.jump ? '' : 'back'; N.jump = false; if (cur.nForm) { cur.nForm = false; last = ''; }
    if (A.current.screen === 'product') draw();
  });

  /* Wywołania z ui-product.js. Zwracają true, gdy ekran narysował nowy wygląd. */
  N.product = cur => {
    if (A.fillAuto && A.fillAuto === cur.prod.code) { A.fillAuto = null; if (N.lacks(cur.prod, cur.snapshot)) cur.nForm = true; else if (A.fillFrom) A.fillDone(cur.prod.code, []); }
    if (cur.nForm) { if (!document.querySelector('#scr-product .n-form')) fillForm(cur); return true; } // otwarty formularz nie znika przy odświeżeniu danych w tle
    if (A.cmpAfterScan && A.cmpAfterScan(cur.prod)) return true;
    const s = N.swap && N.swap.to === cur.prod.code ? N.swap : null; cur.swapFrom = s ? { name: s.name, code: s.from } : null;
    if (cur.nBuzz === undefined) cur.nBuzz = !!(N.scanned && N.scanned.code === cur.prod.code && Date.now() - N.scanned.at < 20000);
    if (cur.nBuzz) N.scanned = null;
    cur.nPpl = null; draw(); return true;
  };
  /* Kierunek przejścia między ekranami: wracamy na poprzedni adres = „wstecz”, inaczej „dalej”. */
  const trail = [location.hash]; let way = 'fwd';
  /* „Wróć” na podstronach: do poprzedniego ekranu, a po wejściu z linku – poziom wyżej. */
  N.up = to => { if (trail.length > 1) history.back(); else { history.replaceState(null, '', to || '#/polki'); trail[0] = location.hash; way = 'back'; A.render(); } };
  /* Początek od nowa: bez powrotu do ekranu powitalnego. */
  N.reset = h => { history.replaceState(null, '', h); trail.length = 0; trail.push(location.hash); way = 'fwd'; A.render(); };
  // Komunikat z poprzedniego ekranu nie zostaje na następnym (chyba że właśnie się pojawił).
  let toastAt = 0; const toast0 = A.toast; A.toast = (...a) => { toastAt = Date.now(); return toast0(...a); };
  window.addEventListener('hashchange', () => { if (Date.now() - toastAt > 900) A.$('toast').hidden = true; });
  window.addEventListener('hashchange', () => { const h = location.hash; if (trail.length > 1 && trail[trail.length - 2] === h) { trail.pop(); way = 'back'; } else { trail.push(h); way = 'fwd'; } });
  N.TABS = { shelves: 'shelves', home: 'shelves', search: 'search', cats: 'search', list: 'search', compare: 'search', history: 'history', fill: 'history', discoveries: 'history', album: 'history', albumPage: 'history', progress: 'history', family: 'family', profile: 'family' };
  const ROOT = ['shelves', 'search', 'history', 'family'];
  const shown = () => document.querySelector('.screen.on .n');
  const oldRender = A.render;
  A.render = () => {
    const n0 = still() ? null : shown(), r = n0 && n0.getBoundingClientRect(), s0 = A.current.screen, v0 = n0 && n0.dataset.v, copy = n0 && r.width ? n0.cloneNode(true) : null, y0 = scrollY;
    if (sheetOpen()) shutSheet();
    oldRender();
    const n1 = shown(), s1 = A.current.screen;
    document.body.classList.toggle('n-full', !!n1); document.body.classList.toggle('n-old', !n1);
    if (s1 === 'product' && n1) document.body.classList.remove('n-tabs');
    if (!n1) { last = ''; document.body.classList.toggle('n-tabs', s1 !== 'start' && s1 !== 'product'); }
    if (s1 !== 'product') last = '';
    paintBar(); N.paintNav();
    if (!copy || !n1 || (s0 === s1 && s1 === 'product') || n1.dataset.v === v0 || (s0 === s1 && run && performance.now() - run.t0 < 150)) return; // zakładki mają własny ruch
    const kind = ROOT.includes(s0) && ROOT.includes(s1) && s0 !== s1 ? 'tab' : way, x = kind === 'tab' ? 0 : kind === 'back' ? -30 : 30;
    copy.querySelectorAll('[id],[data-n],[data-x],[name]').forEach(e => { ['id', 'data-n', 'data-x', 'name'].forEach(k => e.removeAttribute(k)); }); const f = copy.querySelector('.n-foot'); if (f) f.style.visibility = 'hidden';
    copy.classList.remove('in', 'sub', 'sel'); copy.style.cssText = `position:absolute;left:${r.left}px;top:${-y0 + (r.top + y0)}px;width:${r.width}px;margin:0`;
    const w = document.createElement('div'); w.append(copy); ghosts.forEach(g => g.remove()); ghosts = [];
    ghost(w, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-x}px)` }], 100, FADE);
    if (n1.classList.contains('n-navy')) return;
    [...n1.children].forEach(c => { if (c.classList.contains('n-foot')) return; c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: FADE }); if (x) c.animate([{ transform: `translateX(${x}px)` }, { transform: 'none' }], { duration: 350, easing: EASE }); else c.animate([{ transform: 'scale(.97)' }, { transform: 'none' }], { duration: 240, easing: EASE }); });
  };

  /* ---------- Dolne menu: cztery miejsca i „Skanuj” zawsze w prawym dolnym rogu ---------- */
  const NAVI = [['shelves', '#/polki', 'Zakupy', 'M10 6h10M10 12h10M10 18h10M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2'], ['search', '#/szukaj', 'Szukaj', 'M11 5a6 6 0 1 0 0 12a6 6 0 1 0 0-12zM20 20l-4.600-4.600'], ['history', '#/historia', 'Nasze', 'M12 20s-7-4.400-7-10a4 4 0 0 1 7-2.600A4 4 0 0 1 19 10c0 5.600-7 10-7 10z'], ['family', '#/rodzina', 'Rodzina', 'M9 11a3.500 3.500 0 1 0 0-7a3.500 3.500 0 0 0 0 7zM2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2.200.800 3.500 2.600 3.500 5.500']];
  const nav = document.createElement('nav'); nav.id = 'nNav'; nav.className = 'n-nav'; nav.setAttribute('aria-label', 'Główne menu');
  nav.innerHTML = `<div class="n-dock"><i class="n-ind" aria-hidden="true"></i>${NAVI.map(([k, h, t, d]) => `<a href="${h}" data-tab="${k}">${ic(d)}<span>${t}</span></a>`).join('')}</div><button class="n-menubtn n-btn sec" type="button" data-n="menu">Menu</button><button class="n-btn n-scan" type="button" data-n="scan"><svg aria-hidden="true"><use href="#i-scan"/></svg>Skanuj</button>`;
  document.body.append(nav);
  N.paintNav = () => {
    const on = N.TABS[A.current.screen] || '', ind = nav.querySelector('.n-ind'); let i = -1;
    [...nav.querySelectorAll('a')].forEach((a, k) => { const is = a.dataset.tab === on; if (is) { i = k; a.setAttribute('aria-current', 'page'); } else a.removeAttribute('aria-current'); });
    const own = nav.querySelector('[data-tab=history] span'), t = A.family && A.family.length ? 'Nasze' : 'Moje'; if (own.textContent !== t) own.textContent = t; // jedna osoba: „Moje”
    ind.style.opacity = i < 0 ? 0 : 1; if (i >= 0) ind.style.transform = `translateX(${i * 100}%)`;
  };
  // Klawiatura na ekranie: menu nie zasłania wyników.
  const typing1 = e => e && e.matches && e.matches('input:not([type=checkbox]):not([type=file]):not([type=radio]),textarea');
  document.addEventListener('focusin', e => document.body.classList.toggle('n-kb', typing1(e.target) && matchMedia('(pointer: coarse)').matches));
  document.addEventListener('focusout', () => setTimeout(() => { if (!typing1(document.activeElement)) document.body.classList.remove('n-kb'); }, 80));

  /* ---------- Panel z dołu ----------
     Natywne <dialog>: fokus zostaje w środku, Escape zamyka. „Wstecz” telefonu zamyka panel, a nie ekran. */
  const dlg = document.createElement('dialog'); dlg.id = 'nSheet'; dlg.className = 'n-dlg'; document.body.append(dlg);
  let onShut = null, inHist = false, afterShut = null;
  const sheetOpen = () => dlg.open;
  N.sheetOpen = sheetOpen;
  N.sheet = (html, o = {}) => {
    const first = !dlg.open, act = document.activeElement, keep = !first && dlg.contains(act) ? { id: act.id, n: act.dataset.x, d: act.dataset.id } : null;
    const old = !first && !still() && dlg.querySelector('.n'), tabs = old && old.querySelector(SEG) ? tabsBefore(old) : null, togs = old ? togsBefore(old) : null;
    dlg.innerHTML = `<div class="n n-in">${html}</div>`; typo(dlg); if (tabs) tabsAfter(tabs, dlg.querySelector('.n'), true); if (togs) togsAfter(togs, dlg.querySelector('.n')); dlg.setAttribute('aria-label', o.label || ''); if (o.onShut !== undefined || first) onShut = o.onShut || null;
    if (first) {
      dlg.showModal(); document.body.classList.add('sheet-lock'); history.pushState(Object.assign({}, history.state, { sheet: 1 }), '', location.href); inHist = true;
      if (!still()) dlg.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 380, easing: EASE });
      const f = o.focus && dlg.querySelector(o.focus); if (f) f.focus(); else { const h = dlg.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
    } else if (keep) { const b = keep.id ? A.$(keep.id) : [...dlg.querySelectorAll('[data-x]')].find(x => x.dataset.x === keep.n && x.dataset.id === keep.d); if (b) b.focus({ preventScroll: true }); }
    else if (o.focus) { const f = dlg.querySelector(o.focus); if (f) f.focus(); }
  };
  function shutSheet() {
    if (!dlg.open) return; const cb = onShut, next = afterShut; onShut = afterShut = null; inHist = false; document.body.classList.remove('sheet-lock');
    const end = () => { if (dlg.open) dlg.close(); if (!dlg.open) dlg.innerHTML = ''; };
    end(); if (cb) cb(); if (next) next();
  }
  /* Zamyka panel (z cofnięciem wpisu w historii), potem robi resztę. */
  N.sheetEnd = then => { if (!dlg.open) { if (then) then(); return; } afterShut = then || null; if (inHist) history.back(); else shutSheet(); };
  window.addEventListener('popstate', e => { if (dlg.open) { e.stopImmediatePropagation(); shutSheet(); } }, true);
  dlg.addEventListener('cancel', e => { e.preventDefault(); N.sheetEnd(); });
  dlg.addEventListener('click', e => { if (e.target === dlg) N.sheetEnd(); });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-n=menu]'); if (!b) return; N.sheet(`<h2>Menu</h2><div class="n-menu">${NAVI.map(([, h, t, d]) => `<button type="button" data-x="goto" data-id="${h}">${t}${ic(d)}</button>`).join('')}</div>`, { label: 'Menu' }); });

  const oldMark = A.markCameraScan;
  A.markCameraScan = code => { N.scanned = { code: String(code).replace(/\D/g, ''), at: Date.now() }; if (oldMark) oldMark(code); };
  const oldOpen = A.openCode;
  A.openCode = (raw, el) => {
    const cur = A.currentProduct(), c = String(raw == null ? '' : raw).replace(/\D/g, ''), same = cur && cur.prod && cur.prod.code === c && A.current.screen === 'product';
    if (same) { cur.nv = 'a'; cur.nForm = false; cur.taken = false; cur.nBuzz = true; last = ''; if (el) el.textContent = ''; if (cur.missing) A.retryProduct(c); else draw(); return true; }
    return oldOpen(raw, el);
  };

  /* ---------- Koszyk ---------- */
  const snap = () => ({ sh: JSON.stringify(A.shelves), b: JSON.stringify(A.store.get('d-bought', {})) });
  const back = s => { A.shelves = Shelf.load(JSON.parse(s.sh)); A.saveShelves(); A.store.set('d-bought', JSON.parse(s.b)); };
  let undo = null, undoAdd = null;
  function take(msg) {
    const cur = A.currentProduct(), p = cur.prod, before = snap(), act = () => A.shelves.shelves.find(s => s.id === A.shelves.active) || A.shelves.shelves[0];
    let it = act().items.find(i => i.code === p.code);
    if (!it) { if (!A.addToShelf(p, cur.pm, true)) return; it = act().items.find(i => i.code === p.code); }
    if (it && !it.checked) { const r = Shelf.toggleItem(A.shelves, act().id, it.id); if (!r.error) { A.shelves = r.state; A.saveShelves(); if (A.rememberBought && r.item) A.rememberBought(r.item); } }
    undo = { s: before, code: p.code }; cur.taken = true; N.swap = null; A.track('n-koszyk');
    const bad = cur.nPpl.filter(x => x.k === 'no');
    if (cur.nv && cur.nv !== 'a') { cur.nv = 'a'; history.back(); } // wracamy na wpis odpowiedzi, żeby „Wróć” potem wyszło z produktu
    draw();
    A.toast(msg || (bad.length ? 'W koszyku, ale ' + low(A.notFor(cur.nSolo ? ['Ty'] : bad.map(x => x.me ? 'Ty' : x.name)).slice(0, 1)) + A.notFor(cur.nSolo ? ['Ty'] : bad.map(x => x.me ? 'Ty' : x.name)).slice(1) : `W koszyku: ${p.name || 'produkt'}`), '<button class="toast-btn" type="button" data-n="undo">Cofnij</button>', 7000);
  }

  /* ---------- Kliknięcia ---------- */
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-n]'); if (!el || el.disabled) return;
    const n = el.dataset.n, id = el.dataset.id, cur = A.currentProduct();
    if (n === 'digits') { A.$('scanner').classList.add('dig'); A.$('scanCode').focus(); return; }
    if (n === 'scan') { if (A.current.screen === 'compare' && A.cmp.length < 3) A.cmpWaiting = Date.now(); A.openScanner(); return; }
    if (n === 'leave') { N.leave(); return; }
    if (n === 'look-old') { N.set(false); return; }
    if (n === 'look-ok') { A.store.set('d-look-told', true); N.sheetEnd(); return; }
    if (n === 'undo') { if (undo) { back(undo.s); const c = undo.code; undo = null; A.$('toast').hidden = true; if (cur && cur.prod && cur.prod.code === c) { cur.taken = false; draw(); } else A.render(); } return; }
    if (!cur || !cur.prod) return;
    if (n === 'back') { history.back(); return; }
    if (n === 'why') open('w', id);
    else if (n === 'who') swapWho(() => open('w', id, true));
    else if (n === 'full') open('f');
    else if (n === 'score') { open('f'); const c = document.querySelector('.n-scorecard'); if (c) c.scrollIntoView({ block: 'start' }); }
    else if (n === 'more') open('m');
    else if (n === 'label') open('l');
    else if (n === 'type') { if (form && form.photo) form = null; open('t', null, cur.nv === 'r'); }
    else if (n === 'take') take();
    else if (n === 'take-home') take('W koszyku, etykieta do sprawdzenia.');
    else if (n === 'label-ok') { markSeen(cur, cur.nPpl); A.track('n-etykieta'); take('W koszyku, etykieta sprawdzona.'); }
    else if (n === 'label-bad') { A.toast('Dobrze, że to sprawdzasz. Baza tego nie wie.', '<button class="toast-btn" type="button" data-act="report">Zgłoś</button>', 7000); history.back(); }
    else if (n === 'list') A.go('#/polki');
    else if (n === 'profile') A.go('#/profil/wykluczenia');
    else if (n === 'count') { A.setShopOn(id, true); A.rerenderProduct(); }
    else if (n === 'add') {
      const p = cur.prod, was = JSON.stringify(A.shelves), r = Shelf.addItem(A.shelves, A.shelves.active, { name: p.name || 'Produkt ' + p.code, code: p.code, categories: p.categories, qty: 1, unit: 'szt' }); if (r.error) { A.toast(r.error === 'full' ? 'Ta lista jest pełna.' : 'To już jest na liście.', '<a href="#/polki">Zobacz</a>'); return; }
      A.shelves = r.state; A.saveShelves(); A.rememberAdded(p, null); A.track('n-na-liste'); draw(); undoAdd = () => { A.shelves = Shelf.load(JSON.parse(was)); A.saveShelves(); }; A.toast('Na liście: ' + N.nm(p.name), '<button class="toast-btn" type="button" data-n="unadd">Cofnij</button>', 5000);
    }
    else if (n === 'unadd') { if (undoAdd) undoAdd(); undoAdd = null; A.$('toast').hidden = true; draw(); }
    else if (n === 'fav') { if (A.isFav(cur.prod.code)) N.act.ourdrop(cur.prod.code); else N.askOurs(cur.prod); }
    else if (n === 'cmp') N.compareWith(cur.prod);
    else if (n === 'old' || n === 'fill') { history.pushState({ nv: 'form', c: cur.prod.code }, '', location.href); cur.nForm = true; if (cur.missing) addForm(cur); else fillForm(cur); }
    else if (n === 'alts') { cur.nMore = cur.nWhy = false; cur.nOrd = null; open('z'); }
    else if (n === 'altwhy') { cur.nWhy = !cur.nWhy; draw(); }
    else if (n === 'altsel') { const o = cur.nOrd, i = o.findIndex(x => x.pr.code === id); if (i > 0) flip(() => { [o[0], o[i]] = [o[i], o[0]]; cur.nWhy = false; draw(); }, o[0].pr.code, id); }
    else if (n === 'altmore') { cur.nMore = true; draw(); }
    else if (n === 'see') A.go('#/p/' + id);
    else if (n === 'swap') {
      const a = (cur.nAlts || []).find(x => x.pr.code === id), p = cur.prod; if (!a) return;
      N.swap = { from: p.code, to: a.pr.code, name: p.name || 'poprzedni produkt', s: snap() };
      A.swapTo(p.code, { name: a.pr.name, code: a.pr.code, pct: a.min, categories: a.pr.categories }); A.$('toast').hidden = true; A.track('n-zamiana');
      const go = () => A.go('#/p/' + a.pr.code);
      if (cur.nv === 'z') { N.jump = true; window.addEventListener('popstate', go, { once: true }); history.back(); } else go(); // „Wstecz” po zamianie wraca do odpowiedzi, nie do listy zamienników
    } else if (n === 'unswap') { const s = N.swap; if (!s) return; back(s.s); N.swap = null; history.back(); }
    else if (n === 'kind') { grab(); form.kind = id; form.msg = ''; draw(); }
    else if (n === 'tr') { grab(); form.tr = id; form.msg = ''; draw(); }
    else if (n === 'tr-al') { grab(); form.al = form.al.includes(id) ? form.al.filter(x => x !== id) : form.al.concat(id); form.msg = ''; draw(); }
    else if (n === 'type-ok') typeOk();
  });
  // Wyjście z odpowiedzi: poprzedni ekran, a po wejściu prosto z linku – Start.
  N.leave = () => { if (N.depth > 0) history.back(); else A.go('#/polki'); };
  N.depth = 0; window.addEventListener('hashchange', () => { N.depth++; });
  document.addEventListener('change', e => { if (e.target.id === 'nShot') { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) readPhoto(f); } });
  // Gdy w tekście pojawi się „może zawierać”, pytanie o ślady znika (odpowiedź jest w składzie).
  document.addEventListener('input', e => { if (e.target.id === 'nText') { const was = trOf(form.text), now = trOf(e.target.value); form.text = e.target.value; if (was !== now) { const at = e.target.selectionStart; draw(); const t = A.$('nText'); if (t) { t.focus(); try { t.setSelectionRange(at, at); } catch (x) { } } } } });

  /* ---------- Skaner: obraz aparatu na całą szerokość, reszta na jasnym arkuszu ---------- */
  const sb = document.querySelector('#scanner .scan-bottom');
  if (sb) {
    const h = document.createElement('h1'); h.id = 'nScanH'; h.textContent = 'Skieruj na kod kreskowy'; sb.insertBefore(h, sb.firstChild);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'n-btn sec'; b.id = 'nDigits'; b.dataset.n = 'digits'; b.textContent = 'Wpisz cyfry'; sb.insertBefore(b, A.$('scanForm'));
    A.$('scanCode').placeholder = 'cyfry spod kresek';
  }
  new MutationObserver(() => { if (A.$('scanner').hidden) A.$('scanner').classList.remove('dig'); paintBar(); }).observe(A.$('scanner'), { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(() => A.$('scanner').classList.toggle('err', !A.$('scanErr').hidden)).observe(A.$('scanErr'), { attributes: true, attributeFilter: ['hidden'] });
  /* 4.1.0: kto używał starego wyglądu, raz dowiaduje się o zmianie i od razu może do niego wrócić. */
  if (!saved && !A.store.get('d-look-told', false) && A.store.get('onboarded', false)) addEventListener('load', () => setTimeout(() => {
    if (N.sheetOpen() || !A.$('scanner').hidden || document.querySelector('dialog[open]')) return;
    N.sheet(`${N.sheetTop('Lupka ma nowy wygląd')}<p class="n-lead">Na dole są Zakupy, Szukaj, ${A.family.length ? 'Nasze' : 'Moje'} i Rodzina, a „Skanuj” jest zawsze po prawej. Twoje osoby, listy i ustawienia zostały.</p><p class="n-note">Karty i punkty są tylko w starym wyglądzie. Zmienisz to w każdej chwili w Rodzina, Ustawienia.</p>${btn('look-ok', 'Dobrze')}${btn('look-old', 'Wolę stary wygląd', true)}`, { label: 'Lupka ma nowy wygląd', onShut: () => A.store.set('d-look-told', true) });
  }, navigator.webdriver ? 300 : 2100));
  dark();
})();
