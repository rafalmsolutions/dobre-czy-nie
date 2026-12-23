/* Lupka – nowy wygląd (4.0): Zakupy. Działa tylko z włączonym nowym wyglądem (ui-n.js).
   Jedna lista na dom i sklep: dopisywanie na górze, odhaczanie z prawej. Stan produktu liczy ten sam kod co odpowiedź po skanie (N.people),
   więc lista i odpowiedź nigdy się nie różnią. Dane list i podpowiedzi: shelf.js i ui-shelves.js, bez zmian w zapisie. */
'use strict';
(() => {
  const A = App, N = A.N; if (!N.on) return;
  const esc = A.esc, { and, low, cap, uniq, sym, shape, ic, btn, rbtn, pic, BACK, X, GO, EASE, FADE, still, noRules } = N.h;
  const PLUS = 'M12 5v14M5 12h14', MINUS = 'M5 12h14', CHECK = 'M5 12.500l4.500 4.500L19 7.500', DOWN = 'M6 9l6 6 6-6', MIC = 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21', HEART = 'M12 20s-7-4.400-7-10a4 4 0 0 1 7-2.600A4 4 0 0 1 19 10c0 5.600-7 10-7 10z';
  Object.assign(N.h, { PLUS, MINUS, CHECK, DOWN, HEART });

  /* ---------- Kliknięcia: data-x="nazwa" data-id="…" ---------- */
  const act = N.act = N.act || {};
  document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-x]'); if (!el || el.disabled) return; const f = act[el.dataset.x]; if (f) f(el.dataset.id, el, e); });
  act.goto = h => N.sheetEnd(() => A.go(h));
  act.shut = () => N.sheetEnd();
  N.sheetTop = (t, sub) => `<header class="n-shtop"><div><h2>${esc(t)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div><button class="n-round" type="button" data-x="shut" aria-label="Zamknij">${ic(X)}</button></header>`;

  /* ---------- Jedno zdanie o produkcie ----------
     To samo, co na odpowiedzi po skanie, tylko krócej. k: stan (no, trace, unk, soft, warn, ask, mid, yes, plain), t: słowa. */
  N.act.up = to => N.up(to);
  /* Ten sam produkt, te same osoby i te same sprawdzone etykiety = ta sama odpowiedź: przy długiej liście nie liczymy jej od nowa przy każdym stuknięciu. */
  const memo = new WeakMap(); let key = null;
  const state = () => { if (key == null) { key = JSON.stringify([A.activeRows().map(r => [r.id, r.name, r.p]), A.userName(), A.store.get('d-labels', 0), new Date().toDateString()]); Promise.resolve().then(() => { key = null; }); } return key; };
  N.brief = (prod, an, snapshot) => {
    if (snapshot) return brief0(prod, an, snapshot);
    const k = state(), m = memo.get(prod); if (m && m.k === k && m.i === prod.ingredients && m.n === prod.nutriments) return m.r; const r = brief0(prod, an, snapshot); memo.set(prod, { k, r, i: prod.ingredients, n: prod.nutriments }); return r;
  };
  const brief0 = (prod, an, snapshot) => {
    an = an || analyze(prod); const cur = { prod, an, snapshot }, ppl = N.people(cur), solo = A.activeRows().length === 1 || noRules(prod); if (!ppl.length) return { k: 'plain', t: '' };
    const W = { no: 0, trace: 1, unk: 2, soft: 3, warn: 4, ask: 5, na: 5.5, mid: 6, yes: 7 }, w = x => x.k === 'unk' && !x.al ? 4.5 : W[x.k];
    const l = ppl.slice().sort((a, b) => w(a) - w(b)), top = l[0], k = top.k, same = l.filter(x => x.k === k && !!x.al === !!top.al), one = same.length === 1, nm = x => x.me ? 'Ty' : x.name, who = solo ? '' : one ? nm(top) + ': ' : '';
    const gen = r => uniq(same.flatMap(x => x.rs.filter(y => y.k === r).map(y => y.gen || low(y.t))));
    const has = String(prod.ingredients || '').trim() || prod.ingOk;
    let t = '', seen = false;
    if (k === 'no') t = low(A.notFor(solo ? ['Ty'] : same.length > 2 ? [same.length + ' osób'] : same.map(nm)).slice(0, 1)) + A.notFor(solo ? ['Ty'] : same.length > 2 ? [same.length + ' osób'] : same.map(nm)).slice(1) + (one ? ': ' + low(top.why) : '');
    else if (k === 'trace') t = who + 'ślady ' + and(gen('trace').slice(0, 2));
    else if (k === 'unk') t = !has ? 'nie znamy składu' : who + 'nie wiemy' + (one ? ', ' + top.why : '');
    else if (k === 'soft') t = solo ? top.why : one && !top.me ? top.name + ' tego nie je' : one ? 'tego nie jesz' : and(same.map(nm)) + ': nie jedzą';
    else if (k === 'warn' || k === 'mid') t = who + N.tight(top.why);
    else if (k === 'ask' || k === 'na') { seen = N.seen(cur, ppl) === 'now'; t = seen ? 'etykieta sprawdzona' : 'sprawdź etykietę'; }
    if (/^nie dla: /.test(t)) t = t.replace(/^nie dla: (\d+ osób).*/, 'nie dla $1');
    return { k, t, seen, al: !!top.al, rank: seen ? 5.2 : w(top), score: an.score };
  };
  /* Dane produktu, które są już w telefonie. */
  let pc = null; // jeden odczyt pamięci na całe rysowanie, a nie na każdy wiersz
  N.prodOf = code => { if (!pc) { pc = A.store.get('cache', {}) || {}; Promise.resolve().then(() => { pc = null; }); } const c = pc[code]; return (A.detailCached && A.detailCached(code)) || (c && c.p) || null; };

  /* Nazwa z bazy pisana SAMYMI WIELKIMI LITERAMI czyta się gorzej i nie mieści: zostawiamy wielką tylko pierwszą. */
  N.nm = s => { s = String(s || ''); const l = s.replace(/[^A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]/g, ''); return l.length > 7 && l === l.toUpperCase() ? cap(low(s)) : cap(s); };
  N.qty = q => String(q || '').trim().replace(/^(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)$/i, (m, n, u) => n.replace('.', ',') + '\u00a0' + u.toLowerCase());
  /* „dużo cukru i dużo tłuszczu nasyconego” → „dużo cukru i tłuszczu” */
  N.tight = t => String(t).replace(/(dużo|średnio|mało) (\S+) i \1 /, '$1 $2 i ').replace(/tłuszczu nasyconego/, 'tłuszczu');
  /* Wiersz produktu: zdjęcie ze znakiem stanu, nazwa, krótki powód, jedna akcja z prawej. */
  N.row = o => { const b = o.b || { k: 'plain', t: '' }, s = shape(b.k) && b.k !== 'plain' ? sym(b.k, b.seen) : '', sub = o.sub == null ? b.t : o.sub;
    return `<li class="nr nr-${b.k}${b.seen ? ' seen' : ''}${o.done ? ' done' : ''}" data-key="${esc(o.key || o.id || '')}"><button class="nr-main" type="button" data-x="${o.x}" data-id="${esc(o.id)}"${o.label ? ` aria-label="${esc(o.label)}"` : ''}><span class="nr-pic">${pic(o.prod, 'sm')}${s}</span><span class="nr-t"><b>${esc(N.nm(o.name))}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span></button>${o.right || ''}</li>`; };
  N.rowBtn = (x, id, d, label, cls) => `<button class="nr-act${cls ? ' ' + cls : ''}" type="button" data-x="${x}" data-id="${esc(id)}" aria-label="${esc(label)}">${ic(d)}</button>`;

  /* Wiersze przesuwają się na nowe miejsca zamiast przeskakiwać. */
  N.flipRows = change => {
    const at = new Map(); if (!still()) document.querySelectorAll('.screen.on [data-key]').forEach(e => at.set(e.dataset.key, e.getBoundingClientRect()));
    N.flipping = true; try { change(); } finally { N.flipping = false; } if (!at.size) return;
    document.querySelectorAll('.screen.on [data-key]').forEach(e => { const a = at.get(e.dataset.key), b = e.getBoundingClientRect(); if (!a) { e.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: EASE }); return; } const dy = a.top - b.top; if (Math.abs(dy) > 1 && Math.abs(dy) < innerHeight * 1.5) e.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 380, easing: EASE }); });
  };

  /* ---------- Lista ---------- */
  const active = () => A.shelves.shelves.find(s => s.id === A.shelves.active) || A.shelves.shelves[0];
  const commit = r => { if (r.error) return false; A.shelves = r.state; A.saveShelves(); return true; };
  const qty = i => i.unit === 'szt' ? (i.qty === 1 ? '' : String(i.qty).replace('.', ',') + '\u00a0szt.') : Shelf.fmtQty(i).replace(' ', '\u00a0');
  let ui = { q: '', msg: '', done: null }, busy = false;
  const plain = i => ({ code: i.code, name: i.name, kind: 'food', categories: [A.guessCategory(i.name)].filter(Boolean) });
  function briefOf(i) { if (!i.code) return { k: 'plain', t: '' }; const p = N.prodOf(i.code); return p ? N.brief(p) : { k: 'plain', t: '', none: true }; }
  function fill(items) {
    const need = items.filter(i => i.code && !N.prodOf(i.code)).map(i => i.code); if (!need.length || busy || !A.loadDetails || navigator.onLine === false) return;
    busy = true; A.loadDetails(need.slice(0, 40)).catch(() => false).then(() => { busy = false; if (A.current.screen === 'shelves' && !ui.q && need.some(c => A.detailCached(c))) N.shop(); });
  }
  const itemRow = i => { const p = i.code && N.prodOf(i.code), b = briefOf(i), q = qty(i);
    const own = N.ours.loose(i), ch = own && N.ours.changed(i.code), sub = ch && !['no', 'trace'].includes(b.k) ? 'zmienił się skład, zobacz' : own && !['no', 'trace', 'soft', 'unk'].includes(b.k) && !(b.k === 'ask' && !b.seen) ? N.ours.sub(i.code) : i.checked && !['no', 'trace', 'ask', 'unk'].includes(b.k) ? '' : b.t;
    return N.row({ id: i.id, key: i.id, x: 'item', prod: p || plain(i), name: i.name, b: ch && !['no', 'trace'].includes(b.k) ? { k: 'warn', t: b.t } : b, sub, done: i.checked, label: `${i.name}${q ? ', ' + q : ''}${sub ? ', ' + sub : ''}. Zmień`,
      right: `${q ? `<span class="nr-q">${esc(q)}</span>` : ''}<button class="nr-ck" type="button" role="checkbox" aria-checked="${!!i.checked}" data-x="check" data-id="${esc(i.id)}" aria-label="${i.checked ? 'W koszyku' : 'Do koszyka'}: ${esc(i.name)}">${ic(CHECK)}</button>` }); };
  N.forWho = () => { if (!A.family.length) return ''; const all = A.familyRows().length, on = A.activeRows(); return `<button class="n-who${on.length < all ? ' cut' : ''}" type="button" data-x="who">${on.length === all ? `Dla ${all} osób` : on.length === 1 ? 'Dla: ' + esc(on[0].id === 'me' ? 'Ciebie' : on[0].name) : `Dla ${on.length} z ${all}`}</button>`; };
  const field = sh => `<form class="n-add" id="addItemForm" novalidate>${ic(PLUS)}<input id="nAdd" type="text" maxlength="80" autocomplete="off" enterkeyhint="done" value="${esc(ui.q)}" placeholder="Dopisz, np. mleko" aria-label="Dopisz do listy ${esc(sh.name)}">${ui.q ? `<button class="n-mic" type="submit">Dopisz</button>` : A.canDictate() ? `<button class="n-mic" type="button" data-x="mic">${ic(MIC)}Mów</button>` : ''}</form>`;
  N.shop = () => {
    if (A.current.screen !== 'shelves') return;
    if (ui.done) { drawDone(); return; }
    const sh = active(), left = sh.items.filter(i => !i.checked), got = sh.items.filter(i => i.checked).sort((a, b) => (b.checkedAt || 0) - (a.checkedAt || 0));
    if (ui.q) { typing(sh); return; }
    const quick = A.shelfQuick().slice(0, 8), chips = quick.length ? `<div class="n-quick" role="group" aria-label="Często kupujecie">${quick.map(x => `<button type="button" data-x="qadd" data-id="${esc(x.k)}">${ic(PLUS)}${esc(N.ours.nameOf(x))}</button>`).join('')}</div>` : '';
    if (!sh.items.length) {
      N.screen('scr-shelves', 'shop|' + sh.id, `${head(sh, 'Co kupujemy?')}${field(sh)}${A.canDictate() ? '<p class="n-note">Powiedz całe zdanie: „mleko, chleb i dwa jogurty”.</p>' : '<p class="n-note">Możesz wpisać kilka rzeczy po przecinku.</p>'}
        ${quick.length ? `<h2 class="n-h2">Często kupujecie</h2>${chips}` : ''}
        <button class="n-tip" type="button" data-n="scan"><svg aria-hidden="true"><use href="#i-scan"/></svg><span><b>Zeskanuj coś z lodówki</b><small>Kończy się? Zeskanuj i stuknij „Na listę”.</small></span></button>`); return;
    }
    const g = Shelf.grouped({ items: left }), heads = left.length >= 8 && g.length >= 3, bad = left.filter(i => briefOf(i).k === 'no').length;
    N.screen('scr-shelves', 'shop|' + sh.id, `${head(sh, sh.name, left.length ? `Zostało ${left.length}${got.length ? ' z ' + sh.items.length : ''}` : 'Wszystko w koszyku')}
      ${left.length ? field(sh) : ''}${left.length ? chips : ''}
      ${left.length ? (heads ? g.map(x => `<h2 class="n-dept">${esc(x.label)}</h2><ul class="n-list">${x.items.map(itemRow).join('')}</ul>`).join('') : `<ul class="n-list">${g.flatMap(x => x.items).map(itemRow).join('')}</ul>`) : ''}
      ${got.length ? `<h2 class="n-dept">W koszyku</h2><ul class="n-list in-cart">${got.map(itemRow).join('')}</ul>${labels(got).length ? `<p class="n-note">Do sprawdzenia: ${labels(got).length} ${plural(labels(got).length, 'etykieta', 'etykiety', 'etykiet')}.</p>` : ''}${btn('', left.length ? 'Zakończ zakupy' : 'Zakończ zakupy', left.length > 0, ' data-x="finish"')}` : ''}`);
    N.ours.learn(); fill(sh.items); N.ours.fresh();
  };
  const labels = got => got.filter(i => { const b = briefOf(i); return b.k === 'ask' && !b.seen; });
  const head = (sh, h, sub) => `<header class="n-hd"><button class="n-hdt" type="button" data-x="lists" aria-label="Lista: ${esc(sh.name)}. Zmień listę, wyślij albo usuń"><h1${h.length > 14 || h.split(' ').some(w => w.length > 9) ? ' class="long"' : ''}>${esc(h)}${ic(DOWN)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</button>${N.forWho()}</header>`;

  /* Dopisywanie: podpowiedzi od pierwszych liter, najpierw ulubione i częste. */
  /* Stałe produkty szukamy po nazwie domowej („jogurt”), resztę po nazwie z opakowania. */
  const sugs = () => { const q = Shelf.parseQty(ui.q), own = N.ours.starts(q.name).filter(f => !active().items.some(i => i.code === f.code && !i.checked)).map(f => ({ k: f.code, code: f.code, name: N.ours.word(f), categories: f.categories, qty: q.qty, unit: q.unit, ours: N.ours.same(N.ours.word(f), q.name) ? 2 : 1 })); return own.concat(A.shelfSug(ui.q).filter(x => !own.some(o => o.k === x.k))).slice(0, 5); };
  function typing(sh) {
    const s = sugs(), q = Shelf.parseQty(ui.q), hit = s.some(x => x.ours === 2), many = /[,;]/.test(ui.q) ? Shelf.splitSpeech(ui.q) : null;
    N.screen('scr-shelves', 'shop|' + sh.id, `${head(sh, sh.name)}${field(sh)}<p class="n-err" role="status">${esc(ui.msg)}</p><ul class="n-list">${many ? '' : s.map(x => { const p = x.code && N.prodOf(x.code); return N.row({ id: x.k, key: 's' + x.k, x: 'sug', prod: p || plain(x), name: N.ours.nameOf(x), b: p ? N.brief(p) : null, sub: x.ours ? N.ours.sub(x.code) : p ? null : { fav: 'kupowane stale', bought: 'już kupowane', added: 'było na liście' }[x.src], right: N.rowBtn('sug', x.k, PLUS, 'Dopisz: ' + x.name) }); }).join('')}
      <li class="nr nr-new" data-key="new"><button class="nr-main" type="button" data-x="addtext"><span class="nr-pic">${ic(PLUS)}</span><span class="nr-t"><b>${many && many.length > 1 ? `Dopisz ${many.length} ${plural(many.length, 'rzecz', 'rzeczy', 'rzeczy')}` : `Dopisz ${hit ? 'samo ' : ''}„${esc(q.name || ui.q)}”`}</b>${many && many.length > 1 ? `<small>${esc(many.map(p => p.name).join(', '))}</small>` : hit ? '<small>dowolny produkt</small>' : q.qty && (q.qty !== 1 || q.unit !== 'szt') ? `<small>${esc(Shelf.fmtQty(q))}</small>` : ''}</span></button></li></ul>`);
  }
  document.addEventListener('input', e => { if (e.target.id !== 'nAdd') return; ui.q = e.target.value; ui.msg = ''; if (!ui.q.trim()) ui.q = ''; N.shop(); const f = A.$('nAdd'); if (f && document.activeElement !== f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); } });
  const sub0 = A.shelfSubmit; A.shelfSubmit = form => { if (form.id === 'addItemForm' && A.$('nAdd')) { addText(A.$('nAdd').value); return; } sub0(form); };
  /* „jogurt” → stały produkt o tej nazwie; bez niego albo przy „samo” – zwykła rzecz bez kodu. */
  const addOne = (text, any) => {
    const q = Shelf.parseQty(text), f = any ? null : N.ours.match(q.name)[0], sh = active(); if (!f) return Shelf.addItem(A.shelves, sh.id, { name: text });
    const twin = sh.items.find(i => !i.code && !i.checked && N.ours.same(i.name, q.name)); if (twin) return { error: 'duplicate', item: twin };
    return Shelf.addItem(A.shelves, sh.id, { name: N.ours.word(f), code: f.code, categories: f.categories, qty: q.qty || 1, unit: q.unit || 'szt' });
  };
  function addText(v, any) {
    v = String(v || '').trim(); if (!v) return;
    const parts = /[,;]/.test(v) ? Shelf.splitSpeech(v) : [{ text: v }], added = [], dup = []; let full = false;
    parts.forEach(p => { const r = addOne(p.text, any); if (r.error === 'duplicate') dup.push(r.item.name); else if (r.error === 'full') full = true; else if (commit(r)) added.push(r.item); });
    if (!added.length) { ui.msg = full ? 'Ta lista jest pełna (200 rzeczy).' : dup.length ? `„${dup[0]}” już jest na liście.` : 'Wpisz nazwę.'; ui.q = v; N.shop(); return; }
    ui.q = ''; ui.msg = ''; N.flipRows(N.shop); const f = A.$('nAdd'); if (f) f.focus({ preventScroll: true }); A.announce('Dopisano: ' + added.map(i => i.name).join(', '));
    if (dup.length) A.toast('Już na liście: ' + dup.join(', '));
  }
  act.addtext = () => addText(ui.q, true);
  const addKnown = x => { const r = Shelf.addItem(A.shelves, active().id, { name: N.ours.nameOf(x), code: x.code || undefined, pct: x.pct, categories: x.categories, qty: x.qty || 1, unit: x.unit || 'szt' }); if (r.error) { A.toast(r.error === 'duplicate' ? 'To już jest na liście.' : 'Ta lista jest pełna.'); return; } commit(r); ui.q = ''; N.flipRows(N.shop); A.announce('Dopisano: ' + N.ours.nameOf(x)); };
  act.sug = id => { const x = sugs().find(s => s.k === id); if (x) { addKnown(x); const f = A.$('nAdd'); if (f) f.focus({ preventScroll: true }); } };
  act.qadd = id => { const x = A.shelfQuick().find(s => s.k === id); if (x) addKnown({ ...x, qty: 1, unit: 'szt' }); };

  /* Odhaczenie: znak od razu, wiersz zjeżdża do koszyka chwilę później. */
  act.check = (id, el) => {
    const r = Shelf.toggleItem(A.shelves, active().id, id); if (!commit(r)) return; const on = r.item.checked;
    if (on) { A.rememberBought(r.item); if (r.completed && Shelf.rewardable(active())) A.award('list_completed', { shelfId: active().id }); try { if (navigator.vibrate && A.settings.sound !== false) navigator.vibrate(15); } catch (e) { } }
    el.setAttribute('aria-checked', String(on)); const li = el.closest('.nr'); if (li) li.classList.toggle('done', on);
    setTimeout(() => { if (A.current.screen === 'shelves' && !N.sheetOpen() && !ui.q) N.flipRows(N.shop); }, still() ? 0 : 420);
  };

  /* ---------- Panel jednej rzeczy ---------- */
  let sel = null, gone = null;
  const it = () => active().items.find(i => i.id === sel);
  act.item = id => { sel = id; drawItem(true); };
  act.anyone = () => { const i = it(); if (!i) return; commit(Shelf.uncode(A.shelves, active().id, i.id)); N.sheetEnd(() => A.toast(`Na liście zostaje samo: ${i.name}`)); };
  function drawItem(first) {
    const i = it(); if (!i) { N.sheetEnd(); return; } const p = i.code && N.prodOf(i.code), b = p ? N.brief(p) : null, fav = A.isFavItem(i), own = N.ours.loose(i), ch = i.code && N.ours.changed(i.code);
    N.sheet(`${N.sheetTop(i.name, own ? N.ours.sub(i.code) : '')}
      <div class="n-step"><button class="n-round" type="button" data-x="less" aria-label="Mniej">${ic(MINUS)}</button><b role="status">${esc(i.unit === 'szt' ? String(i.qty).replace('.', ',') + '\u00a0szt.' : Shelf.fmtQty(i))}</b><button class="n-round" type="button" data-x="plus" aria-label="Więcej">${ic(PLUS)}</button></div>
      <div class="n-seg" role="group" aria-label="Jednostka">${['szt', 'kg', 'g', 'l'].map(u => `<button type="button" data-x="unit" data-id="${u}" aria-pressed="${i.unit === u}">${u === 'szt' ? 'szt.' : u}</button>`).join('')}</div>
      ${i.code ? `<ul class="n-list">${N.row({ id: i.code, x: 'open', prod: p || plain(i), name: b ? cap(b.t || 'bez uwag') : 'Zobacz produkt', b, sub: b ? 'zobacz całą odpowiedź' : '', right: `<span class="nr-go">${ic(GO)}</span>` })}</ul>${ch ? `<div class="n-menu"><button type="button" data-x="ourchg" data-id="${esc(i.code)}"><span><b>Zmienił się skład</b><small>zobacz, co doszło, a co zniknęło</small></span>${ic(GO)}</button></div>` : ''}` : `<label class="n-lab" for="nName">Nazwa</label><input class="n-field" id="nName" maxlength="60" autocomplete="off" value="${esc(i.name)}">`}
      <div class="n-two">${btn('', fav ? 'W stałych' : A.family.length ? 'Kupujemy stale' : 'Kupuję stale', true, ` data-x="favitem" aria-pressed="${fav}"`)}${btn('', 'Usuń z listy', true, ' data-x="rmitem"')}</div>${own ? `<button class="n-link" type="button" data-x="anyone">Tym razem inny produkt</button>` : ''}${btn('', b && b.k === 'no' ? 'Zobacz zamiennik' : 'Gotowe', false, b && b.k === 'no' ? ` data-x="open" data-id="${esc(i.code)}"` : ' data-x="shut"')}`, { label: i.name, onShut: first ? () => { sel = null; N.flipRows(N.shop); } : undefined });
  }
  const setQ = (q, u) => { const i = it(); if (!i) return; commit(Shelf.setQty(A.shelves, active().id, i.id, q, u)); drawItem(); };
  const stepOf = u => u === 'g' || u === 'ml' ? 100 : u === 'kg' || u === 'l' ? 0.5 : 1;
  act.less = () => { const i = it(); if (i) setQ(Math.max(stepOf(i.unit), Math.round((i.qty - stepOf(i.unit)) * 1000) / 1000), i.unit); };
  act.plus = () => { const i = it(); if (i) setQ(Math.round((i.qty + stepOf(i.unit)) * 1000) / 1000, i.unit); };
  act.unit = u => { const i = it(); if (!i || i.unit === u) return; const f = { kg: 1000, g: 1, l: 1 }; setQ(i.unit === 'kg' && u === 'g' ? i.qty * 1000 : i.unit === 'g' && u === 'kg' ? i.qty / 1000 : u === 'g' ? 100 : 1, u); };
  act.favitem = () => { const i = it(), p = i && i.code && N.prodOf(i.code); if (!i) return; if (p && !A.isFavItem(i)) { N.askOurs(p); return; } A.toggleFavItem(i); drawItem(); };
  act.rmitem = () => { const i = it(); if (!i) return; gone = JSON.stringify(A.shelves); commit(Shelf.removeItem(A.shelves, active().id, i.id)); N.sheetEnd(() => A.toast(`Usunięto: ${i.name}`, '<button class="toast-btn" type="button" data-x="undorm">Cofnij</button>', 6000)); };
  act.undorm = () => { if (!gone) return; A.shelves = Shelf.load(JSON.parse(gone)); gone = null; A.saveShelves(); A.$('toast').hidden = true; N.flipRows(N.shop); };
  act.open = code => N.sheetEnd(() => A.go('#/p/' + code));
  document.addEventListener('change', e => { if (e.target.id !== 'nName') return; const i = it(); if (!i) return; const r = Shelf.renameItem(A.shelves, active().id, i.id, e.target.value); if (r.error === 'duplicate') A.announce('Taka rzecz już jest na liście.'); else if (!r.error) { commit(r); drawItem(); } });

  /* ---------- Listy: wybór, nowa, nazwa, wysłanie, usunięcie ---------- */
  let ls = {};
  act.lists = () => { ls = {}; drawLists(true); };
  function drawLists(first) {
    const sh = active(), all = A.shelves.shelves, name = `<form class="n-inline" id="${ls.add ? 'nNewList' : 'nRenList'}" novalidate><input class="n-field" id="nListName" maxlength="30" autocomplete="off" value="${ls.add ? '' : esc(sh.name)}" placeholder="np. Grill w sobotę" aria-label="Nazwa listy"><button class="n-btn" type="submit">Zapisz</button></form><p class="n-err" role="status">${esc(ls.msg || '')}</p>`;
    N.sheet(ls.del ? `${N.sheetTop('Usunąć listę?')}<p>„${esc(sh.name)}” zniknie z ${sh.items.length} ${plural(sh.items.length, 'rzeczą', 'rzeczami', 'rzeczami')}. Nie da się tego cofnąć.</p>${btn('', 'Usuń listę', false, ' data-x="listdel2"')}${btn('', 'Zostaw', true, ' data-x="listback"')}`
      : ls.add || ls.ren ? `${N.sheetTop(ls.add ? 'Nowa lista' : 'Nazwa listy')}${name}`
      : `${N.sheetTop('Moje listy')}<div class="n-menu">${all.map(s => { const n = s.items.filter(i => !i.checked).length; return `<button type="button" data-x="listpick" data-id="${esc(s.id)}" aria-pressed="${s.id === sh.id}"><span><b>${esc(s.name)}</b><small>${n ? n + ' do kupienia' : 'pusta'}</small></span>${s.id === sh.id ? ic(CHECK) : ''}</button>`; }).join('')}</div>
        <div class="n-two">${btn('', 'Nowa lista', true, ` data-x="listadd"${all.length >= Shelf.FREE_LIMIT ? ' disabled' : ''}`)}${btn('', 'Zmień nazwę', true, ' data-x="listren"')}${btn('', 'Usuń listę', true, ' data-x="listdel"')}${btn('', 'Wyślij', true, ` data-x="listshare"${sh.items.length ? '' : ' disabled'}`)}</div>${all.length >= Shelf.FREE_LIMIT ? `<p class="n-note">Możesz mieć ${Shelf.FREE_LIMIT} listy naraz.</p>` : ''}`, { label: 'Moje listy', focus: ls.add || ls.ren ? '#nListName' : '', onShut: first ? () => N.shop() : undefined });
  }
  act.listpick = id => { A.shelves = Shelf.setActive(A.shelves, id).state; A.saveShelves(); N.sheetEnd(); };
  act.listadd = () => { ls = { add: true }; drawLists(); }; act.listren = () => { ls = { ren: true }; drawLists(); }; act.listdel = () => { ls = { del: true }; drawLists(); }; act.listback = () => { ls = {}; drawLists(); };
  act.listdel2 = () => { const n = active().name; A.shelves = Shelf.deleteShelf(A.shelves, active().id).state; A.saveShelves(); N.sheetEnd(() => A.toast(`Usunięto listę „${n}”.`)); };
  act.listshare = () => { const share = A.shelfAction; N.sheetEnd(() => share('shelf-share')); };
  document.addEventListener('submit', e => { const f = e.target; if (f.id !== 'nNewList' && f.id !== 'nRenList') return; e.preventDefault(); e.stopPropagation(); const v = A.$('nListName').value, r = f.id === 'nNewList' ? Shelf.addShelf(A.shelves, v) : Shelf.renameShelf(A.shelves, active().id, v);
    if (r.error) { ls.msg = { name: 'Wpisz nazwę.', duplicate: 'Taka lista już jest.', limit: `Możesz mieć ${Shelf.FREE_LIMIT} listy naraz.` }[r.error] || 'Nie udało się zapisać.'; drawLists(); A.$('nListName').value = v; return; } commit(r); N.sheetEnd(); }, true);

  /* ---------- Dla kogo dziś ---------- */
  let skip = null;
  act.who = () => { skip = null; drawWho(true); };
  /* Kogo i czego pilnujemy, w kilku słowach: alergia zawsze pierwsza i zawsze widoczna. */
  const cares = (r, long) => {
    const p = cleanProfile(r.p), al = N.h.allergyItems(p).map(o => low(o.t)), o = (g, k) => PROFILE_OPTIONS[g].find(x => x.key === k) || {};
    const no = p.allergens.filter(k => (p.soft || []).includes(k)).map(k => low(o('allergens', k).label)).concat(p.custom.filter(c => (p.soft || []).includes('c:' + fold(c))).map(low), p.avoid.map(k => low(o('avoid', k).noun || o('avoid', k).label)));
    const parts = [al.length && 'alergia: ' + N.h.few(al, 3), p.diet.filter(k => k !== 'glutenfree').length && 'dieta: ' + N.h.few(p.diet.filter(k => k !== 'glutenfree').map(k => low(o('diet', k).label)), 2), no.length && 'nie chce: ' + N.h.few(no, 2), p.watch.length && 'ważne: ' + N.h.few(p.watch.map(k => low((WATCH.find(w => w.key === k) || {}).label || k).replace(' (więcej)', '').replace(' (mniej)', '')), 2)].filter(Boolean);
    return parts.length ? parts.slice(0, long ? 2 : 1).join(', ') : 'niczego nie pilnujemy'; };
  N.cares = cares;
  function drawWho(first) {
    N.sheet(`${N.sheetTop('Dla kogo dziś?', 'Po zakończeniu zakupów znowu sprawdzamy dla wszystkich.')}<div class="n-menu">${A.familyRows().map(r => { const on = A.isShopOn(r.id), nm = r.id === 'me' ? A.userName() || 'Ty' : r.name;
      return skip === r.id ? `<div class="n-ask"><p><b>${esc(nm)}: ${esc(cares(r))}.</b> Dziś nie będziemy tego sprawdzać.</p><div class="n-two">${btn('', 'Pomiń dziś', true, ` data-x="whoskip" data-id="${esc(r.id)}"`)}${btn('', 'Zostaw', false, ' data-x="who0"')}</div></div>`
        : `<button type="button" role="switch" aria-checked="${on}" data-x="whotoggle" data-id="${esc(r.id)}"><span><b>${esc(nm)}</b><small>${esc(cares(r))}</small></span><i class="n-sw"></i></button>`; }).join('')}</div>${btn('', 'Gotowe', false, ' data-x="shut"')}`, { label: 'Dla kogo dziś?', onShut: first ? () => A.render() : undefined });
  }
  const setWho = (id, on) => { if (!A.setShopOn(id, on)) A.announce('Przynajmniej jedna osoba musi zostać.'); skip = null; drawWho(); };
  act.whotoggle = id => { const on = A.isShopOn(id), r = A.familyRows().find(x => x.id === id), p = cleanProfile(r.p); if (on && N.h.allergyItems(p).length && A.activeRows().length > 1) { skip = id; drawWho(); return; } setWho(id, !on); };
  act.whoskip = id => setWho(id, false); act.who0 = () => { skip = null; drawWho(); };

  /* ---------- Dyktowanie: pokazujemy, co zrozumieliśmy, i czekamy na „Dopisz” ---------- */
  let heard = null;
  act.mic = () => { heard = { on: true, items: [], live: '', err: '' }; drawMic(true); A.dictate(); };
  function drawMic(first) {
    const h = heard; if (!h) return; const n = h.items.length;
    N.sheet(`${N.sheetTop(h.err ? 'Mikrofon nie działa' : h.on ? 'Słucham…' : n ? 'Zgadza się?' : 'Nic nie słychać')}<p class="n-live" aria-live="polite">${esc(h.err || (h.live ? '„' + h.live + '”' : h.on ? (n ? 'Mów dalej albo stuknij „Dopisz”.' : 'Powiedz na przykład: mleko, chleb i dwa jogurty.') : n ? '' : 'Spróbuj jeszcze raz albo wpisz.'))}</p>
      ${n ? `<ul class="n-heard">${h.items.map((p, k) => `<li data-key="h${k}"><b>${esc(cap(p.name))}</b><span>${esc(p.qty !== 1 || p.unit !== 'szt' ? Shelf.fmtQty(p) : '')}</span><button class="n-round" type="button" data-x="unhear" data-id="${k}" aria-label="Usuń: ${esc(p.name)}">${ic(X)}</button></li>`).join('')}</ul>` : ''}
      ${n ? btn('', `Dopisz${n > 1 ? ' ' + n : ''}`, false, ' data-x="hearok"') : ''}${h.on ? (n ? '' : btn('', 'Zakończ', true, ' data-x="shut"')) : btn('', 'Powiem jeszcze raz', n > 0, ' data-x="mic2"')}`, { label: 'Dyktowanie listy', onShut: first ? () => { heard = null; A.stopDictation(); } : undefined });
    dlgMic(h.on);
  }
  const dlgMic = on => { const d = A.$('nSheet'); if (d) d.classList.toggle('hearing', !!on); };
  N.dictHeard = parts => { if (!heard) return; parts.forEach(p => { if (!heard.items.some(x => fold(x.name) === fold(p.name))) heard.items.push(p); }); heard.live = ''; drawMic(); };
  N.dictLive = t => { if (!heard) return; heard.live = t; const el = document.querySelector('#nSheet .n-live'); if (el) el.textContent = t ? '„' + t + '”' : ''; };
  N.dictState = (on, err) => { if (!heard) return; heard.on = !!on; if (err) heard.err = err; if (!on) heard.live = ''; drawMic(); };
  act.unhear = k => { heard.items.splice(+k, 1); drawMic(); };
  act.mic2 = () => { heard = { on: true, items: heard ? heard.items : [], live: '', err: '' }; drawMic(); A.dictate(); };
  act.hearok = () => { const l = heard.items.slice(); N.sheetEnd(() => { const dup = []; let n = 0; l.forEach(p => { const r = addOne(p.text); if (r.error === 'duplicate') dup.push(r.item.name); else if (commit(r)) n++; }); N.flipRows(N.shop); A.toast(n ? `Dopisano: ${n} ${plural(n, 'rzecz', 'rzeczy', 'rzeczy')}${dup.length ? '. Już było: ' + dup.join(', ') : ''}` : 'To już jest na liście.'); }); };

  /* ---------- Koniec zakupów ----------
     Obrazek układamy z działów tego, co było w koszyku. Zostaje w telefonie (d-obrazki), nie ma serii ani utraty. */
  const PAL = [['#FFD452', '#10243E'], ['#9BE8B6', '#10243E'], ['#FFC6BA', '#C5281A'], ['#CBD7E5', '#10243E'], ['#FFF0BF', '#C5281A']];
  N.picture = o => `<div class="n-art" style="--a:${PAL[o.c % PAL.length][0]};--b:${PAL[o.c % PAL.length][1]}" role="img" aria-label="Obrazek z zakupów"><i></i>${(o.i || []).slice(0, 3).map((f, k) => `<img class="p${k}" src="img/n/${esc(f)}.webp" alt="">`).join('')}</div>`;
  act.finish = () => {
    const sh = active(), got = sh.items.filter(i => i.checked); if (!got.length) return;
    const before = JSON.stringify(A.shelves), off = A.shopOff.slice(), chk = labels(got).map(i => ({ code: i.code, name: i.name })), ours = N.oursAsk(got), pics = A.store.get('d-obrazki', []) || [];
    const art = uniq(got.map(i => N.h.ART[A.prodCatKey(N.prodOf(i.code) || plain(i))]).filter(Boolean)); while (art.length < 3) art.push(['koszyk', 'owoce', 'pieczywo'].find(x => !art.includes(x)));
    const o = { at: Date.now(), c: pics.length, i: art.slice(0, 3), n: got.length }, show = A.settings.pics !== false;
    commit(Shelf.clearChecked(A.shelves, sh.id)); A.shopAll(); if (show) A.store.set('d-obrazki', [o].concat(pics).slice(0, 60)); A.track('n-koniec');
    ui.done = { o, show, n: got.length, chk, ours, left: sh.items.length - got.length, undo: { before, off, pics } };
    if (!show && !chk.length && !ours.length) { const u = ui.done; ui.done = null; ui.last = u; N.shop(); A.toast('Zakupy zrobione.', '<button class="toast-btn" type="button" data-x="unfinish">Cofnij</button>', 7000); return; }
    window.scrollTo({ top: 0 }); N.shop();
  };
  function drawDone() {
    const d = ui.done, on = d.ours.filter(x => x.on).length, el = N.screen('scr-shelves', 'done', `<h1 class="n-big">Zakupy zrobione</h1>${d.show ? N.picture(d.o) : ''}
      ${d.chk.length ? `<section class="n-card"><h2>Sprawdź w domu ${d.chk.length === 1 ? 'etykietę' : 'etykiety'}</h2><div class="n-links">${d.chk.map(x => `<button type="button" data-x="open" data-id="${esc(x.code)}">${esc(x.name)}${ic(GO)}</button>`).join('')}</div></section>` : `<p class="n-lead">W koszyku: ${d.n} ${plural(d.n, 'rzecz', 'rzeczy', 'rzeczy')}.${d.left ? ` Na liście zostało ${d.left}.` : ''}</p>`}
      ${d.ours.length ? `<h2 class="n-h2">${A.family.length ? 'Kupujecie' : 'Kupujesz'} to stale?</h2><p class="n-note">Następnym razem wystarczy dopisać samą nazwę.</p><div class="n-menu">${d.ours.map(x => `<button type="button" role="switch" aria-checked="${x.on}" data-x="oursw" data-id="${esc(x.code)}"><span><b>${esc(x.w)}</b><small>${esc(x.s)}</small></span><i class="n-sw"></i></button>`).join('')}</div>` : ''}
      <div class="n-foot">${d.ours.length ? btn('', on ? 'Zapamiętaj ' + on : 'Gotowe', false, ' data-x="doneours"') + (on ? btn('', 'Nie teraz', true, ' data-x="donenot"') : '') : btn('', 'Gotowe', false, ' data-x="doneok"')}${d.ours.length ? '<button class="n-link" type="button" data-x="unfinish">Cofnij koniec zakupów</button>' : btn('', 'Cofnij', true, ' data-x="unfinish"')}</div>`, { nav: false, cls: 'n-donev' + (d.ours.length ? ' low' : '') });
    const a = el.querySelector('.n-art'); if (a) a.classList.add('go');
  }
  act.oursw = id => { const x = ui.done && ui.done.ours.find(y => y.code === id); if (x) { x.on = !x.on; drawDone(); } };
  act.doneours = () => { const l = ui.done.ours, n = N.oursAnswer(l); act.doneok(); if (n) A.toast(n === 1 ? 'Zapamiętane: ' + l.find(x => x.on).w : `Zapamiętane: ${n} ${plural(n, 'produkt', 'produkty', 'produktów')}`, '<a href="#/historia/stale">Zobacz</a>', 5000); };
  act.donenot = () => { N.oursAnswer(ui.done.ours.map(x => ({ ...x, on: false }))); act.doneok(); };
  act.doneok = () => { ui.done = null; window.scrollTo({ top: 0 }); N.shop(); };
  act.unfinish = () => { const d = ui.done || ui.last; if (!d) return; A.shelves = Shelf.load(JSON.parse(d.undo.before)); A.saveShelves(); d.undo.off.forEach(id => A.setShopOn(id, false)); A.store.set('d-obrazki', d.undo.pics); ui.done = ui.last = null; A.$('toast').hidden = true; N.shop(); };

  A.route('shelves', () => { if (!A.$('nAdd')) ui.q = ''; ui.msg = ''; N.shop(); });
  window.addEventListener('hashchange', () => { if (ui.done && location.hash !== '#/polki') ui.done = null; if (location.hash !== '#/polki') ui.q = ''; });
})();
