/* Lupka – „Nasze produkty” (4.2.0): to, co rodzina kupuje stale. Działa tylko z włączonym nowym wyglądem.
   To rozwinięte „Ulubione” (ten sam klucz dcn-d-fav, więc nic nie ginie, a stary wygląd dalej widzi serca). Przy produkcie z kodem dochodzi:
   w – jak rodzina go nazywa („Jogurt”), s – skład z dnia zapamiętania, h – jego skrót, st – kiedy. Wszystko zostaje w telefonie.
   Dzięki temu „jogurt” dopisany do listy od razu oznacza ten konkretny produkt, a gdy wpis w bazie się zmieni, widać, co doszło i co zniknęło. */
'use strict';
(() => {
  const A = App, N = A.N; if (!N || !N.on) return;
  const esc = A.esc, { and, low, cap, uniq, sym, ic, btn, BACK, X, GO, PLUS, CHECK, still, EASE } = N.h, act = N.act;
  const all = () => (v => Array.isArray(v) ? v.filter(x => x && x.name) : [])(A.store.get('d-fav', [])), keep = l => A.store.set('d-fav', l.slice(0, 60));
  const get = code => code ? all().find(f => f.code === code) || null : null;
  const keyOf = f => f.code || 'n:' + fold(f.name);
  const patch = (code, o) => keep(all().map(f => f.code === code ? Object.assign({}, f, o) : f));

  /* ---------- Nazwa domowa ---------- */
  const WORD = { 'en:yogurts': 'Jogurt', 'en:cheeses': 'Ser', 'en:quarks': 'Twaróg', 'en:milks': 'Mleko', 'en:butters': 'Masło', 'en:breads': 'Chleb', 'en:breakfast-cereals': 'Płatki', 'en:mueslis': 'Musli', 'en:jams': 'Dżem', 'en:hummus': 'Hummus', 'en:pastas': 'Makaron', 'en:groats': 'Kasza', 'en:rices': 'Ryż', 'en:ketchup': 'Ketchup', 'en:pizzas': 'Pizza', 'en:nuts': 'Orzechy', 'en:crisps': 'Chipsy', 'en:biscuits': 'Ciastka', 'en:chocolates': 'Czekolada', 'en:candies': 'Cukierki', 'en:ice-creams': 'Lody', 'en:fruit-juices': 'Sok', 'en:waters': 'Woda', 'en:teas': 'Herbata', 'en:coffees': 'Kawa', 'en:pierogi': 'Pierogi' };
  /* Najpierw słowo z nazwy produktu (gdy nazwa wskazuje dział, np. „Mleko 2%” → „Mleko”), potem dział, na końcu pierwsze słowo nazwy. */
  const guess = p => {
    const g = A.guessCategory(p.name), k = g || (p.categories || []).slice().reverse().find(c => WORD[c]) || '', ws = N.nm(p.name).split(/[\s,]+/).filter(w => /^\p{L}{3,}/u.test(w)), own = ws.find(w => A.guessCategory(w) === k && k);
    return cap(low((k && WORD[k] && (!own || fold(own).slice(0, 4) !== fold(WORD[k]).slice(0, 4)) ? WORD[k] : own || WORD[k]) || ws[0] || p.name)).slice(0, 30);
  };
  /* Nazwa jeszcze niezajęta: drugi jogurt to „Jogurt grecki”, nie znowu „Jogurt”. */
  const fresh1 = (p, used) => { const w = guess(p); if (!used.some(u => same(u, w))) return w; const ws = N.nm(p.name).split(/\s+/); let t = ''; for (const x of ws) { if ((t + ' ' + x).trim().length > 30) break; t = (t + ' ' + x).trim(); } return t && !used.some(u => same(u, t)) ? t : w; };
  const word = f => f.w || (f.code ? guess(f) : f.name);
  /* Ta sama nazwa mimo odmiany: „jogurt” = „jogurty”, „mleko” = „mleka”; „woda” to nie „wódka”, a „jogurt” to nie „jogurt grecki”. */
  const plainW = s => fold(s).replace(/[^a-z0-9]+/g, ' ').trim();
  const near = (a, b) => { if (a === b) return true; const m = Math.min(a.length, b.length), d = Math.abs(a.length - b.length); let i = 0; while (i < m && a[i] === b[i]) i++; return m >= 5 ? d <= 2 && i >= m - 1 : m === 4 && !d && i === 3; };
  const same = (a, b) => { const x = plainW(a).split(' '), y = plainW(b).split(' '); return !!x[0] && x.length === y.length && x.every((w, i) => near(w, y[i])); };
  const bought = c => ((A.store.get('d-bought', {}) || {})[c] || {}).n || 0;
  /* „jogurt” → Wasz jogurt. Gdy jest ich kilka, ten kupowany najczęściej. */
  const match = text => all().filter(f => f.code && same(word(f), text)).sort((a, b) => bought(b.code) - bought(a.code) || (b.at || 0) - (a.at || 0));

  /* ---------- Skład z dnia zapamiętania i zmiany ---------- */
  const text = p => String(p && p.ingredients || '').replace(/\s+/g, ' ').trim().slice(0, 3000);
  const parts = s => { const out = new Map(); String(s).replace(/\d+(?:[.,]\d+)?\s*%/g, ' ').replace(/może zawierać[^.]*/gi, m => ', ' + m.replace(/,/g, ' ')).split(/[,;()[\]{}.:•*]+/).forEach(t => { const v = t.replace(/^[\s–-]+|[\s–-]+$/g, '').replace(/^(i|oraz|w tym|zawiera|składniki)\s+/i, '').trim(), k = fold(v).replace(/[^a-z0-9]+/g, ' ').trim(); if (k.length > 1 && !/^(skladniki|w zmiennych proporcjach|i|e|g|ml)$/.test(k)) out.set(k, v); }); return out; };
  const slip = (a, b) => { const n = Math.min(a.length, b.length), max = n >= 12 ? 2 : n >= 6 ? 1 : 0; if (!max || Math.abs(a.length - b.length) > max) return false; let row = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const nx = [i]; for (let j = 1; j <= b.length; j++) nx[j] = Math.min(nx[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = nx; } return row[b.length] <= max; };
  const base = p => ({ s: text(p), st: Date.now() });
  /* null – nic się nie zmieniło albo nie ma czego porównać. Same procenty, przecinki i kolejność to nie zmiana. */
  function change(f, p) {
    if (!f || !p || p.localIngr || p.via || !f.s) return null; const now = text(p); if (!now || now === f.s) return null;
    if (ingredientsState(now) !== 'pl' || ingredientsState(f.s) !== 'pl') return null;
    const a = parts(f.s), b = parts(now), more = [...b].filter(([k]) => !a.has(k)), less = [...a].filter(([k]) => !b.has(k)), typo = new Set();
    more.forEach(([k]) => { const m = less.find(([z]) => !typo.has('-' + z) && slip(k, z)); if (m) { typo.add('+' + k); typo.add('-' + m[0]); } }); // poprawiona literówka to nie zmiana
    const add = more.filter(([k]) => !typo.has('+' + k)).map(x => x[1]), del = less.filter(([k]) => !typo.has('-' + k)).map(x => x[1]);
    return add.length || del.length ? { add, del } : null;
  }
  const memo = new Map();
  const changed = code => { const f = get(code), p = f && N.prodOf(code); if (!f || !p) return null; const k = code + '|' + (f.st || 0) + '|' + text(p).length + text(p).slice(0, 60); if (!memo.has(k)) { if (memo.size > 200) memo.clear(); memo.set(k, change(f, p)); } return memo.get(k); };
  /* Dawne ulubione nie mają zapisanego składu: bierzemy go, gdy tylko go znamy. */
  function learn() { let n = 0; const l = all().map(f => { if (!f.code || f.s) return f; const p = N.prodOf(f.code); if (!p || p.localIngr || ingredientsState(text(p)) !== 'pl') return f; n++; return Object.assign({}, f, base(p)); }); if (n) keep(l); }

  /* ---------- Zapamiętaj, usuń ---------- */
  function add(p, w) { const old = get(p.code), f = Object.assign({ code: p.code, name: p.name || 'Produkt ' + p.code, categories: (p.categories || []).slice(0, 8), pct: null, at: Date.now() }, old || {}, { w: cap(String(w || guess(p)).replace(/[<>]/g, '').trim().slice(0, 30)) || guess(p) }, text(p) && !p.localIngr && ingredientsState(text(p)) === 'pl' ? base(p) : {}); keep([f].concat(all().filter(x => x.code !== p.code))); A.track('n-nasze'); return f; }
  const full = p => [N.nm(p.name), String(p.brand || '').split(',')[0].trim()].filter((x, i, l) => x && (!i || !fold(l[0]).includes(fold(x)))).join(', ');
  const sub = code => { const p = N.prodOf(code), f = get(code); return p ? full(p) : f ? N.nm(f.name) : ''; };
  /* Rzecz na liście dopisana samą nazwą domową: w sklepie wolno wziąć inny produkt i ją zastąpić. */
  const loose = i => { const f = i && i.code && get(i.code); return !!f && same(i.name, word(f)); };
  const nameOf = x => { const f = x.code && get(x.code); return f ? word(f) : x.name; };
  const starts = t => { const v = plainW(t); return v.length < 2 ? [] : all().filter(f => f.code && (plainW(word(f)).startsWith(v) || same(word(f), t))).sort((a, b) => bought(b.code) - bought(a.code)); };
  /* Raz na otwarcie aplikacji: świeże dane stałych produktów (kopia w telefonie jest ważna tydzień). */
  let asked = false;
  const fresh = () => { const l = all().filter(f => f.code && !(A.detailCached && A.detailCached(f.code))).map(f => f.code); if (asked || !l.length || !A.loadDetails || navigator.onLine === false) return; asked = true; Promise.resolve(A.loadDetails(l)).catch(() => false).then(() => { learn(); if (['shelves', 'history'].includes(A.current.screen) && !N.sheetOpen() && !(document.activeElement && document.activeElement.matches('input'))) redraw(); }); };
  A.looseItem = loose;
  A.shareNames = sh => Object.assign({}, sh, { items: sh.items.map(i => loose(i) && sub(i.code) ? Object.assign({}, i, { name: `${i.name} (${sub(i.code)})` }) : i) });
  N.ours = { all, get, word, match, changed, learn, add, sub, guess, same, loose, nameOf, starts, fresh };

  /* Pytanie o jeden produkt: z „Więcej”, z panelu rzeczy na liście albo po „Dodaj następny”. */
  let q = null;
  N.askOurs = p => { q = { p, msg: '' }; draw1(); };
  function draw1() { const p = q.p, f = get(p.code), w = q.w || (f ? word(f) : fresh1(p, all().map(word))); N.sheet(`${N.sheetTop('To Wasz stały produkt?'.replace('Wasz', A.family.length ? 'Wasz' : 'Twój'), full(p))}<p class="n-lead">Następnym razem dopisz do listy samą nazwę, a pokażemy ten produkt. Damy też znać, gdy w bazie zmieni się skład.</p><form id="nOurF" novalidate><label class="n-lab" for="nOurW">Jak go nazywacie?</label><input class="n-field" id="nOurW" maxlength="30" autocomplete="off" value="${esc(w)}"></form><p class="n-err" role="status">${esc(q.msg)}</p>${btn('', 'Zapamiętaj', false, ' data-x="oursave"')}${btn('', 'Nie teraz', true, ' data-x="shut"')}`, { label: 'Stały produkt' }); }
  act.oursave = () => { const v = A.$('nOurW').value.trim(); if (v.length < 2) { q.msg = 'Wpisz nazwę, np. Jogurt.'; q.w = v; draw1(); A.$('nOurW').focus(); return; } const f = add(q.p, v); N.sheetEnd(() => { A.toast(`Zapamiętane: ${word(f)}`, '<a href="#/historia/stale">Zobacz</a>', 5000); redraw(); }); };
  document.addEventListener('submit', e => { if (e.target.id === 'nOurF') { e.preventDefault(); act.oursave(); } });
  const redraw = () => { const s = A.current.screen; if (s === 'shelves') N.shop(); else if (s === 'history') A.render(); else if (s === 'product') A.rerenderProduct(); };
  act.ourask = code => { const p = N.prodOf(code); if (p) N.askOurs(p); };
  act.ourdrop = k => { const was = all(), f = was.find(x => keyOf(x) === k); keep(was.filter(x => keyOf(x) !== k)); undo = () => keep(was); A.toast('Usunięto ze stałych: ' + (f ? word(f) : ''), '<button class="toast-btn" type="button" data-x="ourundo">Cofnij</button>', 6000); if (/^#\/historia\/zmiana/.test(location.hash)) N.up('#/historia/stale'); else redraw(); };
  let undo = null; act.ourundo = () => { if (undo) undo(); undo = null; A.$('toast').hidden = true; redraw(); };

  /* „Dodaj następny”: skan, a po odpowiedzi od razu pytanie. */
  let wait = 0; act.ourscan = () => { wait = Date.now(); A.openScanner(); };
  N.afterAnswer = cur => { if (!wait || Date.now() - wait > 180000 || !cur || !cur.prod || cur.prod.kind === 'cosmetic' || cur.missing) return; wait = 0; if (get(cur.prod.code)) { A.toast('To już macie w stałych.'.replace('macie', A.family.length ? 'macie' : 'masz')); return; } const c = cur.prod.code; setTimeout(() => { const n = A.currentProduct(); if (n && n.prod && n.prod.code === c && A.current.screen === 'product' && !N.sheetOpen()) N.askOurs(n.prod); }, still() ? 0 : 900); };

  /* ---------- Zakładka „Stałe” ---------- */
  N.oursList = o => {
    learn(); const l = all().sort((a, b) => fold(word(a)).localeCompare(fold(word(b)), 'pl')), ch = l.filter(f => changed(f.code)), rest = l.filter(f => !ch.includes(f));
    const onL = f => f.code ? Shelf.hasCode(A.shelves, f.code) : A.shelves.shelves.some(s => s.items.some(i => !i.checked && fold(i.name) === fold(f.name)));
    const row = f => { const k = keyOf(f), p = f.code && N.prodOf(f.code), b = p ? N.brief(p) : null, c = f.code && changed(f.code), bad = b && ['no', 'trace', 'soft', 'unk', 'warn'].includes(b.k), on = onL(f);
      const s = !f.code ? '' : c ? (bad && b.k !== 'unk' ? b.t : c.add.length ? 'doszło: ' + and(c.add.slice(0, 2).map(low)) : 'zniknęło: ' + and(c.del.slice(0, 2).map(low))) : bad ? b.t : sub(f.code);
      return N.row({ id: k, x: c ? 'ourchg' : f.code ? 'hsee' : 'ouradd', key: k, prod: p || { code: f.code, name: f.name, kind: 'food', categories: f.categories && f.categories.length ? f.categories : [A.guessCategory(f.name)].filter(Boolean) }, name: word(f), b: c && b && !['no', 'trace'].includes(b.k) ? { k: 'warn', t: b.t } : b, sub: s, label: `${word(f)}${f.code ? ', ' + sub(f.code) : ''}. ${c ? 'Zmienił się skład' : b ? b.t : ''}`,
        right: o.ed ? N.rowBtn('ourdrop', k, X, 'Usuń ze stałych: ' + word(f)) : c ? `<span class="nr-go">${ic(GO)}</span>` : N.rowBtn('ouradd', k, on ? CHECK : PLUS, (on ? 'Już na liście: ' : 'Na listę: ') + word(f), on ? 'on' : '') }); };
    const tip = `<button class="n-tip" type="button" data-x="ourscan"><svg aria-hidden="true"><use href="#i-scan"/></svg><span><b>${l.length ? 'Dodaj następny' : 'Dodaj pierwszy'}</b><small>Zeskanuj coś, co zawsze ${A.family.length ? 'macie' : 'masz'} w domu.</small></span></button>`;
    if (!l.length) return { n: 0, html: `<section class="n-none2"><h2>Co kupujecie stale?</h2><p>Zapamiętaj mleko, chleb czy jogurt. Potem wystarczy dopisać „mleko”, a gdy zmieni się skład, damy znać.</p></section>${tip}` };
    return { n: l.length, html: `${ch.length ? `<h2 class="n-dept">Zmienił się skład</h2><ul class="n-list">${ch.map(row).join('')}</ul>${rest.length ? '<h2 class="n-dept">Bez zmian</h2>' : ''}` : ''}${rest.length ? `<ul class="n-list">${rest.map(row).join('')}</ul>` : ''}${o.ed ? '' : tip}` };
  };
  act.ourchg = code => act.goto('#/historia/zmiana/' + code);
  act.ouradd = k => { const f = all().find(x => keyOf(x) === k); if (!f) return; const was = JSON.stringify(A.shelves), a = Shelf.addItem(A.shelves, A.shelves.active, { name: word(f), code: f.code || undefined, categories: f.categories, qty: 1, unit: 'szt' }); if (a.error) { A.toast(a.error === 'full' ? 'Ta lista jest pełna.' : 'To już jest na liście.', '<a href="#/polki">Zobacz</a>'); return; } A.shelves = a.state; A.saveShelves(); undo = () => { A.shelves = Shelf.load(JSON.parse(was)); A.saveShelves(); }; redraw(); A.toast('Na liście: ' + word(f), '<button class="toast-btn" type="button" data-x="ourundo">Cofnij</button>', 5000); };

  /* ---------- Co się zmieniło ---------- */
  N.oursChange = code => {
    const f = get(code), p = f && N.prodOf(code), c = f && changed(code), H = 'scr-history', top = t => `<div class="n-top"><button class="n-round" type="button" data-x="up" data-id="#/historia/stale" aria-label="Wróć">${ic(BACK)}</button><div><h1>${esc(t)}</h1>${f ? `<p>${esc([word(f), sub(code)].filter((x, i, l) => i === 0 || x !== l[0]).join(': '))}</p>` : ''}</div></div>`;
    if (!f || !p || !c) { N.screen(H, 'zmiana', `${top('Bez zmian')}<section class="n-none2"><h2>Skład jest taki sam</h2><p>${f ? 'Nie widzimy różnic od dnia, gdy zapamiętaliście ten produkt.' : 'Tego produktu nie ma już wśród stałych.'}</p></section>`, { nav: false }); return; }
    const ppl = N.people({ prod: p, an: analyze(p) }).filter(x => ['no', 'trace', 'soft', 'warn'].includes(x.k)), words = ppl.flatMap(x => x.rs.filter(r => ['no', 'trace', 'soft', 'warn'].includes(r.k) && r.words).map(r => ({ k: r.k, w: r.words })));
    const chip = (t, on) => { const m = on && words.find(x => N.h.hit(t, x.w)); return `<li${m ? ` class="m-${m.k}"` : ''}>${esc(low(t))}</li>`; }, box = (h, l, on) => l.length ? `<section class="n-card"><h2>${h}</h2><ul class="n-diff">${l.slice(0, 14).map(t => chip(t, on)).join('')}${l.length > 14 ? `<li>i ${l.length - 14} inne</li>` : ''}</ul></section>` : '';
    const no = ppl.some(x => ['no', 'trace'].includes(x.k)), day = new Date(f.st).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' }), cat = A.prodCatKey(p), shop = SHOP_CATEGORIES.some(x => x.key === cat);
    const other = shop ? btn('', 'Poszukaj innego', !no, ` data-x="goto" data-id="#/lista/${cat}"`) : '', ok = btn('', 'Rozumiem, zostaje', no, ` data-x="ourkeep" data-id="${esc(code)}"`);
    N.screen(H, 'zmiana', `${top('Zmienił się skład')}${ppl.map(x => `<div class="nt nt-${x.k} nt-wide"><span class="nt-t"><b>${esc(x.name)}</b><span>${esc(x.why)}${['no', 'trace'].includes(x.k) ? ', alergia' : ''}</span></span>${sym(x.k)}</div>`).join('')}
      ${box('Doszło', c.add, true)}${box('Zniknęło', c.del, false)}<p class="n-note">Porównujemy wpis w bazie z dniem ${esc(day)}. To może być nowa receptura albo poprawiony wpis. Sprawdź etykietę.</p>
      ${no ? other + ok : ok + other}<button class="n-link" type="button" data-x="ourdrop" data-id="${esc(code)}">Usuń ze stałych</button>`, { nav: false });
  };
  act.ourkeep = code => { const p = N.prodOf(code), was = all(); if (p) patch(code, base(p)); undo = () => keep(was); N.up('#/historia/stale'); A.toast('Zostaje w stałych.', '<button class="toast-btn" type="button" data-x="ourundo">Cofnij</button>', 5000); };

  /* ---------- Koniec zakupów: o co zapytać ----------
     Tylko produkty zeskanowane, bez alergenu, najwyżej cztery. Odmowę pamiętamy: o to samo pytamy dopiero po trzech kolejnych zakupach tego produktu. */
  N.oursAsk = got => { const no = A.store.get('d-ours-no', {}) || {}; return got.filter(i => i.code && !get(i.code)).map(i => ({ code: i.code, p: N.prodOf(i.code), n: bought(i.code) })).filter(x => x.p && x.p.kind === 'food' && !['no', 'trace', 'soft'].includes(N.brief(x.p).k) && !(no[x.code] && x.n < no[x.code] + 3)).sort((a, b) => b.n - a.n).slice(0, 4).reduce((l, x) => l.concat({ code: x.code, w: fresh1(x.p, all().map(word).concat(l.map(y => y.w))), s: full(x.p), on: x.n >= 2 }), []); };
  N.oursAnswer = l => { const no = A.store.get('d-ours-no', {}) || {}; l.forEach(x => { if (x.on) { const p = N.prodOf(x.code); if (p) add(p, x.w); delete no[x.code]; } else no[x.code] = bought(x.code); }); const k = Object.keys(no); if (k.length > 150) k.slice(0, k.length - 150).forEach(c => delete no[c]); A.store.set('d-ours-no', no); return l.filter(x => x.on).length; };
})();
