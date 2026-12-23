/* Lupka – nowy wygląd (4.0): Rodzina, Historia, obrazki, pomoc bazie i pierwsze uruchomienie. Działa tylko z włączonym nowym wyglądem.
   Osoby, alergie, historia i obrazki zostają w telefonie (te same klucze co w starym wyglądzie). Zmiany zapisują się od razu. */
'use strict';
(() => {
  const A = App, N = A.N; if (!N.on) return;
  const esc = A.esc, { and, low, cap, uniq, few, sym, ic, btn, pic, foot2, BACK, X, GO, PLUS, CHECK, reasons, still } = N.h, act = N.act, V = 'scr-family';
  const top = (h, sub, up) => `<div class="n-top"><button class="n-round" type="button" data-x="up" data-id="${up || '#/rodzina'}" aria-label="Wróć">${ic(BACK)}</button><div><h1>${esc(h)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div></div>`;
  const link = (h, t, s) => `<button type="button" data-x="goto" data-id="${h}"><span><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ''}</span>${ic(GO)}</button>`;
  const done = (t, up) => `<div class="n-foot">${foot2(`<button class="n-btn" type="button" data-x="up" data-id="${up || '#/rodzina'}">${t || 'Gotowe'}</button>`)}</div>`;
  const STAR = 'M12 4l2.500 5.200 5.500.800-4 4 1 5.700-5-2.700-5 2.700 1-5.700-4-4 5.500-.800z', GEAR = 'M4 8h7M17 8h3M14 5.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 1 0 0-5zM4 16h2M12 16h8M9 13.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 1 0 0-5z';

  /* ---------- Osoby ---------- */
  const who = id => id === 'me' ? { id, name: A.userName(), show: A.userName() || 'Ty', p: A.profile } : (f => f && { id, name: f.name, show: f.name, p: f.p })(A.family.find(f => f.id === id));
  function save(id, change) {
    const w = who(id), p = Object.assign({}, cleanProfile(w.p)); p.soft = (p.soft || []).slice(); change(p); const c = cleanProfile(p);
    if (id === 'me') { A.profile = c; A.saveProfile(); document.body.classList.toggle('no-scores', !!c.noScores); } else { A.family.find(f => f.id === id).p = c; A.saveFamily(); }
  }
  const opt = (g, k) => PROFILE_OPTIONS[g].find(o => o.key === k) || { label: k }, lab = (g, k) => opt(g, k).noun || opt(g, k).label;

  function family() {
    const l = A.familyRows();
    N.screen(V, 'fam', `<header class="n-hd"><div class="n-hdt"><h1>Rodzina</h1></div><button class="n-round" type="button" data-x="goto" data-id="#/rodzina/ustawienia" aria-label="Ustawienia">${ic(GEAR)}</button></header>
      <div class="n-menu n-ppl">${l.map(r => `<button type="button" data-x="goto" data-id="#/rodzina/${esc(r.id)}"><span><b>${esc(r.id === 'me' ? A.userName() || 'Ty' : r.name)}</b><small>${esc(N.cares(r, true))}</small></span>${ic(GO)}</button>`).join('')}</div>
      ${A.family.length < A.FAMILY_MAX ? btn('', 'Dodaj osobę', false, ' data-x="goto" data-id="#/rodzina/nowa"') : '<p class="n-note">Jest już 5 osób. Więcej na razie się nie da.</p>'}
      <p class="n-note">Każdy produkt sprawdzamy osobno dla każdej osoby.</p>
      <div class="n-menu">${link('#/rodzina/sklepy', 'Sklepy', A.myStores().map(k => A.storeLabel(k)).slice(0, 3).join(', ') || 'żaden nie jest wybrany')}${link('#/rodzina/ocena', 'Jak Lupka ocenia', 'progi, źródła, prywatność')}
        ${A.testPhase() ? `<button type="button" data-act="invite-tests"><span><b>Zaproś do testów</b><small>potrzebujemy ich do Google Play</small></span>${ic(GO)}</button>` : ''}</div>`);
  }

  let ask = '';
  function person(id) {
    const w = who(id); if (!w) { A.go('#/rodzina'); return; } const p = cleanProfile(w.p), c = N.cares(w).startsWith('ważne') || !(p.allergens.length + p.diet.length + p.avoid.length + p.custom.length) ? 'nic nie wybrano' : N.cares({ p: Object.assign({}, p, { watch: [] }) }, true);
    N.screen(V, 'os|' + id, `${top(w.show, 'zmiany zapisują się same')}
      <label class="n-lab" for="nPName">${id === 'me' ? 'Twoje imię' : 'Imię'}</label><input class="n-field" id="nPName" data-id="${esc(id)}" maxlength="30" autocomplete="off" value="${esc(w.name)}" placeholder="${id === 'me' ? 'jeśli chcesz' : ''}">
      <div class="n-menu">${link(`#/rodzina/${id}/zdrowie`, 'Zdrowie i potrzeby', N.needsLine(p))}${link(`#/rodzina/${id}/czego`, 'Alergie i to, czego nie ' + (id === 'me' ? 'chcesz' : 'chce'), c)}${link(`#/rodzina/${id}/wazne`, 'Co jest ważne', p.watch.length ? few(p.watch.map(k => low(WN[k][0])), 3) : 'nic nie wybrano')}</div>
      <div class="n-foot">${id === 'me' ? '' : ask === 'os' ? `<div class="n-ask red"><p><b>Usunąć: ${esc(w.name)}?</b> Alergie i ustawienia tej osoby znikną z telefonu.</p><div class="n-two">${btn('', 'Zostaw', true, ' data-x="noask"')}${btn('', 'Tak, usuń', false, ` data-x="pdel2" data-id="${esc(id)}"`)}</div></div>` : ''}${foot2(id === 'me' || ask === 'os' ? '' : `<button class="n-btn sec" type="button" data-x="pdel">Usuń osobę</button>`)}</div>`, { nav: false });
  }
  act.pdel = () => { ask = 'os'; A.render(); }; act.noask = () => { ask = ''; A.render(); };
  act.pdel2 = id => { const n = who(id).name; A.familyRemove(id); ask = ''; A.toast('Usunięto: ' + n); N.up('#/rodzina'); };
  document.addEventListener('change', e => { if (e.target.id !== 'nPName') return; const id = e.target.dataset.id, v = e.target.value.replace(/[<>]/g, '').trim().slice(0, 30); if (id === 'me') A.store.set('name', v); else { const f = A.family.find(x => x.id === id); if (!f) return; if (v) { f.name = v; A.saveFamily(); } else e.target.value = f.name; } const h = document.querySelector('#scr-family h1'); if (h && who(id)) h.textContent = who(id).show; });

  /* ---------- Czego nie je ----------
     Alergen i własny składnik mają dwa znaczenia: „Alergia” (także ślady, zawsze prosimy o etykietę) albo „Nie chce” (tylko gdy jest w składzie). */
  const FIRST = ['nuts', 'milk', 'gluten', 'eggs', 'soy', 'peanuts', 'fish', 'sesame'], AV = ['pork', 'alcohol', 'palm', 'sweeteners', 'sugar', 'caffeine', 'nitrites'], DI = ['vegetarian', 'vegan', 'pescetarian', 'lactose', 'glutenfree', 'nomilk'];
  let all = false, errc = '', up1 = '';
  const chip = (x, id, t, on) => `<button class="n-chip" type="button" data-x="${x}" data-id="${esc(id)}"${on != null ? ` aria-pressed="${!!on}"` : ''}>${on == null ? ic(PLUS) : ''}${esc(t)}</button>`;
  function eats(id) {
    const w = who(id); if (!w) { A.go('#/rodzina'); return; } const p = cleanProfile(w.p), soft = p.soft || [], me = id === 'me', NC = me ? 'Nie chcę' : 'Nie chce';
    const seg = (k, t) => { const s = soft.includes(k); return `<li class="n-ex" data-key="${esc(k)}"><b>${esc(t)}</b><span class="n-seg" role="group" aria-label="${esc(t)}"><button type="button" data-x="hard" data-id="${esc(id + '|' + k)}" aria-pressed="${!s}">Alergia</button><button type="button" data-x="soft" data-id="${esc(id + '|' + k)}" aria-pressed="${s}">${NC}</button></span><button class="n-round" type="button" data-x="exdel" data-id="${esc(id + '|' + k)}" aria-label="Usuń: ${esc(t)}">${ic(X)}</button></li>`; };
    const one = (gr, k) => `<li class="n-ex" data-key="${gr}:${k}"><b>${esc(gr === 'diet' ? 'Dieta: ' + low(lab(gr, k)) : lab(gr, k))}</b><button class="n-round" type="button" data-x="exdel" data-id="${esc(id + '|' + gr + ':' + k)}" aria-label="Usuń: ${esc(lab(gr, k))}">${ic(X)}</button></li>`;
    const sel = p.allergens.map(k => seg(k, lab('allergens', k))).concat(p.custom.map(c => seg('c:' + fold(c), cap(c))), p.diet.map(k => one('diet', k)), p.avoid.map(k => one('avoid', k)), p.cosmetic.map(k => one('cosmetic', k)));
    const keys = (gr, first) => PROFILE_OPTIONS[gr].map(o => o.key).filter(k => !p[gr].includes(k) && (all || first.includes(k))).sort((a, b) => (first.indexOf(a) + 99) % 99 - (first.indexOf(b) + 99) % 99);
    const chips = (gr, first) => { const l = keys(gr, first); return l.length ? `<div class="n-chips">${l.map(k => chip('exadd', id + '|' + gr + ':' + k, lab(gr, k))).join('')}</div>` : ''; };
    N.screen(V, 'czego|' + id, `${top(me ? 'Czego nie jesz?' : 'Czego nie je?', me ? '' : 'dla: ' + w.show, up1 || '#/rodzina/' + id)}
      ${sel.length ? `<ul class="n-list n-exs">${sel.join('')}</ul>` : ''}
      ${p.allergens.length + p.custom.length ? `<p class="n-note"><b>Alergia:</b> ostrzegamy też przed śladami i prosimy o sprawdzenie etykiety. <b>${NC}:</b> mówimy tylko, gdy jest w składzie.</p>` : `<p class="n-note">Stuknij, żeby dodać. Potem wybierzesz: alergia czy „${low(NC)}”.</p>`}
      <h2 class="n-h2">Alergeny</h2>${chips('allergens', FIRST)}
      <form class="n-inline" id="nCust" data-id="${esc(id)}" novalidate><input class="n-field" id="nCustI" maxlength="40" autocomplete="off" placeholder="Inne, np. kolendra" aria-label="Inny składnik"><button class="n-round" type="submit" aria-label="Dodaj składnik">${ic(PLUS)}</button></form><p class="n-err" role="status">${esc(errc)}</p>
      <h2 class="n-h2">Dieta</h2>${chips('diet', DI)}<h2 class="n-h2">${NC} też</h2>${chips('avoid', AV)}
      ${all ? `<h2 class="n-h2">W kosmetykach</h2>${chips('cosmetic', [])}` : '<button class="n-link" type="button" data-x="exall">Pokaż wszystkie możliwości</button>'}
      ${done('', up1 || '#/rodzina/' + id)}`, { nav: false });
  }
  const ex = (s, f) => { const i = s.indexOf('|'), id = s.slice(0, i), k = s.slice(i + 1); errc = ''; save(id, p => f(p, k)); N.flipRows(() => eats(id)); };
  act.hard = s => ex(s, (p, k) => { p.soft = p.soft.filter(x => x !== k); }); act.soft = s => ex(s, (p, k) => { p.soft.push(k); });
  act.exadd = s => ex(s, (p, k) => { const [g, v] = k.split(':'); p[g] = p[g].concat(v); A.announce('Dodano: ' + lab(g, v)); });
  act.exdel = s => ex(s, (p, k) => { const g = k.split(':')[0]; if (g === 'c') p.custom = p.custom.filter(c => 'c:' + fold(c) !== k); else if (p[g] && k.includes(':')) p[g] = p[g].filter(x => g + ':' + x !== k); else p.allergens = p.allergens.filter(x => x !== k); });
  act.exall = () => { all = true; A.render(); };
  document.addEventListener('submit', e => { if (e.target.id !== 'nCust') return; e.preventDefault(); const id = e.target.dataset.id, v = A.$('nCustI').value, cur = cleanProfile(who(id).p);
    // „orzechy” wpisane ręcznie to ten sam alergen co na liście: szuka go więcej słów niż własnego składnika.
    const known = PROFILE_OPTIONS.allergens.find(o => fold(o.label) === fold(v)); if (known && !cur.allergens.includes(known.key)) { act.exadd(id + '|allergens:' + known.key); const f = A.$('nCustI'); if (f) { f.value = ''; f.focus(); } return; }
    const pr = customProblem(v, cur.custom); if (pr) { errc = pr; eats(id); A.$('nCustI').value = v; A.$('nCustI').focus(); return; }
    errc = ''; save(id, p => { p.custom = p.custom.concat(cleanCustom(v)); }); N.flipRows(() => eats(id)); const f = A.$('nCustI'); if (f) { f.value = ''; f.focus(); } });

  /* ---------- Co jest ważne: od razu widać, jak zmieni się odpowiedź ---------- */
  const WN = { sugar: ['Mniej cukru'], salt: ['Mniej soli'], satfat: ['Mniej tłuszczu nasyconego'], processing: ['Mniej przetworzone'], fiber: ['Więcej błonnika'], protein: ['Więcej białka'], kcal: ['Mniej kalorii'], carbs: ['Mniej węglowodanów'], palm: ['Bez oleju palmowego'], sweeteners: ['Bez słodzików'], caffeine: ['Bez kofeiny'] };
  const SAMPLE = normalizeProduct({ code: '0', product_name_pl: 'Krem orzechowy z kakao', nutriscore_grade: 'e', nova_group: 4, additives_tags: ['en:e322'], ingredients_text_pl: 'cukier, olej palmowy, orzechy laskowe 13%, odtłuszczone mleko w proszku, kakao, emulgator: lecytyny (soja), wanilina.', nutriments: { sugars_100g: 56, 'saturated-fat_100g': 10.6, fat_100g: 31, salt_100g: 0.1, proteins_100g: 6, carbohydrates_100g: 57, 'energy-kcal_100g': 539, fiber_100g: 0 }, categories_hierarchy: ['en:spreads'] }, 'off');
  let full = false;
  function cares(id) {
    const w = who(id); if (!w) { A.go('#/rodzina'); return; } const p = cleanProfile(w.p), rs = p.watch.length ? reasons(SAMPLE, analyze(SAMPLE), { watch: p.watch }).sort((a, b) => 'warn mid yes'.indexOf(a.k) - 'warn mid yes'.indexOf(b.k)) : [], r = rs[0], k = r ? r.k : 'plain', hi = rs.filter(x => x.k === k);
    N.screen(V, 'wazne|' + id, `${top('Co jest ważne?', w.show === 'Ty' ? 'dla Ciebie' : 'dla: ' + w.show, '#/rodzina/' + id)}
      <p class="n-note">Tak zmieni się odpowiedź o kremie orzechowym:</p><div class="nt nt-${k} nt-wide n-demo" role="status"><span class="nt-t"><b>${esc(w.show)}</b><span>${esc(r ? N.tight(and(hi.slice(0, 2).map(x => x.why))) : 'niczego nie pilnujemy')}</span></span>${r ? sym(k) : ''}</div>
      <h2 class="n-h2">Wybierz do ${WATCH_MAX}</h2><p class="n-err" role="status">${full ? `Najwyżej ${WATCH_MAX}. Odznacz coś, żeby dodać.` : ''}</p>
      <div class="n-menu">${Object.keys(WN).map(x => { const on = p.watch.includes(x); return `<button type="button" data-x="watch" data-id="${id}|${x}" aria-pressed="${on}"><b>${WN[x][0]}</b>${on ? ic(CHECK) : ''}</button>`; }).join('')}</div>${done('', '#/rodzina/' + id)}`, { nav: false });
  }
  act.watch = s => { const [id, k] = s.split('|'), on = cleanProfile(who(id).p).watch.includes(k); full = !on && cleanProfile(who(id).p).watch.length >= WATCH_MAX; if (!full) save(id, p => { p.watch = on ? p.watch.filter(x => x !== k) : p.watch.concat(k); }); cares(id); const t = document.querySelector('.n-demo'); if (t && !full && !still()) { t.animate([{ transform: 'scale(.97)' }, { transform: 'none' }], { duration: 300, easing: N.h.EASE }); const s1 = t.querySelector('.ns'); if (s1) s1.animate([{ transform: 'scale(.4)' }, { transform: 'none' }], { duration: 420, easing: N.h.EASE }); } };

  /* ---------- Nowa osoba na jednym ekranie ---------- */
  let nw = null;
  function fresh() {
    nw = nw || { name: '', al: [], w: [], msg: '' }; const ALL = FIRST.concat(all ? PROFILE_OPTIONS.allergens.map(o => o.key).filter(k => !FIRST.includes(k)) : []);
    N.screen(V, 'nowa', `${top('Kogo pilnujemy?')}<label class="n-lab" for="nNew">Imię</label><input class="n-field" id="nNew" maxlength="30" autocomplete="off" value="${esc(nw.name)}" placeholder="np. Kuba"><p class="n-err" role="status">${esc(nw.msg)}</p>
      <h2 class="n-h2">Alergia</h2><div class="n-chips">${ALL.map(k => chip('nal', k, lab('allergens', k), nw.al.includes(k))).join('')}${all ? '' : '<button class="n-link" type="button" data-x="exall">więcej</button>'}</div>${nw.al.length ? '<p class="n-note">Przy alergii ostrzegamy też przed śladami.</p>' : ''}
      <h2 class="n-h2">Na co uważać</h2><div class="n-chips">${[['sugar', 'cukier'], ['salt', 'sól'], ['satfat', 'tłuszcz nasycony']].map(([k, t]) => chip('nwa', k, t, nw.w.includes(k))).join('')}</div>
      <p class="n-note">Dietę i resztę dodasz potem, na stronie tej osoby.</p><div class="n-foot">${btn('', 'Dodaj osobę', false, ' data-x="nadd"')}</div>`, { nav: false });
  }
  const flip = (l, k) => l.includes(k) ? l.filter(x => x !== k) : l.concat(k);
  act.nal = k => { nw.al = flip(nw.al, k); fresh(); }; act.nwa = k => { nw.w = flip(nw.w, k); fresh(); };
  document.addEventListener('input', e => { if (e.target.id === 'nNew' && nw) nw.name = e.target.value; });
  act.nadd = () => {
    const n = nw.name.replace(/[<>]/g, '').trim(); if (!n) { nw.msg = 'Wpisz imię albo pseudonim.'; fresh(); A.$('nNew').focus(); return; }
    const f = A.familyAdd(); if (!f) { A.toast('Jest już 5 osób.'); return; } f.name = n.slice(0, 30); f.p = cleanProfile({ allergens: nw.al, watch: nw.w }); A.saveFamily(); nw = null; A.track('n-osoba');
    A.toast('Pilnujemy: ' + f.name, `<a href="#/rodzina/${f.id}">Dodaj więcej</a>`); N.up('#/rodzina');
  };

  /* ---------- Sklepy ---------- */
  let msgS = '';
  function stores() {
    const my = A.myStores(), l = uniq(my.concat(STORES.map(s => s.key)));
    N.screen(V, 'sklepy', `${top('Sklepy', 'produkty z tych sklepów są wyżej')}<p class="n-err" role="status">${esc(msgS)}</p><div class="n-menu">${l.map(k => { const on = my.includes(k); return `<button type="button" data-x="store" data-id="${esc(k)}" aria-pressed="${on}" data-key="${esc(k)}"><b>${esc(A.storeLabel(k))}</b><svg class="n-star${on ? ' on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR}"/></svg></button>`; }).join('')}</div>
      <form class="n-inline" id="nStore" novalidate><input class="n-field" id="nStoreI" maxlength="40" autocomplete="off" placeholder="Inny sklep" aria-label="Nazwa sklepu"><button class="n-round" type="submit" aria-label="Dodaj sklep">${ic(PLUS)}</button></form><p class="n-note">Baza rzadko wie, w którym sklepie jest produkt. Brak sklepu nie znaczy, że go tam nie ma.</p>${done()}`, { nav: false });
  }
  act.store = k => { const my = A.myStores(), on = my.includes(k); msgS = !on && my.length >= 8 ? 'Najwyżej 8 sklepów. Odznacz któryś.' : ''; if (!msgS) A.setMyStores(on ? my.filter(x => x !== k) : my.concat(k)); N.flipRows(stores); };
  document.addEventListener('submit', e => { if (e.target.id !== 'nStore') return; e.preventDefault(); const v = A.$('nStoreI').value.trim(), k = v.length > 1 && A.addCustomStore(v), my = A.myStores(); msgS = !k ? 'Wpisz samą nazwę sklepu.' : my.length >= 8 && !my.includes(k) ? 'Najwyżej 8 sklepów. Odznacz któryś.' : ''; if (!msgS) A.setMyStores(uniq(my.concat(k))); N.flipRows(stores); window.scrollTo({ top: 0 }); });

  /* ---------- Ustawienia ---------- */
  const tg = (id, t, s, on) => `<button type="button" role="switch" aria-checked="${!!on}" data-x="set" data-id="${id}"><span><b>${t}</b><small>${s}</small></span><i class="n-sw"></i></button>`;
  function settings() {
    const s = A.settings, th = s.theme === 'light' || s.theme === 'dark' ? s.theme : 'auto';
    N.screen(V, 'ust', `${top('Ustawienia')}<div class="n-menu">${tg('sc', 'Tryb bez ocen', 'same fakty, alergie dalej ostrzegają', A.profile.noScores)}${tg('snd', 'Wibracja i dźwięk', 'sygnał po skanie, wibracja działa na Androidzie', s.sound !== false)}${tg('pic', 'Obrazki po zakupach', 'jeden po każdych zakupach', s.pics !== false)}${A.statsAvailable() ? tg('st', 'Pomoc w ulepszaniu', 'same liczby, bez osób, alergii i produktów', s.stats !== false) : ''}</div>
      <h2 class="n-h2">Kolory</h2><div class="n-seg" role="group" aria-label="Kolory">${[['auto', 'Jak telefon'], ['light', 'Jasne'], ['dark', 'Ciemne']].map(([k, t]) => `<button type="button" data-x="theme" data-id="${k}" aria-pressed="${th === k}">${t}</button>`).join('')}</div>
      <h2 class="n-h2">Wygląd</h2><div class="n-seg" role="group" aria-label="Wygląd"><button type="button" aria-pressed="true">Nowy</button><button type="button" data-n="look-old" aria-pressed="false">Stary</button></div><p class="n-note">W starym są karty i punkty. Osoby, listy i historia są w obu te same.</p>
      ${ask === 'wipe' ? `<div class="n-ask red" id="nWipe"><p><b>Usunąć wszystko?</b> Znikną osoby, listy, historia i obrazki. Są tylko w tym telefonie, więc nie da się ich odzyskać. Zdjęcia i opisy wysłane do bazy produktów zostaną w niej.</p>${btn('', 'Zostaw', true, ' data-x="noask"')}${btn('', 'Tak, usuń wszystko', false, ' data-x="wipe2"')}</div>` : btn('', 'Usuń wszystkie dane', true, ' data-x="wipe"')}
      <p class="n-note">Lupka ${esc(A.CFG.appVersion || '')}. Bez konta i bez reklam.</p>`);
    if (ask === 'wipe') { const w = A.$('nWipe'); w.scrollIntoView({ block: 'center' }); }
  }
  act.set = k => { const s = A.settings; if (k === 'sc') save('me', p => { p.noScores = !p.noScores; }); else { const key = { snd: 'sound', pic: 'pics', st: 'stats' }[k]; s[key] = s[key] === false; A.saveSettings(); if (k === 'snd' && s.sound) { A.sound('badge'); try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) { } } } settings(); };
  act.theme = (k, el) => { A.settings.theme = k === 'auto' ? undefined : k; A.saveSettings(); N.themeSwap(el, () => { N.theme(); settings(); }); };
  act.wipe = () => { ask = 'wipe'; settings(); }; act.wipe2 = (i, el) => { el.disabled = true; el.textContent = 'Usuwam…'; A.wipeAll(); };

  /* ---------- Jak Lupka ocenia ---------- */
  function how() {
    const T = THRESH, f = v => String(v).replace('.', ','), st = (k, t, s) => `<li>${sym(k)}<span><b>${t}</b>${s}</span></li>`;
    N.screen(V, 'ocena', `${top('Jak Lupka ocenia')}<p class="n-lead">Zawsze w tej kolejności:</p><ul class="n-steps">
      ${st('no', 'Alergen w składzie', 'Jest w składzie? Dalej nie szukamy: „Nie dla…”.')}${st('trace', 'Ślady alergenu', 'Gdy producent pisze „może zawierać”. Brak takiego wpisu nie znaczy, że śladów nie ma.')}${st('unk', 'Czy znamy cały skład', 'Gdy go brakuje, mówimy „nie wiemy” i prosimy o zdjęcie.')}${st('ask', 'Nic nie widać', 'Przy alergii prosimy jeszcze o sprawdzenie etykiety. Nigdy nie piszemy wtedy „pasuje”.')}${st('mid', 'Cukier, tłuszcz i sól', 'Według progów niżej, u osób, które ich pilnują.')}</ul>
      <section class="n-card"><h2>Ile to dużo w 100 g</h2><table class="n-th"><tr><th></th><th>mało</th><th>dużo</th></tr>${[['Cukier', 'sugars'], ['Tłuszcz nasycony', 'saturated-fat'], ['Sól', 'salt']].map(([t, k]) => `<tr><th>${t}</th><td>do ${f(T[k].food[0])} g</td><td>ponad ${f(T[k].food[1])} g</td></tr>`).join('')}</table><p class="n-how">Pomiędzy mówimy „średnio”. Progi pochodzą z brytyjskich zaleceń dla etykiet. Dla napojów są niższe.</p></section>
      <section class="n-card"><h2>Ocena składu na 100</h2><p class="n-how">Taka sama dla wszystkich: wartość odżywcza (Nutri-Score) to 60%, dodatki 30%, a stopień przetworzenia 10%.</p></section>
      <section class="n-card n-txts"><h2>Skąd dane</h2><p>Open Food Facts i Open Beauty Facts. Bazę tworzą ludzie, więc może się mylić.</p><h2>Pieniądze</h2><p>Producenci nie płacą nam za oceny ani za miejsce na liście.</p><h2>Prywatność</h2><p>Osoby, alergie i listy są tylko w tym telefonie. Publiczne jest tylko to, co wyślesz do bazy: zdjęcia i opisy produktów.</p><h2>To nie jest porada lekarska</h2><p>Lupka pomaga wybrać. Przy alergii decyduje etykieta.</p></section>
      <div class="n-menu"><a class="n-a" href="#/rodzina/prywatnosc"><b>Polityka prywatności</b>${ic(GO)}</a>${A.CFG.contactEmail ? `<a class="n-a" href="${esc(A.feedbackHref())}"><b>Napisz do nas</b>${ic(GO)}</a>` : ''}</div>`);
  }

  /* ---------- Polityka prywatności ----------
     4.0.3: treść bierzemy z ../privacy.html (jedno źródło, to samo co na stronie), a pokazujemy tutaj, w wyglądzie aplikacji. Bez sieci jest w pamięci telefonu. */
  let pol = null;
  function privacy() {
    const head = top('Prywatność', pol && pol !== 'err' ? pol.date : '', '#/rodzina/ocena'), show = b => { const o = document.querySelector('#' + V + ' .n'); N.screen(V, 'prywatnosc', head + b); if (o && o.dataset.v === 'prywatnosc' && !still()) document.querySelectorAll('#' + V + ' .n-pol').forEach(e => e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 210, easing: N.h.FADE })); };
    if (pol === 'err') { show(`<section class="n-none2 n-pol"><h2>Nie udało się wczytać treści</h2><p>Sprawdź połączenie. Pełny tekst jest też na stronie lupka.app/privacy.html.</p>${btn('', 'Spróbuj ponownie', false, ' data-x="polagain"')}</section>`); return; }
    if (pol) { show(`<section class="n-card n-txts n-pol">${pol.html}</section>`); return; }
    show('<section class="n-card n-pol" role="status"><p>Wczytuję…</p></section>');
    fetch('../privacy.html').then(r => r.ok ? r.text() : Promise.reject()).then(t => {
      const d = new DOMParser().parseFromString(t, 'text/html'), m = d.querySelector('main'), l = m ? [...m.querySelectorAll('section')] : []; if (!l.length) throw 0;
      m.querySelectorAll('script,style,iframe,img').forEach(e => e.remove()); m.querySelectorAll('*').forEach(e => [...e.attributes].forEach(a => { if (a.name !== 'href') e.removeAttribute(a.name); }));
      m.querySelectorAll('a').forEach(a => { const h = a.getAttribute('href') || ''; if (/usun-dane/.test(h)) a.setAttribute('href', '#/rodzina/ustawienia'); else if (/^https:/.test(h)) { a.target = '_blank'; a.rel = 'noopener'; } else if (!/^mailto:/.test(h)) a.removeAttribute('href'); });
      pol = { date: ((m.textContent.match(/Wersja z dnia ([\d.]+\d)/) || [])[0] || '').replace('Wersja', 'wersja'), html: l.map(s => { const h = s.querySelector('h2'), n = h ? h.textContent.trim() : 'Informacje'; if (h) h.remove(); return `<details><summary><b>${esc(n)}</b></summary>${s.innerHTML}</details>`; }).join('') };
    }).catch(() => { pol = 'err'; }).then(() => { if (A.current.screen === 'family' && lastArg === 'prywatnosc') privacy(); });
  }
  act.polagain = () => { pol = null; privacy(); };

  A.route('family', arg => {
    const [id, sec] = String(arg || '').split('/'), sub = { who, save, top, done, chip }; if (arg !== lastArg) { ask = ''; all = false; errc = msgS = ''; full = false; if (id !== 'nowa') nw = null; if (sec !== 'czego') up1 = ''; } lastArg = arg;
    if (!id) family(); else if (id === 'nowa') { if (A.family.length >= A.FAMILY_MAX) { A.go('#/rodzina'); return; } fresh(); } else if (id === 'sklepy') stores(); else if (id === 'ustawienia') settings(); else if (id === 'ocena') how(); else if (id === 'prywatnosc') privacy(); else if (sec === 'czego') eats(id); else if (sec === 'wazne') cares(id); else if (sec === 'zdrowie') N.needs(id, sub); else person(id);
  });
  let lastArg = null;

  /* ---------- Historia ---------- */
  const H = 'scr-history'; let ed = false, tab = '', rows = []; // tab: stale | ostatnie | pasuja
  const favs = () => (A.store.get('d-fav', []) || []).filter(x => x && x.name);
  const mine = () => A.family.length ? 'nam' : 'mi';
  function list() {
    const hist = (A.store.get('history', []) || []).filter(h => h && h.code), bought = Object.values(A.store.get('d-bought', {}) || {}).filter(x => x && x.code).sort((a, b) => b.at - a.at);
    const src = tab === 'pasuja' ? bought.concat(favs().filter(f => f.code), hist) : hist, seen = new Set(), out = [];
    src.forEach(x => { const k = x.code || 'n:' + fold(x.name); if (seen.has(k)) return; seen.add(k); const p = x.code && N.prodOf(x.code), b = p ? N.brief(p) : null; if (tab === 'pasuja' && (!b || !['ask', 'yes', 'mid'].includes(b.k))) return; out.push({ k, x, p, b }); });
    return out.slice(0, 60);
  }
  let need = '';
  function hist() {
    if (!tab) tab = favs().length ? 'stale' : 'ostatnie'; // kto nie ma jeszcze stałych, zaczyna od ostatnich
    const own = tab === 'stale' ? N.oursList({ ed }) : null; if (own) { rows = []; if (own.n < 1) ed = false; } else rows = list();
    const n = own ? own.n : rows.length, EMPTY = { ostatnie: ['Nic jeszcze nie sprawdzono', 'Zeskanuj produkt, a zostanie tu na później.'], pasuja: ['Jeszcze nic tu nie ma', 'Pokażemy tu sprawdzone produkty, w których nie widać przeszkód.'] }[tab] || [], can = tab !== 'pasuja' && n;
    if (!can) ed = false;
    N.screen(H, 'hist', `<header class="n-hd"><div class="n-hdt"><h1>${A.family.length ? 'Nasze' : 'Moje'}</h1></div>${can ? `<button class="n-pillb" type="button" data-x="hed">${ed ? 'Gotowe' : 'Usuń'}</button>` : ''}</header>
      <div class="n-seg" role="group" aria-label="Co pokazać">${[['stale', 'Stałe'], ['ostatnie', 'Ostatnie'], ['pasuja', 'Pasują ' + mine()]].map(([k, t]) => `<button type="button" data-x="htab" data-id="${k}" aria-pressed="${tab === k}">${t}</button>`).join('')}</div>
      ${own ? own.html : n ? `<ul class="n-list">${rows.map(r => { const onl = r.x.code ? Shelf.hasCode(A.shelves, r.x.code) : A.shelves.shelves.some(s => s.items.some(i => !i.checked && fold(i.name) === fold(r.x.name)));
        return N.row({ id: r.k, x: r.x.code ? 'hsee' : 'hadd', key: r.k, prod: r.p || { code: r.x.code, name: r.x.name, kind: r.x.kind || 'food', image: r.x.image, categories: r.x.categories && r.x.categories.length ? r.x.categories : [A.guessCategory(r.x.name)].filter(Boolean) }, name: r.x.name, b: r.b, sub: r.b ? null : '', right: ed ? N.rowBtn('hdel', r.k, X, 'Usuń: ' + r.x.name) : N.rowBtn('hadd', r.k, onl ? CHECK : PLUS, onl ? 'Już na liście: ' + r.x.name : 'Na listę: ' + r.x.name, onl ? 'on' : '') }); }).join('')}</ul>`
        : `<section class="n-none2"><h2>${EMPTY[0]}</h2><p>${EMPTY[1]}</p></section>`}
      ${ed && tab === 'ostatnie' ? (ask === 'hist' ? `<div class="n-ask red"><p><b>Usunąć wszystkie ostatnie?</b> Stałe i listy zostają bez zmian.</p><div class="n-two">${btn('', 'Zostaw', true, ' data-x="noask"')}${btn('', 'Tak, usuń', false, ' data-x="hall2"')}</div></div>` : btn('', 'Usuń wszystkie ostatnie', true, ' data-x="hall"')) : ''}
      ${ed ? '' : `<div class="n-grid n-more2"><button type="button" data-x="goto" data-id="#/historia/obrazki"><img src="img/n/koszyk.webp" alt=""><b>Obrazki z zakupów</b></button><button type="button" data-x="goto" data-id="#/uzupelnij"><img src="img/n/dzemy.webp" alt=""><b>Pomóż bazie</b></button></div>`}`);
    if (own) N.ours.fresh(); // stałe: świeże dane z bazy, żeby zauważyć zmianę składu
    // Brakujące dane dociągamy raz, w tle.
    const miss = rows.filter(r => r.x.code && !r.p && r.x.kind !== 'cosmetic').map(r => r.x.code).slice(0, 40), key = miss.join(); if (miss.length && key !== need && A.loadDetails && navigator.onLine !== false) { need = key; Promise.resolve(A.loadDetails(miss)).then(() => { if (A.current.screen === 'history' && !A.current.arg) hist(); }).catch(() => { }); }
  }
  act.htab = k => { tab = k; ed = false; ask = ''; hist(); }; act.hed = () => { ed = !ed; ask = ''; hist(); }; act.hall = () => { ask = 'hist'; hist(); };
  act.hall2 = () => { const was = A.store.get('history', []); A.store.set('history', []); ed = false; ask = ''; N.flipRows(hist); back = () => A.store.set('history', was); A.toast('Usunięto ostatnie.', UNDO, 7000); };
  let back = null; const UNDO = '<button class="toast-btn" type="button" data-x="hundo">Cofnij</button>';
  act.hundo = () => { if (back) back(); back = null; A.$('toast').hidden = true; if (A.current.screen === 'history') N.flipRows(hist); };
  act.hdel = k => { const key = 'history', was = A.store.get(key, []), r = rows.find(x => x.k === k); A.store.set(key, was.filter(x => (x.code || 'n:' + fold(x.name)) !== k)); back = () => A.store.set(key, was); N.flipRows(hist); A.toast('Usunięto: ' + (r ? r.x.name : ''), UNDO, 5000); };
  act.hsee = k => { A.go('#/p/' + k); };
  act.hadd = k => { const r = rows.find(x => x.k === k); if (!r) return; const was = JSON.stringify(A.shelves), a = Shelf.addItem(A.shelves, A.shelves.active, { name: r.x.name, code: r.x.code || undefined, categories: r.x.categories, qty: 1, unit: 'szt' }); if (a.error) { A.toast(a.error === 'full' ? 'Ta lista jest pełna.' : 'To już jest na liście.', '<a href="#/polki">Zobacz</a>'); return; } A.shelves = a.state; A.saveShelves(); hist(); back = () => { A.shelves = Shelf.load(JSON.parse(was)); A.saveShelves(); }; A.toast('Na liście: ' + r.x.name, UNDO, 5000); };

  function pictures() {
    const l = (A.store.get('d-obrazki', []) || []).slice(0, 60);
    N.screen(H, 'obr', `${top('Obrazki', l.length ? 'zostają, także po przerwie' : '', '#/historia')}${l.length ? `<div class="n-pics">${l.map(o => `<figure>${N.picture(o)}<figcaption>${esc(new Date(o.at).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' }))}</figcaption></figure>`).join('')}</div>` : `<section class="n-none2">${N.picture({ c: 0, i: ['pieczywo', 'mleko', 'koszyk'] })}<h2>Pierwszy czeka</h2><p>Po „Zakończ zakupy” ułożymy obrazek z tego, co było w koszyku.</p></section>`}`);
  }
  A.route('history', arg => { if (arg === 'obrazki') { pictures(); return; } if (/^zmiana\/\d+$/.test(arg || '')) { N.oursChange(arg.slice(7)); return; } if (arg === 'ulubione') arg = 'stale'; if (['stale', 'pasuja', 'ostatnie'].includes(arg)) tab = arg; ask = ''; hist(); });
  window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/historia')) { ed = false; ask = ''; } });

  /* ---------- Pomóż bazie ---------- */
  const F = 'scr-fill', what = k => and([k.includes('s') && 'składu', k.includes('w') && 'tabeli wartości'].filter(Boolean)); let fd = null, ftab = 'data', fm = 12, nm = null;
  function help() {
    const t = top('Pomóż bazie', '', '#/historia'), l = fd && fd !== 'err' ? (ftab === 'data' ? A.fill.todo(fd) : A.fill.names(fd)) : [];
    N.screen(F, 'fill', `${t}<section class="n-hero"><h2>${ftab === 'data' ? 'Przepisz skład ze zdjęcia' : 'Dodaj polską nazwę'}</h2><p>${ftab === 'data' ? 'Te produkty mają w bazie zdjęcie, ale nikt go nie przepisał. Nie musisz mieć ich w ręku: my odczytamy, Ty sprawdzisz.' : 'Te polskie produkty mają nazwę w innym języku, więc trudno je znaleźć.'}</p></section>
      <div class="n-seg" role="group" aria-label="Czego brakuje"><button type="button" data-x="ftab" data-id="data" aria-pressed="${ftab === 'data'}">Skład</button><button type="button" data-x="ftab" data-id="names" aria-pressed="${ftab === 'names'}">Polskie nazwy</button></div>
      ${!fd ? `<ul class="n-list" aria-hidden="true">${'<li class="nr n-sk"><span class="nr-pic"></span><i></i></li>'.repeat(5)}</ul>` : fd === 'err' ? `<section class="n-none2"><h2>Brak połączenia</h2><p>Nie udało się wczytać listy.</p>${btn('', 'Spróbuj ponownie', false, ' data-x="fagain2"')}</section>`
        : l.length ? `<ul class="n-list">${l.slice(0, fm).map(x => N.row({ id: x.c, x: ftab === 'data' ? 'fgo' : 'fname', prod: { code: x.c, name: x.n, kind: 'food', image: A.safeImg(x.i) || '', categories: [] }, name: x.n || x.c, sub: ftab === 'data' ? 'brakuje ' + what(x.k) : x.b || '', right: `<span class="nr-go">${ic(GO)}</span>` })).join('')}</ul>${l.length > fm ? '<button class="n-link n-morealt" type="button" data-x="fmore">Pokaż więcej</button>' : ''}` : '<section class="n-none2"><h2>Wszystko zrobione</h2><p>Nowe produkty pojawią się po cotygodniowej aktualizacji. Dziękujemy!</p></section>'}
      <div class="n-menu n-gap">${link('#/odkrycia', 'Moje odkrycia', 'co już dodane i co czeka')}</div><p class="n-note">Dane trafiają do Open Food Facts, otwartej bazy dla wszystkich.</p>`);
  }
  A.route('fill', () => { fm = 12; help(); if (!fd || fd === 'err') { fd = null; A.fill.list().then(d => { fd = d && Array.isArray(d.items) ? d : 'err'; if (A.current.screen === 'fill') help(); if (fd !== 'err') A.fill.check(fd).then(ch => { if (ch && A.current.screen === 'fill') help(); }); }); } });
  act.ftab = k => { ftab = k; fm = 12; help(); }; act.fmore = () => { fm += 20; help(); }; act.fagain2 = () => location.reload();
  act.fgo = c => { A.fillAuto = c; A.fillFrom = c; A.go('#/p/' + c); };
  act.fname = c => { nm = { c, msg: '' }; nameSheet(); };
  function nameSheet() { const x = A.fill.names(fd).find(y => y.c === nm.c); if (!x) { N.sheetEnd(); return; } N.sheet(`${N.sheetTop('Jaka jest polska nazwa?', 'W bazie: ' + x.n)}${A.safeImg(x.f) ? `<img class="n-shot" style="object-fit:contain;max-height:16rem" src="${esc(A.safeImg(x.f))}" alt="Przód opakowania">` : ''}<form id="nNameF" novalidate><input class="n-field" id="nNameI" maxlength="80" autocomplete="off" placeholder="np. Mus jabłkowy" aria-label="Polska nazwa z opakowania"></form><p class="n-err" role="status">${esc(nm.msg)}</p>${btn('', 'Wyślij', false, ' data-x="fsend"')}${btn('', 'Nie ma polskiej nazwy', true, ' data-x="fskip"')}`, { label: 'Polska nazwa', focus: '#nNameI', onShut: () => { if (A.current.screen === 'fill') help(); } }); }
  document.addEventListener('submit', e => { if (e.target.id === 'nNameF') { e.preventDefault(); act.fsend(); } });
  act.fskip = () => { A.fillDone(nm.c, []); N.sheetEnd(); };
  act.fsend = async () => {
    const i = A.$('nNameI'), v = i.value.replace(/\s+/g, ' ').trim(), x = A.fill.names(fd).find(y => y.c === nm.c), bad = v.length < 3 ? 'Wpisz nazwę z opakowania.' : A.nameProblem && A.nameProblem(v) || (fold(v) === fold(x.n) ? 'To ta sama nazwa co w bazie.' : ''), say = m => { nm.msg = m; nameSheet(); A.$('nNameI').value = v; A.$('nNameI').focus(); };
    if (bad) { say(bad); return; } const b = document.querySelector('#nSheet [data-x=fsend]'); b.disabled = true; b.textContent = 'Wysyłam…';
    const r = await A.fill.saveName(nm.c, v); if (!r.ok && r.error !== 'exists') { say(r.error === 'offline' ? 'Nie ma internetu. Spróbuj, gdy wróci.' : 'Nie udało się wysłać. Spróbuj za chwilę.'); return; }
    if (r.ok) A.award('name_added', { code: nm.c }); A.fillDone(nm.c, r.ok ? ['name'] : []); N.sheetEnd(() => A.toast(r.ok ? 'Wysłane. Dziękujemy!' : 'Ktoś już dodał tę nazwę. Dziękujemy!'));
  };

  /* ---------- Moje odkrycia ---------- */
  const DS = { pending: ['czeka na potwierdzenie przez inne osoby', 'M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14zM12 8v4l2.500 1.500'], confirmed: ['potwierdzone przez innych', CHECK], rejected: ['ktoś ma pod tym kodem inny produkt', 'M12 7v6M12 17v.100'] };
  function disc() {
    const l = Object.entries(A.disc.items || {}).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
    N.screen('scr-discoveries', 'odk', `${top('Moje odkrycia', '', '#/uzupelnij')}${l.length ? `<ul class="n-list">${l.map(([c, x]) => { const s = DS[x.status] || DS.pending; return `<li class="nr"><button class="nr-main" type="button" data-x="see" data-id="${esc(c)}"><span class="nr-pic">${ic(s[1])}</span><span class="nr-t"><b>${esc(x.name || c)}</b><small>${s[0]}</small></span></button></li>`; }).join('')}</ul>` : `<section class="n-none2"><h2>Jeszcze nic tu nie ma</h2><p>Gdy zeskanujesz coś, czego nie ma w bazie, możesz to dodać dla innych. Trzy zdjęcia wystarczą.</p></section>`}
      <label class="n-lab" for="nNick">Pseudonim, jeśli chcesz</label><input class="n-field" id="nNick" maxlength="24" autocomplete="off" placeholder="np. Szperacz" value="${esc(A.disc.nick || '')}"><p class="n-note">Widzą go osoby, które potwierdzają Twoje produkty. Bez niego zobaczą „inny odkrywca”.</p>
      <section class="n-card n-txts"><h2>Co jest publiczne</h2><p>Wysłane zdjęcia i dane trafiają do Open Food Facts, otwartej bazy. Zostają tam także po usunięciu danych z Lupki.</p></section>`);
  }
  A.route('discoveries', () => { disc(); if (A.discSync) Promise.resolve(A.discSync(true)).then(() => { if (A.current.screen === 'discoveries' && document.activeElement !== A.$('nNick')) disc(); }).catch(() => { }); });
  document.addEventListener('change', e => { if (e.target.id !== 'nNick') return; A.disc.nick = e.target.value.replace(/[<>]/g, '').trim().slice(0, 24); A.store.set('d-disc', A.disc); A.toast('Zapisano pseudonim.'); });

  /* ---------- Pierwsze uruchomienie: najpierw działanie, ustawienia później ---------- */
  A.route('start', () => {
    N.screen('scr-start', 'start', `<div class="n-lens n-hello" aria-hidden="true"><i class="n-handle"></i><i class="n-glass"><svg viewBox="0 0 120 70">${[4, 3, 6, 2, 5, 3, 2, 6, 3, 4].map((w, i) => `<rect x="${6 + i * 11}" width="${w}" height="70"/>`).join('')}</svg></i></div>
      <div class="n-sheet"><h1>Zeskanuj coś z kuchni</h1><p>Pokażemy, co jest w środku i czy pasuje Twojej rodzinie. Bez konta i bez ankiety.</p><div class="n-foot">${btn('', 'Skanuj', false, ' data-x="go1"')}${btn('', 'Najpierw dodam alergię', true, ' data-x="go2"')}<button class="n-link" type="button" data-x="go3">Bez skanowania, od listy zakupów</button></div></div>`, { nav: false, cls: 'n-navy' });
  });
  const begin = () => { A.store.set('onboarded', true); A.store.set('d-perm-asked', true); A.track('n-start'); };
  act.go1 = () => { begin(); N.reset('#/polki'); A.openScanner(); }; act.go2 = () => { begin(); up1 = '#/rodzina'; N.reset('#/rodzina/me/czego'); }; act.go3 = () => { begin(); N.reset('#/polki'); };
})();
