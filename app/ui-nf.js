/* Lupka – „Pokaż skład” (4.4.0): skład ze zdjęcia, gdy baza go nie zna.
   Aparat w Lupce → odczyt w telefonie (dwa razy) → odpowiedź na zdjęciu albo jedno pytanie → zapis w telefonie.
   Zdjęcie trafia do Open Food Facts tylko po osobnej zgodzie na ekranie „Wysłać to zdjęcie?”. Logika odczytu: label.js. */
'use strict';
(() => {
  const A = App, N = A.N; if (!N.on) return;
  const esc = A.esc, { and, uniq, sym, ic, X, GO, CHECK, still, allergyItems } = N.h;
  const APAR = '<svg class="n-cam-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3.500l1.500-2.500h6L16.500 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.500"/></svg>', TORCH = 'M9 3h6l-1 6h3l-7 12 1.500-8H8z';
  const F = N.photo = {}, MAX = 2000;
  let s = null; // { cur, el, st, stream, pic: canvas, res, ask: [], text, light, tooSmall, seen }
  let shot = null; // ostatnie zdjęcie, tylko w pamięci: { code, blob, text, base, sent }
  F.btn = label => `<button class="n-btn" type="button" data-n="photo">${APAR}${label}</button>`;
  const file = label => `<span class="n-btn n-file">${label}<input type="file" id="nShot" accept="image/*" capture="environment" aria-label="${label}"></span>`;
  const b = (f, t, c) => `<button class="n-btn${c ? ' ' + c : ''}" type="button" data-f="${f}">${t}</button>`, two = (l, r) => `<div class="n-two">${l}${r}</div>`;

  /* ---------- Czytnik: ładuje się już przy otwarciu aparatu, żeby po zdjęciu nie czekać ---------- */
  let reader = null, onStep = null, idle = 0;
  function warm(lang) {
    clearTimeout(idle); if (reader && reader.lang === lang) return reader.p; drop();
    const r = { lang, p: A.loadScript([TESSERACT_URL]).then(() => Tesseract.createWorker(lang, 1, { logger: m => { if (m.status === 'recognizing text' && onStep) onStep(m.progress); } })) };
    r.p.catch(() => { if (reader === r) reader = null; }); reader = r; return r.p;
  }
  function drop() { if (reader) reader.p.then(w => w.terminate()).catch(() => { }); reader = null; }

  /* ---------- Obraz ---------- */
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  function scaled(src, max) { const k = Math.min(1, max / Math.max(src.width, src.height)), c = canvas(src.width * k, src.height * k); c.getContext('2d', { willReadFrequently: true }).drawImage(src, 0, 0, c.width, c.height); return c; }
  /* Wyrównane światło: każdy punkt względem średniej jasności okolicy. Jasne litery na ciemnym tle odwracamy. */
  function even(src) {
    const k = Math.min(2.2, 2400 / Math.max(src.width, src.height)), c = canvas(src.width * k, src.height * k), W = c.width, H = c.height, x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, W, H); const im = x.getImageData(0, 0, W, H), d = im.data, g = new Uint8Array(W * H), sum = new Uint32Array((W + 1) * (H + 1));
    let dark = 0, n = 0; for (let i = 0; i < g.length; i++) { g[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; if (i % 97 === 0) { n++; if (g[i] < 110) dark++; } }
    for (let y = 0, i = 0; y < H; y++) { let row = 0; for (let xx = 0; xx < W; xx++, i++) { row += g[i]; sum[(y + 1) * (W + 1) + xx + 1] = sum[y * (W + 1) + xx + 1] + row; } }
    const R = Math.round(Math.max(W, H) / 45), sign = dark / n > .6 ? -1 : 1;
    for (let y = 0; y < H; y++) { const y0 = Math.max(0, y - R), y1 = Math.min(H, y + R + 1); for (let xx = 0; xx < W; xx++) { const x0 = Math.max(0, xx - R), x1 = Math.min(W, xx + R + 1), m = (sum[y1 * (W + 1) + x1] - sum[y0 * (W + 1) + x1] - sum[y1 * (W + 1) + x0] + sum[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0)), i = y * W + xx, v = 215 + sign * (g[i] - m) * 2.4; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v < 0 ? 0 : v > 255 ? 255 : v; } }
    x.putImageData(im, 0, 0); return c;
  }
  F.even = even;
  /* Czy litery są dość duże: w 48 wierszach obrazu mierzymy odstęp między kreskami liter, najpierw w całej ramce, potem gęściej tam, gdzie jest tekst.
     Zwraca { n: ile kresek, p: typowy odstęp w punktach }. */
  function pitch(draw, W, H) {
    const a = strokes(draw, W, 0, H), on = a.rows.map((x, i) => x.length > 7 ? i : -1).filter(i => i >= 0); if (!on.length) return { n: 0, p: 0 };
    const st = H / 48, y0 = Math.max(0, (on[0] - 1) * st), z = strokes(draw, W, y0, Math.min(H, (on[on.length - 1] + 2) * st) - y0), out = z.rows.filter(x => x.length > 7).flat().sort((x, y) => x - y); return { n: out.length, p: out.length ? out[out.length >> 1] : 0 };
  }
  let ph = 0; // za każdym razem inne wiersze, żeby nie trafiać ciągle między linie tekstu
  function strokes(draw, W, Y, H) {
    ph = (ph + .37) % 1;
    const R = 48, c = strokes.c || (strokes.c = canvas(1, 1)); c.width = W; c.height = R; const x = c.getContext('2d', { willReadFrequently: true });
    for (let i = 0; i < R; i++) draw(x, Math.floor(Y + (i + (i * .618 + ph) % 1) * H / R), i);
    const d = x.getImageData(0, 0, W, R).data, rows = [], win = 24;
    for (let r = 0; r < R; r++) {
      const at = i => { const o = (r * W + i) * 4; return d[o] * .3 + d[o + 1] * .59 + d[o + 2] * .11; }; let sum = 0, cnt = 0, on = false, last = -99; const out = []; rows.push(out);
      const v = new Float32Array(W); for (let i = 0; i < W; i++) v[i] = at(i); for (let i = 0; i < Math.min(win, W); i++) { sum += v[i]; cnt++; }
      for (let i = 0; i < W; i++) { if (i + win < W) { sum += v[i + win]; cnt++; } if (i - win - 1 >= 0) { sum -= v[i - win - 1]; cnt--; } const df = Math.abs(sum / cnt - v[i]) > 22 && (sum / cnt > v[i]); if (df && !on) { if (i - last < 40) out.push(i - last); last = i; } on = df; }
    }
    return { rows };
  }
  F.pitch = pitch;
  const SMALL = 7, ENOUGH = 100;
  function sharp(c) { const k = scaled(c, 700), w = k.width, h = k.height, d = k.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data; let e = 0; for (let y = 1; y < h; y += 2) for (let x = 1; x < w; x++) { const i = (y * w + x) * 4 + 1, q = d[i] - d[i - 4]; e += q * q; } return e; }

  /* ---------- Ekran ---------- */
  const alive = me => s && s === me && me.el.isConnected;
  function stopCam(me) { me = me || s; if (!me) return; clearTimeout(me.tick); if (me.stream) me.stream.getTracks().forEach(t => t.stop()); me.stream = null; const v = me.el && me.el.querySelector('video'); if (v) v.srcObject = null; }
  F.stop = () => { if (!s) return; stopCam(); s = null; clearTimeout(idle); idle = setTimeout(drop, 60000); };
  /* Otwiera aparat (od razu z plikiem, gdy telefon dał tylko zwykłe zdjęcie). Wołane z ui-n.js przy rysowaniu widoku „r”. */
  F.view = cur => {
    if (s && s.cur === cur && s.el.isConnected) return;
    F.stop(); N.put('r|' + cur.prod.code, `<div class="n-cam"><div class="n-eye"><video playsinline muted></video><div class="n-pic0"></div><div class="n-aim"></div><div class="n-cam-top"><button class="n-round" type="button" data-n="back" aria-label="Zamknij">${ic(X)}</button><button class="n-round" type="button" data-f="torch" aria-pressed="false" aria-label="Latarka" hidden>${ic(TORCH)}</button></div></div><div class="n-sheet"></div></div>`, { navy: true });
    s = { cur, el: document.querySelector('#scr-product .n-cam'), st: '', kind: cur.prod.kind || 'food' };
    s.lang = s.kind === 'cosmetic' ? 'eng' : 'pol';
    const items = A.activeRows().flatMap(r => allergyItems(cleanProfile(r.p)));
    s.items = s.kind === 'cosmetic' ? [] : [...new Map(items.map(i => i.own ? { own: true, key: i.key, word: i.gen } : { key: i.key }).map(i => [i.key, i])).values()];
    camera(s);
  };
  const sheet = (me, st, html) => { me.st = st; me.el.dataset.st = st; const x = me.el.querySelector('.n-sheet'); x.innerHTML = html; N.h.typo(x); if (!still()) x.animate([{ transform: 'translateY(28px)', opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: N.h.EASE }); const h = x.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } place(me); };
  const HINT = { go: ['Teraz pokaż skład', 'Zmieść w\u00a0ramce całość, od „Składniki” do „może zawierać”.'], small: ['Podejdź bliżej', 'Litery są za małe, telefon ich nie przeczyta.'] };
  function hint(me, k) { if (me.hint === k) return; me.hint = k; const t = HINT[k === 'small' ? 'small' : 'go'], h = me.el.querySelector('.n-sheet h1'), p = me.el.querySelector('.n-sheet p'); me.el.classList.toggle('ok', k === 'ok'); if (h && p && h.textContent !== t[0]) { h.textContent = t[0]; p.textContent = t[1]; } }

  async function camera(me) {
    me.pic = me.res = null; me.text = ''; me.hint = ''; me.el.querySelector('.n-pic0').innerHTML = ''; me.el.classList.remove('ok');
    sheet(me, 'cel', `<h1>${HINT.go[0]}</h1><p role="status">${HINT.go[1]}</p><div class="n-shoot"><button class="n-pilb" type="button" data-n="type">Wpiszę</button><button class="n-shut" type="button" data-f="shoot" aria-label="Zrób zdjęcie składu" disabled></button><span></span></div>`);
    warm(me.lang).catch(() => { });
    const no = () => { if (alive(me) && me.st === 'cel') sheet(me, 'brak', `<h1>Zrób zdjęcie składu</h1><p>Lupka nie ma teraz dostępu do aparatu. Zrób zwykłe zdjęcie, całość od „Składniki” do „może zawierać”.</p>${file('Zrób zdjęcie')}<button class="n-btn sec" type="button" data-n="type">Wpiszę ręcznie</button>`); };
    if (!A.cam || !A.cam.ok() || await A.cam.state() === 'denied') return no();
    let st = null; try { st = await A.cam.open(true); } catch (e) { return no(); }
    if (!alive(me) || me.st !== 'cel') { st.getTracks().forEach(t => t.stop()); return; }
    me.stream = st; const v = me.el.querySelector('video'), tr = st.getVideoTracks()[0]; v.srcObject = st; try { await v.play(); } catch (e) { }
    if (!alive(me) || !me.stream) return;
    let caps = {}; try { caps = tr.getCapabilities ? tr.getCapabilities() : {}; } catch (e) { }
    const t = me.el.querySelector('[data-f=torch]'); t.hidden = !caps.torch; if (caps.torch && me.light) torch(me, true);
    if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) { try { await tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch (e) { } }
    const go = me.el.querySelector('.n-shut'); if (go) go.disabled = false; look(me);
  }
  async function torch(me, on) { const tr = me.stream && me.stream.getVideoTracks()[0]; if (!tr) return; try { await tr.applyConstraints({ advanced: [{ torch: on }] }); me.light = on; me.el.querySelector('[data-f=torch]').setAttribute('aria-pressed', String(on)); } catch (e) { A.toast('Latarka nie jest dostępna.'); } }
  /* Widoczny kawałek obrazu z aparatu (wideo wypełnia pole i jest przycięte po bokach). */
  function seen(me) { const v = me.el.querySelector('video'), r = v.getBoundingClientRect(), k = Math.max(r.width / v.videoWidth, r.height / v.videoHeight), w = r.width / k, h = r.height / k; return { v, x: (v.videoWidth - w) / 2, y: (v.videoHeight - h) / 2, w, h }; }
  function look(me) {
    clearTimeout(me.tick); if (!alive(me)) { stopCam(me); return; } if (me.st !== 'cel' || !me.stream) return;
    const v = me.el.querySelector('video');
    if (v.videoWidth && !document.hidden) {
      const q = seen(me), a = me.el.querySelector('.n-aim').getBoundingClientRect(), r = v.getBoundingClientRect(), k = q.w / r.width, fx = q.x + (a.left - r.left) * k, fy = q.y + (a.top - r.top) * k, fw = Math.round(a.width * k), fh = a.height * k;
      try {
        const m = pitch((x, y, i) => x.drawImage(v, fx, fy + y, fw, 1, 0, i, fw, 1), fw, fh), now = m.n < ENOUGH ? 'go' : m.p < SMALL * Math.max(1, fw / MAX) ? 'small' : 'ok';
        me.runs = now === me.was ? me.runs + 1 : 1; me.was = now; if (me.runs >= (now === 'go' ? 4 : 2)) hint(me, now); // napis zmienia się dopiero po kilku takich samych pomiarach
      } catch (e) { }
    }
    me.tick = setTimeout(() => look(me), 450);
  }
  /* Z trzech klatek bierzemy najostrzejszą: ręka zwykle drgnie przy stuknięciu. */
  async function shoot(me) {
    const v = me.el.querySelector('video'); if (!me.stream || !v.videoWidth || me.busy) return; me.busy = true; me.tooSmall = me.hint === 'small'; clearTimeout(me.tick); let best = null, top = -1;
    for (let i = 0; i < 3; i++) { if (i) await new Promise(r => setTimeout(r, 110)); if (!alive(me)) return; const q = seen(me), c = canvas(q.w, q.h); c.getContext('2d', { willReadFrequently: true }).drawImage(v, q.x, q.y, q.w, q.h, 0, 0, c.width, c.height); const e = sharp(c); if (e > top) { top = e; best = c; } }
    me.busy = false; if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { }
    freeze(me, best); stopCam(me); read(me);
  }
  F.file = async f => { const me = s; if (!me) return; try { const c = await A.downscale(f, 2600); if (!alive(me)) return; stopCam(me); me.tooSmall = false; freeze(me, c); read(me); } catch (e) { if (alive(me)) bad(me, 'fail'); } };
  function freeze(me, c) { me.pic = c; const box = me.el.querySelector('.n-pic0'); box.innerHTML = ''; c.className = 'n-frozen'; box.append(c); const m = document.createElement('div'); m.className = 'n-marks'; box.append(m); box.style.width = c.width + 'px'; box.style.height = c.height + 'px'; box.style.transition = 'none'; me.focus = null; me.st = 'czyta'; place(me); void box.offsetWidth; box.style.transition = ''; }

  /* ---------- Odczyt ---------- */
  const pass = (d, c) => { const box = x => x && x.bbox && x.bbox.x1 > x.bbox.x0 ? [x.bbox.x0 / c.width, x.bbox.y0 / c.height, x.bbox.x1 / c.width, x.bbox.y1 / c.height] : null; return { text: d.text || '', conf: d.confidence == null ? 100 : d.confidence, words: (d.words || []).filter(w => w && w.text).map(w => ({ t: w.text, c: w.confidence, b: box(w) })), lines: (d.lines || []).filter(w => w && w.text).map(w => ({ t: w.text, b: box(w) })) }; };
  F.recognize = async (pic, lang, step) => {
    const w = await warm(lang), out = [], srcs = [() => scaled(pic, MAX), () => even(pic)];
    for (let i = 0; i < 2; i++) { const c = srcs[i](); onStep = p => step && step((i + p) / 2); const r = await w.recognize(c); out.push(pass(r.data, c)); } onStep = null; return out;
  };
  async function read(me) {
    sheet(me, 'czyta', '<h1>Czytam skład…</h1><p role="status">Robi to telefon. Zdjęcie nigdzie nie jest wysyłane.</p><div class="n-prog" role="progressbar" aria-label="Czytanie składu"><i id="nBar"></i></div>');
    let stuck = 0;
    try {
      const own = me.items.filter(i => i.own).map(i => i.word), t0 = Date.now();
      const passes = await Promise.race([F.recognize(me.pic, me.lang, p => { const x = me.el.querySelector('#nBar'); if (x) x.style.width = Math.round(10 + p * 90) + '%'; }), new Promise((r, j) => { stuck = setTimeout(() => { drop(); j(new Error('czas')); }, 90000); })]);
      clearTimeout(stuck); me.ms = Date.now() - t0; if (!alive(me)) return;
      me.res = Label.merge(passes, own); if (me.res.bad) return bad(me);
      me.text = me.res.text; me.ask = Label.doubts(me.res, me.items);
      if (me.cur.missing && (fold(me.text).match(/\b(aqua|parfum|glycerin|sodium laureth|cetearyl|phenoxyethanol|limonene|linalool|tocopherol|cocamidopropyl)\b/g) || []).length > 1) { me.kind = 'cosmetic'; me.ask = []; }
      next(me);
    } catch (e) { clearTimeout(stuck); if (alive(me)) bad(me, 'fail'); }
  }
  function bad(me, why) {
    marks(me, []);
    sheet(me, 'zle', why === 'fail' ? `<h1>Odczyt nie zadziałał</h1><p role="status">Do pierwszego odczytu potrzebny jest internet. Możesz też wpisać skład ręcznie.</p>${b('again', 'Jeszcze raz')}<button class="n-btn sec" type="button" data-n="type">Wpiszę ręcznie</button>`
      : `<h1>Nie da się przeczytać</h1><p role="status">${me.tooSmall ? 'Litery są za małe. Podejdź bliżej i\u00a0oprzyj opakowanie.' : 'Za ciemno albo telefon drgnął. Włącz światło i\u00a0oprzyj opakowanie.'}</p>${b('again', 'Jeszcze raz')}<button class="n-btn sec" type="button" data-n="type">Wpiszę ręcznie</button>`);
  }
  /* Odpowiedź liczy ten sam kod co po skanie, więc zdjęcie i ekran odpowiedzi nigdy się nie różnią. */
  function verdict(me) {
    const p = Object.assign({}, me.cur.prod, { kind: me.kind, source: 'local', via: 'photo', ingredients: me.text }), c = { prod: p, an: analyze(p) }, W = { no: 0, trace: 1 };
    const l = N.people(c).filter(x => x.al && (x.k === 'no' || x.k === 'trace')).sort((x, y) => W[x.k] - W[y.k]); return l.length ? { l, k: l[0].k, head: N.headOf(c, l, A.activeRows().length === 1) } : null;
  }
  function next(me) {
    const d = me.ask[0];
    if (d) { marks(me, d.box ? [d.box] : [], 'py'); sheet(me, 'slowo', `<h1>Czy tu jest napis „${esc(d.ask)}”?</h1><p>Telefon nie jest pewny tego jednego słowa. Spójrz na opakowanie.</p>${two(b('word-no', 'Nie, co innego', 'sec'), b('word-yes', d.ask.length < 10 ? 'Tak, ' + esc(d.ask) : 'Tak, jest'))}${b('word-dk', 'Nie da się przeczytać', 'quiet')}`); return; }
    const v = verdict(me);
    if (v) {
      const keys = uniq(v.l.filter(x => x.k === v.k).flatMap(x => x.rs.filter(r => r.k === v.k && r.al).map(r => r.key))), its = me.items.filter(i => keys.includes(i.key) || keys.includes(i.word)), hit = (its.length ? its : me.items).flatMap(i => me.res.passes.map(p => join(Label.hits(p, i).map(w => w.b).filter(Boolean))).find(x => x.length) || []);
      marks(me, hit, v.k === 'no' ? 'zn' : 'py'); const top = v.l[0], many = v.l.filter(x => x.k === v.k);
      sheet(me, 'jest', `<div class="n-said nt-${v.k}"><div><h1>${esc(v.head)}</h1><p>${esc(uniq(many.map(x => { const r = x.rs.find(y => y.k === v.k && y.al); return v.k === 'no' && r ? (/^są/.test(r.solo) ? 'są ' : 'jest ') + x.why : x.why; })).slice(0, 2).join(', '))}</p></div>${sym(v.k)}</div>${b('save', 'Pokaż całą odpowiedź')}${b('again', 'Zrób jeszcze raz', 'sec')}`); return;
    }
    const p0 = me.res.passes.find(p => p.lines.some(l => l.b)) || { lines: [] }, zone = Label.area(p0), un = Label.unread(p0, me.res.passes.filter(p => p !== p0), zone); marks(me, zone, 'ca', join(un));
    const g = uniq(A.activeRows().flatMap(r => allergyItems(cleanProfile(r.p)).map(i => i.own ? '„' + i.gen + '”' : i.gen))), box = me.el.querySelector('.n-marks').children.length;
    sheet(me, 'caly', `<h1>Czy ${box ? 'zaznaczony jest' : 'na zdjęciu jest'} cały skład?</h1><p>${me.kind !== 'cosmetic' && g.length ? `Nie widać na nim ${esc(g.length > 3 ? g.slice(0, 3).join(', ') + ' i\u00a0innych' : and(g))}. ` : ''}${un.length ? 'Telefon nie jest pewny słów w\u00a0żółtych ramkach. Sprawdź je na opakowaniu.' : 'Jeśli coś się nie zmieściło, możemy tego nie zauważyć.'}</p>${two(b('again', 'Nie, jeszcze raz', 'sec'), b('save', 'Tak, cały'))}`);
  }
  /* Sąsiednie słowa w jednej linii łączymy w jedno zaznaczenie. */
  function join(l) { const out = []; l.sort((x, y) => x[1] - y[1] || x[0] - y[0]).forEach(q => { const h = q[3] - q[1], p = out.find(o => Math.abs((o[1] + o[3]) - (q[1] + q[3])) < h && q[0] - o[2] < h * 1.2 && o[0] - q[2] < h * 1.2); if (p) { p[0] = Math.min(p[0], q[0]); p[1] = Math.min(p[1], q[1]); p[2] = Math.max(p[2], q[2]); p[3] = Math.max(p[3], q[3]); } else out.push(q.slice()); }); return out; }
  const around = l => [Math.min(...l.map(q => q[0])), Math.min(...l.map(q => q[1])), Math.max(...l.map(q => q[2])), Math.max(...l.map(q => q[3]))];
  function marks(me, l, kind, more) {
    const m = me.el.querySelector('.n-marks'); me.focus = l.length ? kind === 'ca' ? around(l) : l[0] : null; me.wide = kind === 'ca'; if (!m) return; const P = kind === 'ca' ? .15 : .22;
    const one = (q, kind) => { const h = (q[3] - q[1]) * me.pic.height, pad = h * P; return `<i class="${kind}" style="left:${q[0] * me.pic.width - pad * 1.4}px;top:${q[1] * me.pic.height - pad}px;width:${(q[2] - q[0]) * me.pic.width + pad * 2.8}px;height:${h + pad * 2}px;border-radius:${h * .3}px;--u:${h * .09}px"></i>`; };
    m.innerHTML = l.map(q => one(q, kind)).join('') + (more || []).map(q => one(q, 'py')).join('');
  }
  /* Zdjęcie: całe w polu, a przy znalezionym słowie zbliżenie na to słowo. */
  function place(me) {
    const box = me.el.querySelector('.n-pic0'); if (!me.pic) return; const eye = me.el.querySelector('.n-eye'), W = eye.clientWidth, H = eye.clientHeight - 32, w = me.pic.width, h = me.pic.height, q = me.focus;
    let k = Math.min(W / w, H / h), x = (W - w * k) / 2, y = (H - h * k) / 2;
    if (me.st === 'czyta') { k = W / w; x = 0; y = (H - h * k) / 2; }
    if (q) { const lh = (q[3] - q[1]) * h, top = 84; k = me.wide ? Math.max(Math.min(W / w, H / h), Math.min((H - top - 24) / lh, (W - 48) / ((q[2] - q[0]) * w), 3 * W / w)) : Math.max(W / w, Math.min(34 / lh, (W - 56) / ((q[2] - q[0]) * w), 3 * W / w)); x = Math.min(0, Math.max(W - w * k, W / 2 - (q[0] + q[2]) / 2 * w * k)); y = (top + H) / 2 - (q[1] + q[3]) / 2 * h * k; if (h * k > H) y = Math.min(0, Math.max(H - h * k, y)); }
    box.style.transform = `translate(${x}px,${y}px) scale(${k})`;
  }
  addEventListener('resize', () => { if (s && s.el.isConnected) place(s); });
  document.addEventListener('visibilitychange', () => { if (!s || s.st !== 'cel' || !s.el.isConnected) return; if (document.hidden) stopCam(); else if (!s.stream) camera(s); });

  /* Do wysłania tylko sama etykieta z marginesem, bez tła: mniej prywatnych rzeczy w kadrze. */
  function trim(pic, passes) {
    const l = passes.flatMap(p => p.lines.filter(x => x.b && Label.letters(x.t) > 2).map(x => x.b)); if (!l.length) return pic; const q = around(l), m = .05 * Math.max(pic.width, pic.height);
    const x = Math.max(0, q[0] * pic.width - m), y = Math.max(0, q[1] * pic.height - m), w = Math.min(pic.width, q[2] * pic.width + m) - x, h = Math.min(pic.height, q[3] * pic.height + m) - y; if (w < 660 || h < 180) return pic;
    const c = canvas(w, h); c.getContext('2d').drawImage(pic, x, y, w, h, 0, 0, c.width, c.height); return c;
  }
  function save(me) {
    const code = me.cur.prod.code, text = me.text, pic = me.pic, base = !me.cur.missing && me.cur.prod.kind !== 'cosmetic' && (me.cur.prod.source !== 'local' || !!(shot && shot.code === code && shot.base));
    shot = { code, text, base, blob: null, sent: false }; const mine = shot; trim(pic, me.res.passes).toBlob(x => { mine.blob = x; }, 'image/jpeg', .88);
    A.track('n-sklad-photo'); const name = me.cur.prod.name || '', kind = me.kind; F.stop(); history.back();
    A.saveLocalIng({ code, kind, text, name, via: 'photo', trSeen: /mo[zż]e zawiera/i.test(text) ? '' : 'unk' });
  }

  /* ---------- „Dodaj skład dla innych”: dopiero po odpowiedzi, za osobną zgodą ---------- */
  F.card = cur => {
    if (!shot || shot.code !== cur.prod.code || !shot.base || cur.taken || !(cur.local || cur.prod.localIngr) || !(A.sendLabel && A.sendLabel.can())) return '';
    return shot.sent ? `<div class="n-give done" role="status"><span><b>Wysłane, dziękujemy</b><small>inni zobaczą ten skład</small></span>${ic(CHECK)}</div>` : `<button class="n-give" type="button" data-f="give"><span><b>Dodaj skład dla innych</b><small>wyślemy to zdjęcie do otwartej bazy</small></span>${ic(GO)}</button>`;
  };
  const give = () => N.sheet(`${N.sheetTop('Wysłać to zdjęcie?')}<img class="n-shot" src="${shot.url || (shot.url = URL.createObjectURL(shot.blob))}" alt="Twoje zdjęcie składu"><ul class="n-rules"><li>Zdjęcie i\u00a0ten skład będą publiczne w\u00a0Open Food Facts.</li><li>Nie wysyłamy imion ani alergii.</li><li>Sprawdź, czy na zdjęciu nie ma nikogo ani niczego prywatnego.</li></ul>
    <label class="n-lab" for="nGive">Porównaj z\u00a0opakowaniem i\u00a0popraw, inni będą na tym polegać</label><textarea class="n-field" id="nGive" rows="5" maxlength="5000">${esc(shot.text)}</textarea><p class="n-msg" id="nGiveMsg" role="alert"></p><div class="n-foot">${b('send', 'Wyślij')}<button class="n-btn sec" type="button" data-x="shut">Nie teraz</button></div>`, { label: 'Dodaj skład dla innych' });
  async function send(el) {
    const m = shot, t = A.$('nGive'), msg = A.$('nGiveMsg'), text = t.value.replace(/\s+/g, ' ').trim(); if (Label.letters(text) < 12) { msg.textContent = 'Wpisz skład z opakowania.'; t.focus(); return; }
    el.disabled = true; el.textContent = 'Wysyłam…'; msg.textContent = ''; const r = await A.sendLabel(m.code, m.blob, text);
    if (!r.ok) { if (el.isConnected) { el.disabled = false; el.textContent = 'Wyślij'; msg.textContent = r.text; } else A.toast(r.text); return; }
    m.sent = true; const cur = A.currentProduct(), here = cur && cur.prod && cur.prod.code === m.code, redo = () => { if (!here) return; if (text !== m.text) { m.text = text; A.saveLocalIng({ code: m.code, kind: cur.prod.kind, text, name: cur.prod.name || '', via: 'photo', trSeen: cur.prod.trSeen || '' }); } else N.draw(); };
    if (el.isConnected) N.sheetEnd(redo); else redo();
  }

  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-f]'); if (!el || el.disabled) return; const f = el.dataset.f, me = s;
    if (f === 'give') { if (shot && shot.blob) give(); return; } if (f === 'send') { send(el); return; } if (!me) return;
    if (f === 'torch') torch(me, el.getAttribute('aria-pressed') !== 'true');
    else if (f === 'shoot') shoot(me);
    else if (f === 'again') camera(me);
    else if (f === 'save') save(me);
    else if (f === 'word-yes') { me.text = Label.confirm(me.text, me.ask.shift()); next(me); }
    else if (f === 'word-no') { me.ask.shift(); next(me); }
    else if (f === 'word-dk') { F.stop(); A.toast('Nie zapisaliśmy tego składu. Sprawdź etykietę albo zrób wyraźniejsze zdjęcie.', '', 6000); history.back(); }
  });
  document.addEventListener('change', e => { if (e.target.id === 'nShot') { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) F.file(f); } });
})();
