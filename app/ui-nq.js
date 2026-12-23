/* Lupka – nowy wygląd (4.0): Szukaj, najlepsze w dziale i porównanie. Działa tylko z włączonym nowym wyglądem.
   Kolejność wszędzie ta sama: najpierw to, co wszyscy mogą zjeść, potem wyższa ocena składu. Stan i słowa z N.brief (jak odpowiedź po skanie). */
'use strict';
(() => {
  const A = App, N = A.N; if (!N.on) return;
  const esc = A.esc, { and, low, cap, uniq, sym, shape, ic, btn, rbtn, pic, foot2, BACK, X, GO, PLUS, CHECK, still, noRules } = N.h, act = N.act;
  const LENS = 'M11 5a6 6 0 1 0 0 12a6 6 0 1 0 0-12zM20 20l-4.600-4.600';

  /* ---------- Ocena i kolejność ---------- */
  const TIER = { ask: 0, yes: 0, mid: 0, plain: 0, na: 0, soft: 1, warn: 1, unk: 2, trace: 3, no: 4 };
  N.rate = list => list.map(p => { const pr = A.withDetail ? A.withDetail(p) : p, an = analyze(pr); return { pr, an, b: N.brief(pr, an) }; });
  const order = (a, b) => TIER[a.b.k] - TIER[b.b.k] || (b.an.score ?? -1) - (a.an.score ?? -1);
  const fine = x => TIER[x.b.k] === 0;
  /* W bazie do działu trafiają też inne rzeczy (mus jabłkowy w „Musli”). Gdy nazwa wskazuje inny dział, produkt schodzi niżej, żeby nie był „naszym wyborem”. */
  const off = (p, cat) => { const g = A.guessCategory(p.name), grp = k => (SHOP_CATEGORIES.find(c => c.key === k) || {}).group; return g === cat ? 0 : !g ? 15 : grp(g) === grp(cat) ? 10 : 40; };
  const inDept = cat => (a, b) => TIER[a.b.k] - TIER[b.b.k] || ((b.an.score ?? -1) - off(b.pr, cat)) - ((a.an.score ?? -1) - off(a.pr, cat));
  const allergic = () => uniq(A.activeRows().flatMap(r => N.h.allergyItems(cleanProfile(r.p)).map(o => o.own ? '„' + o.gen + '”' : o.gen)));
  const UP = `<button class="n-round" type="button" data-x="up" data-id="#/szukaj" aria-label="Wróć">${ic(BACK)}</button>`;
  let pool = []; // produkty z ostatnio pokazanych list, do „na listę”
  const onList = c => Shelf.hasCode(A.shelves, c);
  /* Pod nazwą: powód, gdy jest o czym mówić; inaczej marka (po niej poznajesz produkt na półce). */
  const brand = p => { const b = String(p.brand || '').split(',')[0].trim(); return !b || fold(p.name || '').includes(fold(b)) ? '' : b; };
  const row = (x, o = {}) => { const p = x.pr, on = onList(p.code), say = !fine(x);
    return N.row({ id: p.code, key: 'p' + p.code, x: 'see', prod: p, name: p.name || 'Produkt bez nazwy', b: x.b, sub: [say && x.b.k !== 'unk' ? x.b.t : '', !say || x.b.k === 'unk' ? brand(p) : '', say && x.b.k === 'unk' ? x.b.t : '', say ? '' : N.qty(p.quantity)].filter(Boolean).join(', '), label: `${p.name}. ${x.b.t}`,
      right: o.right != null ? o.right : N.rowBtn('tolist', p.code, on ? CHECK : PLUS, on ? 'Już na liście' : 'Na listę: ' + p.name, on ? 'on' : '') }); };
  act.see = code => A.go('#/p/' + code);
  let last = null;
  act.tolist = (code, el) => {
    const x = pool.find(y => y.pr.code === code); if (!x || onList(code)) { A.toast('To już jest na liście.', '<a href="#/polki">Zobacz</a>'); return; }
    last = JSON.stringify(A.shelves); const r = Shelf.addItem(A.shelves, A.shelves.active, { name: x.pr.name, code, categories: x.pr.categories, qty: 1, unit: 'szt' }); if (r.error) { A.toast('Ta lista jest pełna.'); return; }
    A.shelves = r.state; A.saveShelves(); A.rememberAdded(x.pr, null); A.track('n-na-liste');
    document.querySelectorAll(`[data-x=tolist][data-id="${code}"]`).forEach(b => { b.classList.add('on'); b.innerHTML = b.classList.contains('nr-act') ? ic(CHECK) : 'Na liście'; b.setAttribute('aria-label', 'Już na liście'); });
    A.toast('Na liście: ' + x.pr.name, '<button class="toast-btn" type="button" data-x="untolist">Cofnij</button>', 5000);
  };
  act.untolist = () => { if (!last) return; A.shelves = Shelf.load(JSON.parse(last)); last = null; A.saveShelves(); A.$('toast').hidden = true; A.render(); };
  const wait = n => `<ul class="n-list" aria-hidden="true">${Array.from({ length: n }, () => '<li class="nr n-sk"><span class="nr-pic"></span><i></i></li>').join('')}</ul>`;

  /* ---------- Szukaj ---------- */
  const TILE = { dairy: 'mleko', breakfast: 'pieczywo', meat: 'wedliny', pantry: 'makaron', ready: 'zupy', fresh: 'warzywa', snacks: 'ciastka', drinks: 'soki' };
  let q = '', tok = 0, tmr = null, res = null;
  const find = () => `<form class="n-find" id="nFindF" role="search" novalidate>${ic(LENS)}<input id="nFind" type="search" maxlength="60" autocomplete="off" enterkeyhint="search" value="${esc(q)}" placeholder="Nazwa produktu" aria-label="Szukaj produktu po nazwie, marce albo kodzie">${q ? `<button class="n-round" type="button" data-x="fclear" aria-label="Wyczyść">${ic(X)}</button>` : ''}</form>`;
  function drawFind() {
    if (A.current.screen !== 'search') return;
    const rec = A.srch.recent(); let body = '';
    if (!q.trim()) body = `${rec.length ? `<div class="n-quick" role="group" aria-label="Ostatnio szukane">${rec.map(x => `<button type="button" data-x="again" data-id="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}
      <h2 class="n-h2">Najlepsze ${A.family.length ? 'dla Was' : 'dla Ciebie'}</h2><div class="n-grid">${SHOP_GROUPS.map(g => `<button type="button" data-x="goto" data-id="#/lista/${SHOP_CATEGORIES.find(c => c.group === g.key).key}"><img src="img/n/${TILE[g.key]}.webp" alt=""><b>${esc(g.label)}</b></button>`).join('')}<button type="button" data-x="goto" data-id="#/porownaj"><span class="n-vs" aria-hidden="true"><img src="img/n/dzemy.webp" alt=""><img src="img/n/slodycze.webp" alt=""></span><b>Porównaj dwa produkty</b></button></div>`;
    else if (res && res.code) body = res.bad ? `<p class="n-lead" role="status">${esc(res.bad)}</p>` : `<ul class="n-list"><li class="nr"><button class="nr-main" type="button" data-x="see" data-id="${esc(res.code)}"><span class="nr-pic"><svg><use href="#i-scan"/></svg></span><span class="nr-t"><b>Kod ${esc(res.code)}</b><small>sprawdź produkt</small></span></button></li></ul>`;
    else if (res) {
      const l = res.list, cats = A.srch.catHits(q);
      pool = l.concat(pool).slice(0, 200);
      body = (cats.length ? `<div class="n-quick">${cats.map(c => `<button type="button" data-x="goto" data-id="#/lista/${esc(c.key)}">Dział: ${esc(c.label)}</button>`).join('')}</div>` : '')
        + (l.length ? `<p class="n-note" role="status">${res.state === 'local' ? 'Z Twojego telefonu. Szukam dalej…' : l.some(fine) ? `${l.length > 20 ? 'Pierwsze 20 produktów' : l.length + ' ' + plural(l.length, 'produkt', 'produkty', 'produktów')}, najlepsze ${A.family.length ? 'dla Was' : 'dla Ciebie'} na górze` : 'Nie mamy nic pewnego. Produkt z półki zeskanuj, sprawdzimy dokładnie.'}</p><ul class="n-list">${l.slice(0, 20).map(x => row(x)).join('')}</ul>`
          : res.state === 'done' ? `<section class="n-none2"><h2>Nie znamy „${esc(q)}”</h2><p>Może w bazie nazywa się inaczej. Z kodem szukamy dokładnie.</p>${btn('scan', 'Zeskanuj kod')}${btn('', 'Dopisz do listy bez sprawdzania', true, ' data-x="addword"')}</section>`
          : res.state === 'error' ? `<section class="n-none2"><h2>Brak połączenia</h2><p>Nie udało się przeszukać bazy. Sprawdź internet.</p>${btn('', 'Spróbuj ponownie', false, ' data-x="fagain"')}</section>` : wait(5));
    } else body = wait(5);
    N.screen('scr-search', 'find' + (q.trim() ? '|q' : ''), `<h1>Szukaj</h1>${find()}${body}`);
  }
  async function run() {
    const my = ++tok, w = q.trim(), code = A.srch.asCode(w); if (!w) { res = null; drawFind(); return; }
    if (code) { res = { code, bad: A.codeProblem(code) }; drawFind(); return; }
    if (A.srch.key(w).length < 2) { res = { list: [], state: 'wait' }; drawFind(); return; }
    const mine = N.rate(A.srch.localHits(w)).sort(order); res = { list: mine, state: mine.length ? 'local' : 'wait' }; drawFind();
    try {
      const l = await A.srch.remote(w); if (my !== tok) return; if (l.length) await A.loadDetails(l.slice(0, 40).map(p => p.code)).catch(() => false); if (my !== tok) return;
      const seen = new Set(l.map(p => p.code)); res = { list: N.rate(A.searchRelevant(l.concat(A.srch.localHits(w).filter(p => !seen.has(p.code))), w)).sort(order), state: 'done' }; if (res.list.length) A.srch.addRecent(w); A.track('szukaj');
    } catch (e) { if (my !== tok) return; res = { list: mine, state: mine.length ? 'done' : 'error' }; }
    drawFind();
  }
  const setQ = v => { q = v; history.replaceState(history.state, '', v.trim() ? '#/szukaj/' + encodeURIComponent(v.trim()) : '#/szukaj'); A.current.arg = v.trim() || null; };
  document.addEventListener('input', e => { if (e.target.id !== 'nFind') return; const was = !!q; setQ(e.target.value); clearTimeout(tmr); if (!q.trim()) { tok++; res = null; drawFind(); } else { if (!was) { res = null; drawFind(); } tmr = setTimeout(run, 320); } const f = A.$('nFind'); if (f && document.activeElement !== f) f.focus(); });
  document.addEventListener('submit', e => { if (e.target.id !== 'nFindF') return; e.preventDefault(); clearTimeout(tmr); A.$('nFind').blur(); const c = A.srch.asCode(q); if (c && !A.codeProblem(c)) { A.go('#/p/' + c); return; } run(); });
  act.fclear = () => { setQ(''); tok++; res = null; drawFind(); const f = A.$('nFind'); if (f) f.focus(); };
  act.again = v => { setQ(v); run(); }; act.fagain = () => { res = null; run(); };
  act.addword = () => { const r = Shelf.addItem(A.shelves, A.shelves.active, { name: q }); if (!r.error) { A.shelves = r.state; A.saveShelves(); } A.toast(r.error === 'duplicate' ? 'To już jest na liście.' : `Na liście: ${q}`, '<a href="#/polki">Zobacz</a>'); };
  A.route('search', arg => { const v = typeof arg === 'string' ? arg : ''; if (v !== q.trim() || (v && !res)) { q = v; res = null; if (v) { drawFind(); run(); } else drawFind(); } else { if (res && res.list) res.list = N.rate(res.list.map(x => x.pr)).sort(order); drawFind(); } });

  /* ---------- Najlepsze w dziale ---------- */
  let ltok = 0, more = false, only = null;
  A.route('list', cat => {
    const c = SHOP_CATEGORIES.find(x => x.key === cat); if (!c) { A.go('#/szukaj'); return; }
    more = false; const my = ++ltok, st = A.myStores(); if (only && !st.includes(only)) only = null;
    drawList(c, null); A.track('kategoria-' + cat.replace(/^en:/, ''));
    A.listData(cat).then(d => { if (my === ltok && A.current.screen === 'list') drawList(c, d); }).catch(e => { if (my === ltok && A.current.screen === 'list') drawList(c, { error: (e && e.kind) || 'network' }); });
  });
  let shown = null;
  function drawList(c, d) {
    shown = { c, d }; const g = SHOP_GROUPS.find(x => x.key === c.group), sibs = SHOP_CATEGORIES.filter(x => x.group === c.group), al = allergic(), st = A.myStores();
    let body;
    if (!d) body = wait(6);
    else if (d.error) body = `<section class="n-none2"><h2>${esc(A.ERR_TEXT[d.error][0])}</h2><p>${esc(A.ERR_TEXT[d.error][1])}</p>${btn('', 'Spróbuj ponownie', false, ' data-x="lagain"')}</section>`;
    else {
      const all = N.rate(d.list.filter(p => p.name)).filter(x => x.an.score != null && x.an.parts.length >= 2), inSt = only ? all.filter(x => A.storeOf(x.pr, only)) : all;
      const by = inDept(c.key), good = inSt.filter(fine).sort(by), names = new Set(), uniqd = good.filter(x => { const k = fold(x.pr.name + '|' + (x.pr.brand || '')); return !names.has(k) && names.add(k); });
      const l = uniqd.length ? uniqd : inSt.filter(x => x.b.k !== 'no').sort(by).slice(0, 5); pool = l.concat(pool).slice(0, 200);
      const cnt = {}; if (!l.length) inSt.forEach(x => { const t = x.b.t.includes(': ') ? x.b.t.split(': ').pop().split(' ')[0] : ''; if (t) cnt[t] = (cnt[t] || 0) + 1; }); const why = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
      const top = uniqd[0], rest = uniqd.length ? l.slice(1) : l, lim = more ? 40 : rest.length < 11 ? 11 : 7;
      body = `${top ? bigRow(top) : `<section class="n-none2"><h2>${only ? 'W tym sklepie nic nie znaleźliśmy' : 'Nic nie znaleźliśmy'}</h2><p>${inSt.length ? `Sprawdziliśmy ${inSt.length} ${plural(inSt.length, 'produkt', 'produkty', 'produktów')}. ${l.length ? 'Niżej są najbliższe, z powodem.' : 'Żaden nie pasuje.' + (why ? ` Najczęstszy powód: ${esc(why)}.` : '')}` : only ? 'Baza rzadko wie, w którym sklepie jest produkt. Wybierz „Każdy sklep”.' : 'W tym dziale baza nie ma jeszcze produktów ze składem.'}</p></section>`}
        ${al.length && top ? `<p class="n-note">W ich składzie nie widać: ${esc(N.h.few(al, 4))}. Przed zakupem sprawdź etykietę.</p>` : ''}
        ${rest.length ? `<ul class="n-list">${rest.slice(0, lim).map(x => row(x)).join('')}</ul>` : ''}${rest.length > lim ? `<button class="n-link n-morealt" type="button" data-x="lmore">Pokaż jeszcze ${Math.min(33, rest.length - lim)}</button>` : ''}
        ${top && inSt.length < d.list.length ? `<p class="n-note">Sprawdziliśmy ${inSt.length} z ${d.list.length} produktów w bazie. O reszcie za mało wiemy.</p>` : ''}`;
    }
    N.screen('scr-list', 'list|' + c.key, `<div class="n-top">${UP}<div><h1>${esc(c.label)}</h1><p>najlepsze ${A.family.length ? 'dla Was' : 'dla Ciebie'}</p></div></div>
      <div class="n-quick n-tabs1" role="group" aria-label="${esc(g.label)}">${sibs.map(x => `<button type="button" data-x="lcat" data-id="${x.key}" aria-pressed="${x.key === c.key}">${esc(x.label)}</button>`).join('')}</div>
      ${st.length ? `<div class="n-quick" role="group" aria-label="Sklep"><button type="button" data-x="lstore" data-id="" aria-pressed="${!only}">Każdy sklep</button>${st.map(k => `<button type="button" data-x="lstore" data-id="${esc(k)}" aria-pressed="${only === k}">${esc(A.storeLabel(k))}</button>`).join('')}</div>` : ''}${body}`);
    const on = document.querySelector('.n-tabs1 [aria-pressed=true]'); if (on) { const b = on.getBoundingClientRect(), w = on.parentElement; w.scrollBy({ left: b.left - (innerWidth - b.width) / 2, behavior: still() ? 'auto' : 'smooth' }); }
  }
  /* Pierwszy na liście = nasz wybór: większy, z oceną i przyciskiem. */
  function bigRow(x) { const p = x.pr, on = onList(p.code), s = x.b.k === 'plain' ? '' : sym(x.b.k, x.b.seen);
    return `<section class="n-card n-best nr-${x.b.k}${x.b.seen ? ' seen' : ''}"><button class="n-bestm" type="button" data-x="see" data-id="${esc(p.code)}"><span class="n-bpic">${pic(p)}${s}</span><span><small>${A.family.length ? 'Nasz' : 'Twój'} wybór</small><b>${esc(N.nm(p.name))}</b><span>${esc([brand(p), N.qty(p.quantity)].filter(Boolean).join(', '))}</span>${A.profile.noScores ? '' : `<span>ocena składu <b class="n-sc">${x.an.score}</b> na 100</span>`}</span></button>
      <button class="n-btn${on ? ' on' : ''}" type="button" data-x="tolist" data-id="${esc(p.code)}">${on ? 'Na liście' : 'Na listę'}</button></section>`; }
  act.lcat = k => { history.replaceState(history.state, '', '#/lista/' + k); A.render(); };
  act.lstore = k => { only = k || null; more = false; if (shown) drawList(shown.c, shown.d); };
  act.lmore = () => { more = true; drawList(shown.c, shown.d); }; act.lagain = () => A.render();

  /* ---------- Porównanie ----------
     4.0.3: jedna kolumna = jeden produkt, od zdjęcia w dół. W każdym wierszu ta sama cecha dla wszystkich produktów, nigdy „sól?” obok „błonnik?”.
     Najpierw osoby z wykluczeniami, potem liczby na 100 g. „Mniej” (albo „więcej”) tylko, gdy różnica coś znaczy: 0,9 i 0,2 g to po prostu mało. */
  const short = n => { const w = N.nm(n || 'Produkt').split(/\s+/); let s = w[0]; for (let i = 1; i < w.length && (s + ' ' + w[i]).length <= 20; i++) s += ' ' + w[i]; return s.replace(/\s+(z|i|w|na|do|o|bez)$/i, ''); };
  const NUM = { sugar: ['Cukier', 'cukru', 'sugars'], satfat: ['Tłuszcz nasycony', 'tłuszczu nasyconego', 'sat'], salt: ['Sól', 'soli', 'salt'], kcal: ['Kalorie', 'kalorii', 'kcal'], carbs: ['Węglowodany', 'węglowodanów', 'carbs'], fiber: ['Błonnik', 'błonnika', 'fiber'], protein: ['Białko', 'białka', 'proteins'] };
  const LV = { high: 'dużo', mid: 'średnio', low: 'mało' }, num1 = v => String(v < 1 ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10).replace('.', ',');
  /* Wykluczenia jednej osoby w jednym produkcie: nazwa tego, o co chodzi, i co o tym wiemy. */
  function exCell(x, p, me) {
    const rs = p ? p.rs.filter(r => !r.watch && r.t !== 'Skład') : []; if (!rs.length) return null;
    const t = rs[0], same = rs.filter(r => r.k === t.k && !!r.al === !!t.al), nm = N.h.few(uniq(same.map(r => r.t)).map((v, i) => i ? low(v) : v), 2), one = same.length === 1;
    if (t.k === 'no') return { k: 'no', b: nm, s: one && low(t.why) !== low(t.t) ? t.why : 'jest w składzie' };
    if (t.k === 'trace') return { k: 'trace', b: nm, s: 'możliwe ślady' };
    if (t.k === 'unk') return { k: 'unk', b: nm + '?', s: x.b.t === 'nie znamy składu' ? 'nie znamy składu' : 'nie wiemy' };
    if (t.k === 'ask') return { k: 'ask', b: 'Nie widać ' + N.h.few(uniq(same.map(r => r.gen)), 2), s: x.b.seen ? 'etykieta sprawdzona' : 'sprawdź etykietę' };
    return { k: t.k, b: cap(and(uniq(same.map(r => r.why)).slice(0, 2))), s: t.k === 'soft' ? (me ? 'tego nie chcesz' : 'tego nie chce') : '' };
  }
  const exHtml = c => c ? `<span class="nc nr-${c.k}">${sym(c.k)}<span><b>${esc(c.b)}</b>${c.s ? `<small>${esc(c.s)}</small>` : ''}</span></span>` : '<span class="nc nr-plain"><span>nie dotyczy</span></span>';
  /* Kto wygrywa w wierszu: numer kolumny albo -1, gdy różnica jest za mała albo czegoś nie wiemy. */
  function winner(vals, lv, more) {
    if (vals.some(v => v == null)) return -1; const s = vals.map((v, i) => ({ v, i })).sort((a, b) => more ? b.v - a.v : a.v - b.v), hi = Math.max(s[0].v, s[1].v), lo = Math.min(s[0].v, s[1].v);
    if (!more && lv.every(x => x === 'low')) return -1; if (more && lv[s[0].i] === 'low') return -1; return hi >= lo * 1.33 && hi - lo > 0.1 ? s[0].i : -1;
  }
  function drawCmp() {
    const l = A.cmp.map(x => { const an = analyze(x.p); return { pr: x.p, an, b: N.brief(x.p, an) }; }), n = l.length;
    const top = (h, s) => `<div class="n-top">${UP}<div><h1>${esc(h)}</h1>${s ? `<p>${esc(s)}</p>` : ''}</div></div>`;
    const card = x => `<div class="n-cmpc nr-${x.b.k}"><button type="button" data-x="see" data-id="${esc(x.pr.code)}">${pic(x.pr)}<b>${esc(short(x.pr.name))}</b></button><button class="n-round" type="button" data-x="cmpdel" data-id="${esc(x.pr.code)}" aria-label="Usuń z porównania: ${esc(x.pr.name)}">${ic(X)}</button></div>`;
    const addc = `<button class="n-cmpadd" type="button" data-x="cmpscan"><svg aria-hidden="true"><use href="#i-scan"/></svg><b>${n ? 'Zeskanuj drugi' : 'Zeskanuj pierwszy'}</b></button>`;
    if (n < 2) {
      const cache = A.store.get('cache', {}) || {}, key = n ? A.prodCatKey(l[0].pr) : '', h = (A.store.get('history', []) || []).map(x => cache[x.code] && cache[x.code].p).filter(p => p && p.kind !== 'cosmetic' && !A.inCmp(p.code));
      const near = h.filter(p => key && A.prodCatKey(p) === key), pick = N.rate((near.length ? near : h).slice(0, 5)).sort(order); pool = pick.concat(pool);
      N.screen('scr-compare', 'cmp', `${top('Porównaj', n ? 'z czym?' : 'dwa albo trzy produkty')}<div class="n-cmps">${n ? card(l[0]) : ''}${addc}</div>${pick.length ? `<h2 class="n-h2">${near.length ? 'Podobne z ostatnich' : 'Z ostatnio sprawdzonych'}</h2><ul class="n-list">${pick.map(x => row(x, { right: N.rowBtn('cmpadd', x.pr.code, PLUS, 'Porównaj: ' + x.pr.name) })).join('')}</ul>` : ''}<div class="n-foot">${foot2('')}</div>`, { nav: false, cls: 'n-plain' }); return;
    }
    const s = l.map((x, i) => ({ x, i })).sort((a, b) => order(a.x, b.x)), a = s[0].x, z = s[1].x, dt = TIER[z.b.k] - TIER[a.b.k], ds = (a.an.score ?? 0) - (z.an.score ?? 0), none = a.b.k === 'no', close = !none && dt === 0 && ds < 10;
    const rowsP = A.activeRows(), many = rowsP.length > 1, ppl = l.map(x => N.people({ prod: x.pr, an: x.an }));
    const ex = rowsP.map(r => ({ t: r.id === 'me' ? (many ? A.userName() || 'Ty' : 'Dla Ciebie') : r.name, c: ppl.map((p, i) => exCell(l[i], p.find(y => y.id === r.id), r.id === 'me')) }))
      .filter(r => r.c.some(Boolean) && !(r.c.every(c => c && c.k === 'yes') && uniq(r.c.map(c => c.b)).length === 1));
    const cares = k => rowsP.filter(r => cleanProfile(r.p).watch.includes(k)).map(r => r.id === 'me' ? A.userName() || 'Ty' : r.name), per = l.some(x => x.pr.drink) ? '100 ml' : '100 g', flat = [];
    const nums = A.profile.noScores ? [] : Object.keys(NUM).map(k => {
      const who = cares(k); if (!who.length && !['sugar', 'satfat', 'salt'].includes(k)) return null;
      const v = l.map(x => (x.pr.nutriments || {})[NUM[k][2]]), wi = l.map(x => watchInsights(x.pr, x.an, [k])[0] || {}), lv = wi.map(w => w.level), more = k === 'fiber' || k === 'protein';
      if (v.every(y => y == null) || (!who.length && v.some(y => y == null))) return null;
      if (!who.length && lv.every(y => y === 'low') && !wi.some(w => w.good)) { flat.push(NUM[k][1]); return null; }
      return { k, t: NUM[k][0], g: NUM[k][1], who, v, lv, more, good: wi.map(w => w.good), win: wi.some(w => w.good) ? -1 : winner(v, lv, more), max: Math.max(...v.filter(y => y != null)) };
    }).filter(Boolean).sort((p, q) => (q.who.length > 0) - (p.who.length > 0) || (q.win >= 0) - (p.win >= 0));
    const OTH = [['processing', 'Przetworzenie'], ['palm', 'Olej palmowy'], ['sweeteners', 'Słodziki'], ['caffeine', 'Kofeina']];
    const oth = A.profile.noScores ? [] : OTH.map(([k, t]) => ({ k, t, who: cares(k) })).filter(r => r.who.length).map(r => ({ ...r, c: ppl.map(p => { const y = p.flatMap(q => q.rs).find(q => q.watch === r.k); return y && { k: y.k, b: cap(y.k === 'unk' ? 'nie wiemy' : y.why) }; }) })).filter(r => r.c.some(Boolean) && uniq(r.c.map(c => c && c.b)).length > 1);
    // Odpowiedź: „Lepszy” tylko wtedy, gdy o tym produkcie wiemy dość. Przy nieznanym alergenie mówimy, co odpada i co trzeba sprawdzić.
    const ai = l.indexOf(a), risky = x => x.b.k === 'no' || (x.b.al && (x.b.k === 'unk' || x.b.k === 'trace')), wins = nums.filter(r => r.win === ai), lose = nums.filter(r => r.win >= 0 && r.win !== ai);
    const less = rs => { const m = rs.filter(r => !r.more).map(r => r.g), w = rs.filter(r => r.more).map(r => r.g); return and([m.length ? 'mniej ' + and(m.slice(0, 2)) : '', w.length ? 'więcej ' + and(w.slice(0, 2)) : ''].filter(Boolean)); };
    const out = l.filter(x => x.b.k === 'no'), check = !none && risky(a), best2 = none || close || check ? null : a, say = x => `${short(x.pr.name)}: ${x.b.t}.`;
    const h = none ? 'Żaden nie pasuje' : check ? (out.length ? (out.length > 1 ? 'Odpadają dwa' : 'Odpada: ' + short(out[0].pr.name)) : 'Sprawdź etykiety') : close ? 'Podobne' : 'Lepszy: ' + short(a.pr.name);
    const why = none ? cap(a.b.t) + '.' : check ? (out.length ? cap(out[0].b.t) + '. ' + say(a) : l.map(say).join(' ')) : close ? (wins.length || lose.length ? cap(short(a.pr.name)) + ': ' + (wins.length ? less(wins) : less(lose.map(r => ({ ...r, more: !r.more })))) + '.' : 'Wybierz, co bardziej lubicie.')
      : (dt > 0 ? (z.b.k === 'no' ? `${short(z.pr.name)} odpada, ${z.b.t.split(': ')[0]}.` : say(z)) : wins.length ? cap(less(wins)) + (lose.length ? `, ale ${less(lose.map(r => ({ ...r, more: !r.more })))}` : '') + '.' : `Ocena składu ${a.an.score} i ${z.an.score} na 100.`) + (a.b.k === 'ask' && !a.b.seen ? ' Sprawdź etykietę.' : '');
    const head = x => { const c = x.pr.code, on = onList(c), t = short(x.pr.name); return `<div class="n-vsh"><button class="n-round" type="button" data-x="cmpdel" data-id="${esc(c)}" aria-label="Usuń z porównania: ${esc(x.pr.name)}">${ic(X)}</button>${pic(x.pr)}${x === best2 ? '<em>Lepszy</em>' : ''}<b>${esc(t)}</b>${x.b.k === 'no' ? `<span class="n-vsno">${esc(cap(x.b.t.split(': ')[0]))}</span>` : `<button class="n-btn${x === best2 ? '' : ' sec'}" type="button" data-x="cmptake" data-id="${esc(c)}"${on ? ' disabled' : ''} aria-label="${on ? 'Już na liście' : 'Na listę'}: ${esc(x.pr.name)}">${on ? 'Na liście' : 'Na listę'}</button>`}</div>`; };
    const line = (t, who, cells, x) => `<h2><span>${esc(t)}</span>${x || (who && who.length && many) ? `<small>${[x, who && who.length && many ? who.length === 1 ? (who[0] === 'Ty' ? 'pilnujesz' : 'pilnuje ' + esc(who[0])) : 'pilnują: ' + esc(and(who)) : ''].filter(Boolean).join(', ')}</small>` : ''}</h2><div class="n-vsr">${cells.join('')}</div>`;
    const unit = r => r.k === 'kcal' ? '\u00a0kcal' : '\u00a0g';
    const numCell = (r, i) => { const v = r.v[i], k = v == null ? 'unk' : 'plain', w = r.win === i; return `<span class="n-vsn nr-${k}${w ? ' win' : ''}"${v == null ? '' : ` style="--w:${r.max ? Math.max(3, Math.round(v / r.max * 100)) : 3}%"`}>${v == null ? '<b>nie wiemy</b>' : `<b>${r.k === 'kcal' ? Math.round(v) : num1(v)}${unit(r)}</b><small>${w ? `<em>${r.more ? 'więcej' : 'mniej'}</em>` : r.good[i] ? 'dobry rodzaj' : LV[r.lv[i]] || ''}</small><i></i>`}</span>`; };
    const sc = A.profile.noScores || l.every(x => x.an.score == null) ? '' : line('Ocena składu', null, l.map(x => `<span class="n-vsn"><b>${x.an.score == null ? 'nie wiemy' : x.an.score}</b>${x.an.score == null ? '' : '<small>na 100</small>'}</span>`));
    N.screen('scr-compare', 'cmp', `${top(h, why)}<section class="n-vs c${n}" aria-label="Porównanie"><div class="n-vsbg" aria-hidden="true">${l.map(() => '<i></i>').join('')}</div>
      <div class="n-vsr">${l.map(head).join('')}</div>${ex.map(r => line(r.t, null, r.c.map(exHtml))).join('')}
      ${nums.map((r, j) => line(r.t, r.who, l.map((x, i) => numCell(r, i)), j ? '' : 'w ' + per)).join('')}${oth.map(r => line(r.t, r.who, r.c.map(exHtml))).join('')}${sc}
      <div class="n-vsr">${l.map(x => `<button class="n-link" type="button" data-x="see" data-id="${esc(x.pr.code)}" aria-label="Szczegóły: ${esc(x.pr.name)}">Szczegóły</button>`).join('')}</div></section>
      ${flat.length ? `<p class="n-note">${n > 2 ? 'We wszystkich' : 'W obu'} mało ${esc(and(flat))}.</p>` : ''}
      ${n < 3 ? `<button class="n-link" type="button" data-x="cmpscan">Dodaj trzeci produkt</button>` : ''}<div class="n-foot">${foot2('')}</div>`, { nav: false, cls: 'n-plain' });
    pool = l.concat(pool);
  }
  A.route('compare', drawCmp); A.cmpRender = () => { if (A.current.screen === 'compare') drawCmp(); };
  act.cmpdel = c => { A.cmpRemove(c); drawCmp(); if (!still()) document.querySelectorAll('#scr-compare :is(.n-vs,.n-cmps)').forEach(x => x.animate([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: N.h.EASE })); }; act.cmpscan = () => { A.cmpWaiting = Date.now(); A.openScanner(); };
  act.cmpadd = c => { const x = pool.find(y => y.pr.code === c); if (x) { A.cmpAdd(x.pr); window.scrollTo({ top: 0 }); drawCmp(); } };
  act.cmptake = c => { act.tolist(c); drawCmp(); };
  N.compareWith = p => { A.cmpClear(); A.cmpAdd(p); A.go('#/porownaj'); };
})();
