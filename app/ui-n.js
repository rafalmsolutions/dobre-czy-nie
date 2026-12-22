/* Lupka – nowy wygląd (3.0.36, etap 3 i 4 planu z 22.12.2026): skaner i odpowiedź po skanie.
   Działa tylko tam, gdzie jest włączony (link /app/?wyglad=nowy, wyłączenie ?wyglad=stary; dla wszystkich: CONFIG.newLook).
   Bez włączenia ten plik niczego nie zmienia. Reguły (alergie, progi, dopasowanie) liczy ten sam kod co w starym wyglądzie:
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
  // Adres po włączeniu wraca do /app/, więc mówimy, że się udało i gdzie to widać.
  if (N.told) addEventListener('load', () => setTimeout(() => A.toast(N.told === 'nowy' ? 'Nowy wygląd włączony. Zobaczysz go w skanerze i po skanie.' : 'Wrócił stary wygląd.', '', 8000), 1800));
  N.set = on => { A.store.set('look', on ? 'nowy' : 'stary'); location.reload(); };
  if (!N.on) return;

  const FONT = 'https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700&display=swap';
  ['n.css', FONT].forEach(h => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h; document.head.appendChild(l); });
  document.body.classList.add('look-n');
  const mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  const dark = () => { document.body.classList.toggle('n-dark', !!(mq && mq.matches)); paintBar(); };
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
  const allergyItems = p => p.allergens.map(k => { const o = PROFILE_OPTIONS.allergens.find(x => x.key === k); return { key: k, fail: o.label, tr: o.label, gen: o.gen, t: o.label, words: o.words, list: LABEL[k] || [low(o.label)], pl: PLUR.has(k) }; })
    .concat(p.diet.includes('glutenfree') && !p.allergens.includes('gluten') ? [(o => ({ key: 'gluten', fail: 'Bezglutenowa', tr: 'Gluten', gen: o.gen, t: 'Gluten', words: o.words, list: LABEL.gluten }))(PROFILE_OPTIONS.allergens.find(x => x.key === 'gluten'))] : [])
    // Własne składniki: traktujemy jak alergię, dopóki nie da się w profilu wybrać „tylko nie chcę” (ostrożniej).
    .concat(p.custom.map(c => ({ key: 'c:' + c, own: true, fail: cap(c), tr: c, unk: c, gen: c, t: cap(c), words: customMatcher(c), list: [c] })));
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
      if (allergyItems(p).length) out.push({ k: 'na', t: 'Alergie', why: 'alergii w kosmetykach nie sprawdzamy', solo: 'w kosmetykach nie sprawdzamy' });
      return out;
    }
    allergyItems(p).forEach(o => {
      const f = fail(o.fail), base = { al: true, key: o.key, t: o.t, gen: o.own ? '„' + o.gen + '”' : o.gen, words: o.words, list: o.list, own: o.own };
      if (f) { const w = foundIn(prod, o.words), kat = /^to (.+) \(kategoria/.exec(f.why || ''); out.push(Object.assign(base, { k: 'no', kat: kat && kat[1], why: w.length ? and(w) : low(o.t), solo: o.own ? 'jest w składzie' : (o.pl ? 'są' : 'jest') + ', a masz alergię', seen: !!w.length })); }
      else if (m.traces.includes(o.tr)) out.push(Object.assign(base, { k: 'trace', why: (o.pl ? 'mogą być ' : 'może być ') + low(o.t), solo: (o.pl ? 'mogą' : 'może') + ' być, a masz alergię' }));
      else if (unk(o.unk || o.fail)) out.push(Object.assign(base, { k: 'unk', why: low(o.t) + '?', solo: 'nie wiemy' }));
      else out.push(Object.assign(base, { k: 'ask', why: 'nie widać ' + base.gen, solo: 'nie widać' }));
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
      const word = d[lv] || ({ high: 'dużo ', mid: x.kind === 'more' ? 'źródło ' : 'średnio ', low: 'mało ' }[lv] + d.g);
      const k = x.kind === 'more' ? (lv === 'low' ? 'mid' : 'yes') : x.kind === 'contains' ? (lv === 'yes' ? 'warn' : 'yes') : { high: 'warn', mid: 'mid', low: 'yes' }[lv];
      out.push(Object.assign(base, { k, why: word, solo: d.g && v ? { high: 'dużo, ', mid: x.kind === 'more' ? '' : 'średnio, ', low: 'mało, ' }[lv] + v : word }));
    });
    return out;
  }
  const freshCos = p => !p.cosmetic.length && !allergyItems(p).length;
  /* 3.0.38: nikt z liczonych osób nie ma wykluczeń ani niczego nie pilnuje. Wtedy nie piszemy „Pasuje wszystkim”, tylko co jest w produkcie. */
  const noRules = prod => A.activeRows().every(r => { const p = cleanProfile(r.p); return prod.kind === 'cosmetic' ? freshCos(p) : N.fresh(p); });
  N.fresh = p => !(p.watch.length + p.allergens.length + p.diet.length + p.avoid.length + p.custom.length);
  const sortR = l => l.map((r, i) => ({ r, i })).sort((a, b) => rk(a.r) - rk(b.r) || a.i - b.i).map(x => x.r);

  /* Osoby (albo – przy jednej osobie – powody) jako kafle. */
  N.people = cur => {
    const { prod, an } = cur, noScores = !!A.profile.noScores, act = A.activeRows(), rows = act.length > 1 && noRules(prod) ? act.slice(0, 1) : act;
    return rows.map(r => {
      const me = r.id === 'me', name = me ? (A.userName() || 'Ty') : r.name, p = cleanProfile(r.p);
      let rs = prod.kind !== 'cosmetic' && N.fresh(p) && rows.length > 1 ? [{ k: 'yes', t: name, why: 'bez ograniczeń', solo: '' }] : sortR(reasons(prod, an, p));
      if (noScores) rs = rs.filter(x => !x.watch && x.t !== 'Skład');
      const top = rs[0] || { k: 'yes', why: 'bez uwag' }, same = !rs.length ? [top] : rs.filter(x => x.k === top.k && !!x.al === !!top.al);
      let why = top.k === 'ask' ? 'nie widać ' + askNames(uniq(same.map(x => x.gen))) : and(uniq(same.map(x => x.why)).slice(0, 2)) + (same.length > 2 && top.k !== 'yes' ? ' i inne' : '');
      if (top.k === 'trace' || top.k === 'unk') why = and(uniq(same.map((x, i) => i && top.k === 'trace' ? x.why.replace(/^(mogą|może) być /, '') : i < same.slice(0, 3).length - 1 ? x.why.replace(/\?$/, '') : x.why)).slice(0, 3));
      const asks = rs.filter(x => x.k === 'ask');
      if (asks.length && ['soft', 'warn'].includes(top.k)) why += ', sprawdź etykietę';
      return { id: r.id, me, name, rs, k: top.k, al: top.al, why, asks, look: askNames(uniq(rs.filter(x => x.al).map(x => x.gen))), noRs: !rs.length };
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
  const ART = { 'en:chocolates': 'slodycze', 'en:eggs': 'jajka', 'en:cheeses': 'sery', 'en:yogurts': 'jogurty', 'en:dairy-desserts': 'jogurty', 'en:quarks': 'jogurty', 'en:milks': 'mleko', 'en:creams': 'mleko', 'en:pastas': 'makaron', 'en:breakfast-cereals': 'platki', 'en:mueslis': 'platki', 'en:pizzas': 'pizza', 'en:pierogi': 'pierogi', 'en:rices': 'ryz', 'en:butters': 'maslo', 'en:fresh-meats': 'mieso', 'en:sausages': 'wedliny', 'en:prepared-meats': 'wedliny', 'en:fresh-vegetables': 'warzywa', 'en:frozen-vegetables': 'warzywa', 'en:canned-vegetables': 'warzywa', 'en:pickles': 'ogorki', 'en:biscuits': 'ciastka', 'en:crisps': 'chipsy', 'en:salty-snacks': 'chipsy', 'en:nuts': 'orzechy', 'en:sauces': 'sosy', 'en:ketchup': 'sosy', 'en:vegetable-oils': 'oleje', 'en:soups': 'zupy', 'en:fruit-juices': 'soki', 'en:waters': 'woda', 'en:coffees': 'kawa', 'en:teas': 'kawa', 'en:fresh-fruits': 'owoce', 'en:fishes': 'ryby', 'en:canned-fishes': 'ryby', 'en:breads': 'pieczywo', 'en:candies': 'cukierki', 'en:jams': 'dzemy', 'en:ice-creams': 'lody' };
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
  function put(view, html, opts) {
    if (last && last !== view && !view.startsWith('a|') && !view.startsWith('load|')) A.$('toast').hidden = true; // komunikat z poprzedniego ekranu nie zasłania nowego
    const el = box(), key = view, same = last === key && el.querySelector('.n'), act = document.activeElement, keep = same && el.contains(act) ? [act.dataset.n, act.dataset.id, act.id] : null;
    el.innerHTML = `<div class="n n-v-${view.split('|')[0]}${same ? '' : ' in'}${opts && opts.navy ? ' n-navy' : ''}">${html}</div>`;
    document.body.classList.add('n-full'); paintBar();
    // Bardzo duży tekst (telefon albo przeglądarka): kafle jeden pod drugim, przyciski płyną z treścią.
    document.body.classList.toggle('n-large', innerWidth / (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) < 19);
    if (keep) { const b = keep[2] ? A.$(keep[2]) : [...el.querySelectorAll('[data-n]')].find(x => x.dataset.n === keep[0] && x.dataset.id === keep[1]); if (b) b.focus({ preventScroll: true }); }
    else if (!same && last) { window.scrollTo({ top: 0 }); const h = el.querySelector('h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
    last = key;
  }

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
  // Zawsze w tym samym miejscu: prawy dolny róg, pod kciukiem. Granatowy, gdy to główna czynność.
  const foot2 = (sec, main) => `<div class="n-foot2">${sec}<button class="n-btn n-scan${main ? '' : ' sec'}" type="button" data-n="scan"><svg aria-hidden="true"><use href="#i-scan"/></svg>Skanuj</button></div>`;
  /* Nagłówek odpowiedzi. */
  function headOf(cur, ppl, solo, seen) {
    const top = ppl[0], k = top.k, act = A.activeRows().length, off = A.offRows().length, r0 = solo ? top.rs[0] : null;
    const all = ppl.filter(x => x.k === k), names = all.map(x => x.me ? 'Ty' : x.name), hi = solo ? top.rs.filter(r => r.k === 'warn') : [];
    const fresh = solo && noRules(cur.prod), cos = cur.prod.kind === 'cosmetic';
    if (fresh && cos) return { warn: 'Składniki z uwagami', yes: 'Bez większych uwag' }[k] || 'Nie znamy składu';
    if (fresh && k === 'unk') { const u = top.rs.filter(r => r.k === 'unk'); return u.length > 2 ? 'Nie znamy wartości' : 'Nie wiemy, ile ' + and(u.map(r => r.g.replace(' nasyconego', ''))); }
    if (k === 'no') return A.notFor(solo ? ['Ty'] : names);
    if (k === 'trace') { const g = uniq(all.flatMap(x => x.rs.filter(r => r.k === 'trace').map(r => r.gen))); return g.length === 1 ? 'Ślady ' + g[0] : 'Uwaga na ślady'; }
    if (k === 'unk') return 'Nie wiemy';
    if (k === 'soft') return solo || (all.length === 1 && all[0].me) ? 'Tego nie jesz' : all.length === 1 ? all[0].name + ' tego nie je' : names.includes('Ty') ? A.notFor(names) : and(names) + ' tego nie jedzą';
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
      const me = ppl[0], g = {}; me.rs.forEach(r => { const key = ['ask', 'yes'].includes(r.k) || (r.k === 'unk' && r.al) ? r.k : r.k + '|' + r.t; (g[key] = g[key] || []).push(r); });
      const fresh = cur.prod.kind !== 'cosmetic' && noRules(cur.prod);
      list = Object.values(g).map((rs, i, l) => {
        const k = rs[0].k, one = rs.length === 1, names = rs.length > 3 ? (k === 'ask' ? 'Alergeny' : rs.length + ' rzeczy') : cap(and(rs.map((r, j) => j ? low(r.t) : r.t)));
        if (k === 'yes' && !one) return { id: 'yes', k, name: l.length === 1 ? (fresh ? 'Mało' : 'Wszystko pasuje') : fresh ? 'Mało' : 'Reszta pasuje', why: fresh ? and(rs.map(r => r.g.replace(' nasyconego', ''))) : uniq(rs.map(r => r.why)).slice(0, 4).join(', ') };
        return { id: k + '|' + rs[0].t, k, name: names, why: k === 'ask' ? null : rs[0].solo || rs[0].why, look: askNames(rs.map(r => r.gen)) };
      });
      if (!list.length) list = [{ id: 'yes', k: 'yes', name: 'Bez uwag', why: 'nic nie zgłaszamy' }];
    } else {
      const ok = ppl.filter(x => x.k === 'yes'), rest = ppl.filter(x => x.k !== 'yes');
      const join = ok.length > 1 && !rest.some(x => x.k !== 'ask');
      list = rest.map(x => ({ id: x.id, k: x.k, name: x.name, why: x.k === 'ask' ? null : x.why, look: x.look }))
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
    else if (noes > 1) full = noes;
    const small = n - full, rows = [];
    for (let i = 0; i < full; i++) rows.push(good ? (list[i].k === 'ask' ? (asks < n ? 0.64 : 1) / asks : asks ? 0.36 : 1 / n) : full === n ? 1 / n : full > 1 ? 0.72 / full : share);
    const sr = Math.ceil(small / 2), left = 1 - rows.reduce((a, b) => a + b, 0);
    for (let i = 0; i < sr; i++) rows.push((left > 0.05 ? left : 1) / sr);
    list.forEach((t, i) => {
      t.size = i >= full ? (small % 2 && i === n - 1 ? 'wide' : 'half') : rows[i] > 0.38 ? 'big' : 'wide';
      if (t.k === 'ask') t.why = t.size === 'half' ? 'nie widać ' + t.look : askText(t.look);
      t.q = i === 0 && t.k !== 'plain';
    });
    return { list, rows };
  }
  const tile = (t, seen) => `<button class="nt nt-${t.k} nt-${t.size}${t.name.split(/\s/).some(w => w.length > 9) ? ' long' : ''}${t.k !== 'ask' ? '' : seen === 'old' ? ' changed' : seen === 'now' ? ' seen' : ''}" type="button" data-n="${t.k === 'plain' ? 'full' : 'why'}" data-id="${esc(t.id)}" aria-label="${esc(t.name)}: ${esc(t.why)}. Dlaczego?">${t.size === 'big' ? `<b class="nt-nm">${esc(t.name)}</b>` : ''}<span class="nt-t">${t.size === 'big' ? '' : `<b>${esc(t.name)}</b>`}<span>${esc(t.why)}</span>${t.q ? '<em>Dlaczego?</em>' : ''}</span>${sym(t.k, t.k === 'ask' && seen === 'now')}</button>`;

  /* Wiersze: pełne kafle pojedynczo, małe po dwa. Wolne miejsce dzielimy według wagi wiersza. */
  function rowsHtml(t, seen) {
    const out = []; let i = 0;
    t.rows.forEach(r => { const half = t.list[i].size === 'half' && t.list[i + 1], l = t.list.slice(i, i + (half ? 2 : 1)); i += l.length; out.push(`<div class="n-row" style="flex-grow:${Math.max(8, Math.round(r * 100))}">${l.map(x => tile(x, seen)).join('')}</div>`); });
    return out.join('');
  }
  /* 3.0.38: ogólna ocena składu pod kaflami, zawsze (dawniej tylko niska). Wyjątek: alergia, ślady i brak składu, tam liczy się tylko ostrzeżenie. */
  function scoreHtml(cur, ppl) {
    const s = cur.an && cur.an.score; if (A.profile.noScores || s == null || ['no', 'trace'].includes(ppl[0].k) || (ppl[0].k === 'unk' && ppl[0].al)) return '';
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
    if (cur.taken) return foot2(btn('list', 'Pokaż listę', true), true);
    const swapBtn = (a, small) => `<button class="n-swap" type="button" data-n="swap">${pic(a.pr, 'sm')}<span><b>Zamień na: ${esc(a.pr.name)}</b><small>${esc(small)}${a.my ? ', ' + esc(A.storeLabel(A.inMyStore(a.pr))) : ''}</small></span></button>`;
    const wait = t => `<div class="n-swap wait" role="status">${t}</div>`;
    // Nie pasuje: zamiennik albo następny skan. Po nieudanej zamianie najpierw jej cofnięcie.
    if (k === 'no') {
      const a = cur.nAlt, take = btn('take', 'Weź mimo to', true);
      if (cur.swapFrom) return btn('unswap', 'Cofnij zamianę') + foot2(take);
      if (a === undefined) return wait('Szukam zamiennika…') + foot2(take);
      return a ? swapBtn(a, a.ask ? 'sprawdź etykietę' : solo ? 'pasuje Ci' : 'pasuje wszystkim') + foot2(take) : foot2(take, true);
    }
    if (k === 'trace') return (cur.swapFrom ? btn('unswap', 'Cofnij zamianę') : '') + foot2(btn('take', 'Biorę mimo śladów', true), !cur.swapFrom);
    if (wantsBetter(cur, ppl)) {
      const a = cur.nAlt, take = btn('take', 'Do koszyka', true);
      if (a === undefined) return wait('Szukam lepszego…') + foot2(take);
      if (a) return swapBtn(a, a.gain) + foot2(take);
    }
    const undo = cur.swapFrom ? btn('unswap', 'Cofnij zamianę', true) : '', tell = fresh ? btn('profile', 'Czego nie jesz?', true) : '';
    if (k === 'unk' && !none) {
      if (needPhoto(cur, ppl)) return fileBtn('Sfotografuj skład') + foot2(undo || (ppl[0].al ? '' : btn('take', 'Do koszyka', true)));
      if (ppl[0].al) return foot2(undo || btn('take', 'Weź mimo to', true), true);
    }
    return need ? btn('label', 'Sprawdzam etykietę') + foot2(undo || btn('take-home', 'Sprawdzę w domu', true)) : btn('take', 'Do koszyka') + foot2(undo || tell);
  }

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
    const plainHead = A.profile.noScores && !['no', 'trace', 'unk', 'soft', 'ask'].includes(list[0].k), head = plainHead ? (p.name || 'Produkt bez nazwy') : headOf(cur, list, solo, seen);
    put('a|' + p.code, `<div class="n-bar">${rbtn('leave', 'Wróć', BACK)}${rbtn('more', 'Więcej', DOTS)}</div>
      <header class="n-head"><div><h1>${esc(head).replace(/ ([aiouwz]) /g, ' $1\u00a0')}</h1><p class="n-name">${esc(plainHead ? p.quantity || p.brand || '' : p.name || 'Produkt bez nazwy')}</p><p>${esc(srcLine(cur))}</p></div><button class="n-picbtn" type="button" data-act="photo-open" aria-label="Powiększ zdjęcie produktu"${A.safeImg(p.image) ? '' : ' disabled'}>${pic(p)}</button></header>
      <div class="n-tiles${t.rows.length > 1 && scoreHtml(cur, list) ? ' tight' : ''}">${rowsHtml(t, seen)}</div>${scoreHtml(cur, list)}
      ${off.map(r => { const items = allergyItems(cleanProfile(r.p)); return `<div class="n-off"><span>Nie liczymy: <b>${esc(r.id === 'me' ? 'Ciebie' : r.name)}</b>${items.length ? `<br>nie sprawdzamy ${esc(askNames(uniq(items.map(i => i.own ? '„' + i.gen + '”' : i.gen))))}` : ''}</span><button type="button" data-n="count" data-id="${esc(r.id)}">Przywróć</button></div>`; }).join('')}
      ${lessHtml(p)}${A.profile.noScores ? '<p class="n-note">Bez kolorów i słów „dużo” czy „mało”. Ostrzeżenie o alergii zostaje.</p>' : ''}
      <div class="n-foot">${buttons(cur, list, solo, seen)}</div>`);
    cur.nPpl = list; cur.nSolo = solo; cur.nTiles = t.list;
    if ((list[0].k === 'no' || wantsBetter(cur, list)) && cur.nAlt === undefined && !cur.nAltBusy) findAlt(cur);
    if (cur.nBuzz) { cur.nBuzz = false; try { if (navigator.vibrate) navigator.vibrate({ no: [70, 50, 70, 50, 140], trace: [60, 60, 60], unk: [60, 60, 60], warn: [40, 60, 40], soft: [40, 60, 40] }[list[0].k] || 30); } catch (e) { } }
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
  async function findAlt(cur) {
    cur.nAltBusy = true; let a = null;
    const p = cur.prod, wait = new Promise(r => setTimeout(() => r(null), 5000));
    try {
      if (p.kind === 'food' && (p.categories || []).length) a = await Promise.race([wait, (async () => {
        const g = await A.pickCompareCats(p, c => A.fetchCategory(c)), use = (A.withDetail ? g.list.map(A.withDetail) : g.list).filter(x => A.sameUse(p, x)), nar = g.cats[0];
        const near = nar ? use.filter(x => (x.categories || []).includes(nar)) : use, pick = cur.nPpl[0].k !== 'no' ? l => betterPick(cur, l) : l => A.familyAltPick(p, l);
        return await A.sureAlt(near, pick) || (nar && cur.nPpl[0].k === 'no' ? A.sureAlt(use, pick) : null);
      })()]);
    } catch (e) { a = null; }
    cur.nAlt = a || null; cur.nAltBusy = false;
    if (A.currentProduct() === cur && (cur.nv || 'a') === 'a' && A.current.screen === 'product') draw();
  }

  /* „Dlaczego?”: powód jednej osoby (albo jeden powód) i jej składnik w składzie. */
  function why(cur) {
    const solo = cur.nSolo, tiles = cur.nTiles.filter(t => t.k !== 'plain'), p = cur.prod;
    const items = solo ? tiles : cur.nPpl.map(x => ({ id: x.id, k: x.k, name: x.name, why: x.why }));
    const sel = items.find(t => t.id === cur.narg) || items[0]; if (!sel) return answer(cur);
    const rs = solo ? cur.nPpl[0].rs.filter(r => sel.id === 'yes' ? r.k === 'yes' : r.k === sel.k && (r.k === 'ask' || (r.k === 'unk' && r.al) || r.t === sel.id.split('|')[1])) : cur.nPpl.find(x => x.id === sel.id).rs;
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
    put('w|' + p.code + sel.id, `<div class="n-top">${rbtn('back', 'Wróć do odpowiedzi', BACK)}<div><h1>Dlaczego?</h1><p>${esc([p.name || 'Produkt', p.quantity].filter(Boolean).join(', '))}</p></div></div>
      <div class="nt nt-${sel.k}${ok(sel)} nt-head"><span class="nt-t"><b>${esc(sel.name)}</b><span>${esc(sel.k === 'ask' && solo ? 'nie widać ' + g : sel.why)}${!solo && ['no', 'trace'].includes(sel.k) ? (rs[0].own ? '' : ', alergia') : ''}</span></span>${sym(sel.k)}</div>
      ${items.length > 1 ? `<div class="n-pills">${items.filter(t => t !== sel).map(t => `<button class="n-pill nt-${t.k}${ok(t)}" type="button" data-n="who" data-id="${esc(t.id)}" aria-label="${esc(t.name)}: ${esc(t.why)}"><b>${esc(t.name)}</b>${sym(t.k)}</button>`).join('')}</div>` : ''}
      <section class="n-card n-ing"><header><h2>Skład</h2><span>${src}</span></header><div class="n-txt">${has ? body : `<p class="n-blank">${cur.snapshot && p.ingOk ? 'Skład pokażemy po połączeniu z internetem' : 'Nie mamy składu'}</p><i></i><i></i><i></i>`}${note ? `<p class="n-strong">${esc(note)}</p>` : ''}</div>
      ${facts ? `<div class="n-facts">${facts}</div><small>${top.cell && wp ? `w ${per} produktu` : cur.local || p.localIngr ? (p.via === 'photo' ? 'Zdjęcie czytał telefon, mógł się pomylić.' : 'Skład zostaje w Twoim telefonie.') : 'Bazę tworzą ludzie, może być nieaktualna.'}</small>` : ''}</section>
      <div class="n-foot">${btn('back', 'Wróć do odpowiedzi')}${has ? btn('full', 'Pełny skład', true) : ''}</div>`);
  }

  /* Pełny skład i wartości. */
  function full(cur) {
    const p = cur.prod, nm = p.nutriments || {}, an = cur.an, per = p.drink ? '100 ml' : '100 g', f = v => String(Math.round(v * 100) / 100).replace('.', ',');
    const [main, tr] = sides(p), ppl = cur.nPpl, noS = !!A.profile.noScores, alien = ingredientsState(p.ingredients) === 'foreign';
    const rows = cut(main).filter(t => !isSep(t) && t.trim()).map(t => {
      const m = ppl.flatMap(x => x.rs.filter(r => ['no', 'soft', 'warn'].includes(r.k) && r.words && (hit(t, r.words) || (alien && hitF(t, r.words)))).map(r => ({ k: r.k, t: (cur.nSolo ? '' : x.name + ': ') + (r.k === 'no' ? 'alergia' : r.k === 'soft' ? 'nie je' : r.g ? 'dużo ' + r.g : 'uwaga') }))).sort((a, b) => RANK[a.k] - RANK[b.k])[0];
      return `<li${m ? ` class="m-${m.k}"` : ''}><b>${esc(t.trim())}</b>${m ? `<span>${esc(m.t)}</span>` : ''}</li>`;
    }).join('');
    const nr = (l, v, u, key) => { if (v == null) return ''; const lv = key && !noS ? nutrientLevel(key, v, p.drink) : null; return `<tr><th scope="row">${l}</th><td>${f(v)} ${u}</td><td>${lv ? { low: 'mało', mid: 'średnio', high: 'dużo' }[lv] : ''}</td></tr>`; };
    const nut = nr('Energia', nm.kcal, 'kcal') + nr('Tłuszcz', nm.fat, 'g', 'fat') + nr('w tym nasycony', nm.sat, 'g', 'saturated-fat') + nr('Węglowodany', nm.carbs, 'g') + nr('w tym cukier', nm.sugars, 'g', 'sugars') + nr('Błonnik', nm.fiber, 'g') + nr('Białko', nm.proteins, 'g') + nr('Sól', nm.salt, 'g', 'salt');
    const adds = ((p.kind === 'cosmetic' ? an.flags : an.additives) || []).map(a => `<details><summary><b>${esc([a.code, a.name].filter(Boolean).join(' '))}</b><span>${esc(a.level == null ? 'bez opisu' : low(LEVELS[a.level].label))}</span></summary><p>${esc(a.note || '')}</p></details>`).join('');
    const off = `${p.source === 'obf' ? OBF : OFF}/product/${encodeURIComponent(p.code)}`;
    put('f|' + p.code, `<div class="n-top">${rbtn('back', 'Wróć', BACK)}<div><h1>Pełny skład</h1><p>${esc([p.name || 'Produkt', p.quantity].filter(Boolean).join(', '))}</p></div></div>
      <section class="n-card"><h2>Składniki, od największej ilości</h2>${rows ? `<ul class="n-rows">${rows}</ul>` : '<p>Nie mamy składu tego produktu.</p>'}${tr ? `<p class="n-strong">${esc(tr.trim())}</p>` : ''}</section>
      ${scoreCard(cur)}${nut ? `<section class="n-card"><h2>W ${per}</h2><table>${nut}</table></section>` : ''}
      ${adds ? `<section class="n-card"><h2>${p.kind === 'cosmetic' ? 'Składniki z uwagami' : 'Dodatki'}</h2>${adds}</section>` : ''}
      <p class="n-note">${cur.local ? 'Skład wpisany przez Ciebie, zapisany tylko w tym telefonie.' : `Dane: <a href="${off}" target="_blank" rel="noopener">${p.source === 'obf' ? 'Open Beauty Facts' : 'Open Food Facts'}</a> (licencja ODbL). Baza może być niepełna. Przy alergii zawsze sprawdź etykietę.`}</p>
      <div class="n-foot">${btn('back', 'Wróć')}${cur.local ? '' : '<button class="n-btn sec" type="button" data-act="report">Zgłoś błąd</button>'}</div>`);
  }

  /* „Sprawdzam etykietę”. */
  function label(cur) {
    const ppl = cur.nPpl.filter(x => x.asks.length), words = uniq(ppl.flatMap(x => x.asks.flatMap(r => r.list || [])));
    const who = ppl.map(x => `${cur.nSolo ? 'Szukaj' : x.name + ': szukaj'} ${askNames(uniq(x.asks.map(r => r.gen)))}.`).join(' ');
    put('l|' + cur.prod.code, `<div class="n-bar">${rbtn('back', 'Wróć', BACK)}${pic(cur.prod, 'sm')}</div><h1 class="n-big">Czy na opakowaniu jest któreś z tych słów?</h1><p class="n-lead">${esc(who)} Sprawdź też zdanie „może zawierać”.</p>
      <ul class="n-card n-words">${words.map(w => `<li>${esc(w)}</li>`).join('')}</ul><div class="n-foot">${btn('label-ok', 'Nie ma żadnego, biorę')}${btn('label-bad', 'Jest, zostawiam', true)}</div>`);
  }

  /* „Więcej”: wszystko, co było na dawnym ekranie produktu. */
  function more(cur) {
    const p = cur.prod, food = p.kind === 'food', on = A.isFav && A.isFav(p.code), row = (attr, t, s) => `<button type="button" ${attr}><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span>${ic(GO)}</button>`;
    put('m|' + p.code, `<div class="n-top">${rbtn('back', 'Wróć', BACK)}<div><h1>Więcej</h1><p>${esc(p.name || 'Produkt')}</p></div></div><div class="n-menu">
      ${row('data-n="full"', 'Pełny skład i wartości')}
      ${Shelf.hasCode(A.shelves, p.code) ? '' : row('data-n="add"', 'Dopisz do listy', 'kupisz później')}
      ${food ? row(`data-n="fav" aria-pressed="${!!on}"`, on ? 'Usuń z ulubionych' : 'Dodaj do ulubionych') : ''}
      ${row('data-n="type"', 'Wpisz skład z opakowania', 'zostaje w Twoim telefonie')}
      ${cur.local || p.localIngr ? row('data-act="local-clear"', 'Usuń mój skład', 'wrócą dane z bazy') : ''}
      ${row('data-act="share"', 'Udostępnij')}${row('data-act="report"', 'Zgłoś błąd')}
      ${row('data-n="old"', 'Porównanie, zamienniki i uzupełnianie', 'jeszcze w starym wyglądzie')}
      ${row('data-n="look-old"', 'Wróć do starego wyglądu', 'w całej aplikacji')}</div>`);
  }

  /* Nie znamy produktu / brak połączenia. */
  N.missing = cur => {
    const code = cur.prod.code, err = A.ERR_TEXT[cur.reason], names = A.activeRows().map(r => r.id === 'me' ? 'Ciebie' : A.nameGen(r.name) || r.name);
    if (cur.nOld) return false;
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
    ({ w: why, f: full, l: label, m: more }[v] || (() => { }))(cur);
  }
  function open(v, arg, replace) {
    const cur = A.currentProduct(); if (!cur) return;
    cur.nv = v; cur.narg = arg;
    history[replace ? 'replaceState' : 'pushState']({ nv: v, narg: arg, c: cur.prod.code }, '', location.href);
    draw();
  }
  window.addEventListener('popstate', e => {
    const cur = A.currentProduct(), m = location.hash.match(/^#\/?p\/?(\d{6,14})$/);
    if (!cur || !cur.prod || !m || m[1] !== cur.prod.code) return;
    const s = e.state && e.state.c === cur.prod.code ? e.state : {};
    grab(); cur.nv = s.nv === 'r' ? 'a' : s.nv || 'a'; cur.narg = s.narg;
    if (cur.nOld) { cur.nOld = false; last = ''; }
    if (A.current.screen === 'product') draw();
  });

  /* Wywołania z ui-product.js. Zwracają true, gdy ekran narysował nowy wygląd. */
  N.product = cur => {
    if (cur.nOld || (A.fillAuto && A.fillAuto === cur.prod.code)) { cur.nOld = true; last = ''; document.body.classList.remove('n-full'); paintBar(); return false; }
    if (A.cmpAfterScan && A.cmpAfterScan(cur.prod)) return true;
    const s = N.swap && N.swap.to === cur.prod.code ? N.swap : null; cur.swapFrom = s ? { name: s.name, code: s.from } : null;
    if (cur.nBuzz === undefined) cur.nBuzz = !!(N.scanned && N.scanned.code === cur.prod.code && Date.now() - N.scanned.at < 20000);
    if (cur.nBuzz) N.scanned = null;
    cur.nPpl = null; draw(); return true;
  };
  const oldRender = A.render;
  A.render = () => { oldRender(); const full = A.current.screen === 'product' && !!box().querySelector('.n'); document.body.classList.toggle('n-full', full); if (!full) last = ''; paintBar(); };
  const oldMark = A.markCameraScan;
  A.markCameraScan = code => { N.scanned = { code: String(code).replace(/\D/g, ''), at: Date.now() }; if (oldMark) oldMark(code); };
  const oldOpen = A.openCode;
  A.openCode = (raw, el) => {
    const cur = A.currentProduct(), c = String(raw == null ? '' : raw).replace(/\D/g, ''), same = cur && cur.prod && cur.prod.code === c && A.current.screen === 'product';
    if (same) { cur.nv = 'a'; cur.nOld = false; cur.taken = false; cur.nBuzz = true; last = ''; if (el) el.textContent = ''; if (cur.missing) A.retryProduct(c); else draw(); return true; }
    return oldOpen(raw, el);
  };

  /* ---------- Koszyk ---------- */
  const snap = () => ({ sh: JSON.stringify(A.shelves), b: JSON.stringify(A.store.get('d-bought', {})) });
  const back = s => { A.shelves = Shelf.load(JSON.parse(s.sh)); A.saveShelves(); A.store.set('d-bought', JSON.parse(s.b)); };
  let undo = null;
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
    if (n === 'scan') { A.openScanner(); return; }
    if (n === 'leave') { N.leave(); return; }
    if (n === 'undo') { if (undo) { back(undo.s); const c = undo.code; undo = null; A.$('toast').hidden = true; if (cur && cur.prod && cur.prod.code === c) { cur.taken = false; draw(); } else A.render(); } return; }
    if (!cur || !cur.prod) return;
    if (n === 'back') { history.back(); return; }
    if (n === 'why') open('w', id);
    else if (n === 'who') open('w', id, true);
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
    else if (n === 'add') { if (A.addToShelf(cur.prod, cur.pm)) draw(); }
    else if (n === 'fav') { const on = A.toggleFav(cur.prod, cur.pm); A.toast(on ? 'Dodano do ulubionych.' : 'Usunięto z ulubionych.'); draw(); }
    else if (n === 'old') { history.pushState({ nv: 'old', c: cur.prod.code }, '', location.href); cur.nOld = true; last = ''; document.body.classList.remove('n-full'); paintBar(); if (cur.missing) A.redrawMissing(cur); else A.rerenderProduct(); window.scrollTo({ top: 0 }); }
    else if (n === 'look-old') N.set(false);
    else if (n === 'swap') {
      const a = cur.nAlt, p = cur.prod; if (!a) return;
      N.swap = { from: p.code, to: a.pr.code, name: p.name || 'poprzedni produkt', s: snap() };
      A.swapTo(p.code, { name: a.pr.name, code: a.pr.code, pct: a.min, categories: a.pr.categories }); A.$('toast').hidden = true; A.track('n-zamiana');
      A.go('#/p/' + a.pr.code);
    } else if (n === 'unswap') { const s = N.swap; if (!s) return; back(s.s); N.swap = null; history.back(); }
    else if (n === 'kind') { grab(); form.kind = id; form.msg = ''; draw(); }
    else if (n === 'tr') { grab(); form.tr = id; form.msg = ''; draw(); }
    else if (n === 'tr-al') { grab(); form.al = form.al.includes(id) ? form.al.filter(x => x !== id) : form.al.concat(id); form.msg = ''; draw(); }
    else if (n === 'type-ok') typeOk();
  });
  // Wyjście z odpowiedzi: poprzedni ekran, a po wejściu prosto z linku – Start.
  N.leave = () => { if (N.depth > 0) history.back(); else A.go('#/'); };
  N.depth = 0; window.addEventListener('hashchange', () => { N.depth++; });
  document.addEventListener('change', e => { if (e.target.id === 'nShot') { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) readPhoto(f); } });
  // Gdy w tekście pojawi się „może zawierać”, pytanie o ślady znika (odpowiedź jest w składzie).
  document.addEventListener('input', e => { if (e.target.id === 'nText') { const was = trOf(form.text), now = trOf(e.target.value); form.text = e.target.value; if (was !== now) { const at = e.target.selectionStart; draw(); const t = A.$('nText'); if (t) { t.focus(); try { t.setSelectionRange(at, at); } catch (x) { } } } } });

  /* ---------- Skaner: kod w lupie, reszta na jasnym arkuszu ---------- */
  const sb = document.querySelector('#scanner .scan-bottom');
  if (sb) {
    const h = document.createElement('h1'); h.id = 'nScanH'; h.textContent = 'Złap kod lupą'; sb.insertBefore(h, sb.firstChild);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'n-btn sec'; b.id = 'nDigits'; b.dataset.n = 'digits'; b.textContent = 'Wpisz cyfry spod kresek'; sb.insertBefore(b, A.$('scanForm'));
    A.$('scanCode').placeholder = 'cyfry spod kresek';
  }
  new MutationObserver(() => { if (A.$('scanner').hidden) A.$('scanner').classList.remove('dig'); paintBar(); }).observe(A.$('scanner'), { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(() => A.$('scanner').classList.toggle('err', !A.$('scanErr').hidden)).observe(A.$('scanErr'), { attributes: true, attributeFilter: ['hidden'] });
  dark();
})();
