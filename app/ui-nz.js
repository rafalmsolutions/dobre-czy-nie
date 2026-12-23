/* Lupka – nowy wygląd (4.3.0): „Zdrowie i potrzeby”. Działa tylko z włączonym nowym wyglądem.
   Gotowe zestawy to skrót: zaznaczają pozycje „Co jest ważne” (mniej) i „Warto wybierać”. Nazwy mówią o jedzeniu, nie o chorobach.
   Wybór zostaje w telefonie: nie trafia do statystyk ani do udostępnianej listy. */
'use strict';
(() => {
  const A = App, N = A.N; if (!N.on) return;
  const esc = A.esc, { and, low, uniq, few, sym, ic, CHECK, reasons, sortR, plusOf, plusLine, still, typo } = N.h, act = N.act;
  const LESS = { salt: 'sól', satfat: 'tłuszcz nasycony', sugar: 'cukier' };
  const S = (name, art, cats, ing, n) => ({ art, p: normalizeProduct({ code: '0', product_name_pl: name, ingredients_text_pl: ing, categories_hierarchy: cats, nutriments: { sugars_100g: n[0], salt_100g: n[1], 'saturated-fat_100g': n[2], fat_100g: n[3], fiber_100g: n[4] } }, 'off') });
  const DEMO = [
    S('Chleb razowy', 'pieczywo', ['en:breads'], 'mąka żytnia razowa, woda, sól', [2, 1.1, 0.3, 2, 8.5]),
    S('Makrela wędzona', 'ryby', ['en:fishes', 'en:mackerels'], 'makrela, sól, dym wędzarniczy', [0, 2.1, 5.5, 22, 0]),
    S('Płatki owsiane', 'platki', ['en:breakfast-cereals'], 'płatki owsiane', [1, 0, 1.2, 7, 10]),
    S('Płatki z miodem', 'platki', ['en:breakfast-cereals'], 'pszenica pełnoziarnista, cukier, miód', [25, 0.6, 0.5, 3, 7]),
    S('Parówki', 'parowki', ['en:sausages'], 'mięso wieprzowe, woda, sól', [0.8, 2.2, 8.5, 24, 0])
  ];
  let demo = 0, full = false, last = '', H = null;
  N.needsLine = p => { const l = NEEDS.filter(n => (p.needs || []).includes(n.key)); return l.length ? (l.length > 1 ? few(l.map(n => low(n.label)), 2) : low(l[0].label)) : 'mniej soli, lepsze tłuszcze, mniej cukru'; };

  N.needs = (id, h) => {
    H = h; const w = h.who(id); if (!w) { A.go('#/rodzina'); return; } if (last !== id) { last = id; full = false; demo = 0; }
    const p = cleanProfile(w.p), my = p.needs || [], on = NEEDS.filter(n => my.includes(n.key)), less = uniq(on.flatMap(n => n.watch)).filter(k => LESS[k]), fib = on.some(n => n.watch.includes('fiber'));
    const more = (fib ? [['w', 'fiber', 'błonnik']] : []).concat(uniq(on.flatMap(n => n.plus)).filter(k => !(fib && k === 'fiber')).map(k => ['p', k, PLUS[k]]));
    const d = DEMO[demo], rs = sortR(reasons(d.p, analyze(d.p), { watch: p.watch })), r = p.watch.length ? rs[0] : { k: 'yes', why: 'bez uwag' }, hi = p.watch.length ? rs.filter(x => x.k === r.k) : [r];
    const salt = p.watch.includes('salt'), fibre = p.watch.includes('fiber') || (p.plus || []).some(k => ['fiber', 'grain', 'beans'].includes(k));
    N.screen('scr-family', 'zdr|' + id, `${h.top('Zdrowie i potrzeby', w.show === 'Ty' ? 'dla Ciebie' : 'dla: ' + w.show, '#/rodzina/' + id)}
      <p class="n-note">Na co ${id === 'me' ? 'uważasz' : 'uważać'}? Można wybrać kilka.</p><p class="n-err" role="status">${full ? `Pilnujemy najwyżej ${WATCH_MAX} rzeczy naraz. Odznacz coś w „Co jest ważne”.` : ''}</p>
      <div class="n-menu">${NEEDS.map(n => { const a = my.includes(n.key); return `<button type="button" data-x="need" data-id="${esc(id)}|${n.key}" aria-pressed="${a}"><span><b>${n.label}</b>${n.hint ? `<small>${n.hint}</small>` : ''}</span>${a ? ic(CHECK) : ''}</button>`; }).join('')}</div>
      ${on.length ? `<h2 class="n-h2">Tak zmienią się odpowiedzi</h2><div class="n-demos" role="group" aria-label="Przykładowe produkty">${DEMO.map((x, i) => `<button type="button" data-x="needdemo" data-id="${i}" aria-pressed="${i === demo}"><img src="img/n/${x.art}.webp" alt="">${esc(x.p.name)}</button>`).join('')}</div>
      <div class="nt nt-${r.k} nt-wide n-demo" role="status"><span class="nt-t"><b>${esc(w.show)}</b><span>${esc(N.tight(and(uniq(hi.map(x => x.why)).slice(0, 2))))}</span>${plusLine(plusOf(d.p, p, rs))}</span>${sym(r.k)}</div>
      ${less.length ? `<h2 class="n-h2">Mniej</h2><div class="n-chips">${less.map(k => h.chip('needw', id + '|' + k, LESS[k], p.watch.includes(k))).join('')}</div>` : ''}
      <h2 class="n-h2">Warto wybierać</h2><div class="n-chips">${more.map(([t, k, l]) => h.chip(t === 'w' ? 'needw' : 'needp', id + '|' + k, l, t === 'w' ? p.watch.includes(k) : (p.plus || []).includes(k))).join('')}</div><p class="n-note">Stuknij, żeby coś wyłączyć.</p>
      ${salt || fibre ? `<div class="n-caution">${sym('warn')}<div><b>Najpierw zapytaj lekarza, jeśli:</b><ul>${salt ? '<li>masz chorobę nerek albo bierzesz leki, a chcesz kupić sól z potasem</li>' : ''}${fibre ? '<li>masz chorobę żołądka lub jelit, bo więcej błonnika może Ci wtedy nie służyć</li>' : ''}</ul></div></div>` : ''}` : ''}
      <section class="n-card n-txts"><h2>Masz zalecenia od lekarza?</h2><p>Trzymaj się ich, nawet jeśli Lupka pokazuje coś innego. To ogólne wskazówki o jedzeniu. Lupka nie jest wyrobem medycznym, niczego nie rozpoznaje i nie leczy.</p><h2>Skąd te zasady</h2><p>Zebraliśmy je sami, bez udziału dietetyka, z materiałów <a href="https://ncez.pzh.gov.pl/" target="_blank" rel="noopener">Narodowego Centrum Edukacji Żywieniowej</a>. Ile to „dużo”, opisuje <a href="#/rodzina/ocena">Jak Lupka ocenia</a>.</p><h2>Kto to widzi</h2><p>Nikt poza Tobą. Wybór zostaje w tym telefonie, a w sklepie pokazujemy tylko powód, np. „dużo soli”.</p></section>${h.done('', '#/rodzina/' + id)}`, { nav: false });
  };
  function change(id, f, move) {
    const bar = document.querySelector('.n-demos'), x = bar ? bar.scrollLeft : 0; f(); N.needs(id, H);
    const b2 = document.querySelector('.n-demos'); if (b2) b2.scrollLeft = x;
    const t = document.querySelector('.n-demo'); if (!t || full || !move || still()) return;
    t.animate([{ transform: 'scale(.97)' }, { transform: 'none' }], { duration: 300, easing: N.h.EASE }); const s = t.querySelector('.ns'); if (s) s.animate([{ transform: 'scale(.4)' }, { transform: 'none' }], { duration: 420, easing: N.h.EASE });
  }
  const two = s => s.split('|'), flip = (l, k) => l.includes(k) ? l.filter(x => x !== k) : l.concat(k);
  act.need = s => { const [id, k] = two(s); change(id, () => { const t = cleanProfile(H.who(id).p); full = !toggleNeed(t, k); if (!full) H.save(id, p => Object.assign(p, { needs: t.needs, watch: t.watch, plus: t.plus, nw: t.nw })); }, true); };
  act.needw = s => { const [id, k] = two(s); change(id, () => { const p0 = cleanProfile(H.who(id).p); full = !p0.watch.includes(k) && p0.watch.length >= WATCH_MAX; if (!full) H.save(id, p => { p.watch = flip(p.watch, k); p.nw = uniq((p.nw || []).concat(k)); }); }, true); };
  act.needp = s => { const [id, k] = two(s); change(id, () => { full = false; H.save(id, p => { p.plus = flip(p.plus || [], k); }); }, true); };
  act.needdemo = i => { demo = +i || 0; change(last, () => { }, true); };
})();
