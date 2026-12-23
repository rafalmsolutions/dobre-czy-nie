/* Wspólny wygląd podstron (jak strona główna, 4.x) oraz dwie strony z własnym układem:
   - porównanie aplikacji (/aplikacje-do-sprawdzania-skladu/),
   - testy w Google Play (/testuj/).
   Używa tego scripts/build_pages.cjs. Dane porównania są w jednym miejscu: Q (pytania) i APPS. */
const fs = require('fs'), path = require('path');
const ncss = fs.readFileSync(path.join(__dirname, '..', 'app', 'n.css'), 'utf8');
const SHAPES = ['yes', 'warn', 'no', 'ask'].map(k => ncss.match(new RegExp('^\\.ns-' + k + '\\{.*\\}$', 'm'))[0]).join('\n');
const RUCH_CSS = fs.readFileSync(path.join(__dirname, 'ruch.css'), 'utf8').replace(/\n/g, ''), RUCH_JS = fs.readFileSync(path.join(__dirname, 'ruch.js'), 'utf8').replace(/\/\*.*?\*\/\s*/s, '').replace(/\n/g, '');
const PATHS = { yes: 'M10 17.5l5 5 9.5-10.5', warn: 'M17 9.5v9M17 24.5v.1', no: 'M11.5 11.5l11 11M22.5 11.5l-11 11', ask: 'M8 9.5h18M8 17h18M8 24.5h11', unk: 'M12.500 13.500a4.500 4.500 0 1 1 6.500 4q-2 1-2 3M17 25.500v.1', part: 'M10.500 17h13' };
const shape = k => `<i class="ns ns-${k}" aria-hidden="true"><svg viewBox="0 0 34 34"><path d="${PATHS[k]}"/></svg></i>`;
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/* Jednoliterowe spójniki nie zostają na końcu wiersza. */
const nb = s => s.replace(/(^|[\s(„>])([aiouwzAIOUWZ]) /g, '$1$2\u00a0');

const NAV = [['/#jak', 'Jak działa'], ['/kategorie/', 'Najlepszy skład'], ['/aplikacje-do-sprawdzania-skladu/', 'Porównanie aplikacji'], ['/#pytania', 'Pytania']];
const header = p => `<header class="top">
<a class="logo" href="/" aria-label="Lupka – strona główna"><svg aria-hidden="true"><use href="#i-lupka"/></svg><b>lupka</b></a>
<nav aria-label="Strony">${NAV.map(([u, n]) => `<a href="${u}"${!u.includes('#') && p.startsWith(u) ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>
<a class="btn" href="/app/">Otwórz Lupkę</a>
</header>`;
const footer = year => `<footer>
<div class="mark" role="img" aria-label="lupka"><span>l</span><span>u</span><span>p</span><span>k</span><span>a</span></div>
<nav aria-label="Stopka"><a href="/">Strona główna</a><a href="/jak-liczymy/">Jak liczymy ocenę</a><a href="/kategorie/">Najlepszy skład</a><a href="/aplikacje-do-sprawdzania-skladu/">Porównanie aplikacji</a><a href="/lupka-czy-yuka/">Lupka czy Yuka</a><a href="/testuj/">Testy w Google Play</a><a href="/privacy.html?z=strona">Prywatność</a><a href="mailto:rafalmsolutions@gmail.com?subject=Lupka">Napisz do nas</a></nav>
<p class="copy"><span>Dane: <a href="https://pl.openfoodfacts.org/">Open Food Facts</a> (ODbL)</span><span>© ${year} Lupka</span></p>
</footer>`;

const BASE_CSS = `:root{--page:#E3ECF6;--ink:#10243E;--card:#FFF;--sec:#C7D7EA;--scan:#9BE8B6;--no:#C5281A;--warn:#FFD452;--soft:#FFC6BA;--m:12px;--r:40px;--sp:cubic-bezier(.2,1.25,.35,1);--ez:cubic-bezier(.2,.8,.2,1)}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}a{color:inherit}:focus-visible{outline:4px solid var(--ink);outline-offset:3px}
.top{display:flex;align-items:center;gap:1.75rem;padding:var(--m) calc(var(--m) + 1.25rem);font-size:1.125rem;line-height:1.5}.logo{display:inline-flex;align-items:center;gap:.4rem;text-decoration:none;font-size:1.75rem;letter-spacing:-.03em}.logo svg{width:2.4rem;height:2.4rem}.logo b{font-weight:700}
.top nav{display:flex;gap:1.75rem;flex:1;margin-left:1rem}.top nav a{text-decoration:none;font-weight:600;padding:.5rem 0}.top nav a:hover,.top nav [aria-current]{text-decoration:underline;text-underline-offset:.35em;text-decoration-thickness:3px}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:3rem;padding:0 1.4rem;border:0;border-radius:99px;background:var(--ink);color:#fff;font-size:1.125rem;font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .25s var(--sp),background-color .2s}.btn:hover{background:#1D3A60}.btn:active{transform:scale(.96)}
footer{padding:clamp(3rem,6vw,6rem) var(--m) 2rem;font-size:1.125rem}.mark{display:flex;align-items:flex-end;gap:8px;height:clamp(7rem,18vw,16rem)}.mark span{flex:1;display:grid;place-items:center;border-radius:clamp(1.5rem,3vw,40px);font-size:clamp(4rem,12vw,11rem);font-weight:700;line-height:1;padding-bottom:.12em}.mark span:nth-child(1){height:100%;background:#fff}.mark span:nth-child(2){height:74%;background:var(--warn)}.mark span:nth-child(3){height:86%;background:var(--no);color:#fff}.mark span:nth-child(4){height:100%;background:var(--scan)}.mark span:nth-child(5){height:74%;background:var(--ink);color:#fff}
footer nav{display:grid;grid-template-columns:repeat(4,1fr);gap:.25rem 1.5rem;padding:2rem 1.25rem}footer nav a{padding:.6rem 0;font-weight:600;text-decoration:none}footer nav a:hover{text-decoration:underline;text-underline-offset:.3em}.copy{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.25rem 1rem;margin:0;padding:0 1.25rem;font-size:1rem}
@media (max-width:1100px){.top nav{gap:1.1rem;margin-left:0}}
@media (max-width:900px){.top{position:sticky;top:0;z-index:5;gap:.6rem;padding:.6rem calc(var(--m) + .5rem);justify-content:space-between;background:var(--page)}.top nav{display:none}footer nav{grid-template-columns:1fr 1fr;padding:1.25rem .75rem}.copy{padding:0 .75rem}.mark{gap:6px}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none !important;transition:none !important}html{scroll-behavior:auto}}`;

/* Duże strony (porównanie, testy): te same kafle co na stronie głównej. */
const BIG_CSS = `body{margin:0;background:var(--page);color:var(--ink);font:400 1.125rem/1.5 Outfit,system-ui,sans-serif;overflow-x:clip}
h1,h2,h3,p,ol,ul{margin:0}h1,h2,h3{font-weight:700;letter-spacing:-.025em;line-height:1.02;text-wrap:balance}p,li{text-wrap:pretty}img{display:block;max-width:100%;height:auto}button{font:inherit;color:inherit;cursor:pointer}
h2{font-size:clamp(2.6rem,5.3vw,5.5rem)}h3{font-size:clamp(1.5rem,2.1vw,2rem);line-height:1.08}.lead{font-size:1.3125rem;line-height:1.42}main{padding:0 var(--m)}
.sec{padding-top:clamp(5rem,9vw,8.5rem);scroll-margin-top:0}.sec>h2{padding:0 1.25rem clamp(1.75rem,3.5vw,3rem)}
.btn.big{min-height:4rem;padding:0 2rem;font-size:1.25rem}.btn.sec-b{background:var(--sec);color:var(--ink)}.btn.sec-b:hover{background:#B4C8E0}
.ns{flex:none;display:grid;place-items:center;width:4.25rem;height:4.25rem;background:var(--ink)}.ns svg{width:78%;height:78%}.ns path{fill:none;stroke:var(--t,#fff);stroke-width:4;stroke-linecap:round;stroke-linejoin:round}
.ns-unk,.ns-part{border-radius:1.25rem}.ns-unk{background:var(--sec)}.ns-unk path{stroke:var(--ink)}
${SHAPES}
.qa{display:grid;gap:8px}details{border-radius:1.75rem;background:var(--card);transition:background-color .25s}summary{display:flex;align-items:center;justify-content:space-between;gap:1rem;min-height:4.75rem;padding:1rem 1.6rem;font-size:1.3125rem;font-weight:600;line-height:1.2;cursor:pointer;list-style:none;border-radius:1.75rem}summary::-webkit-details-marker{display:none}details p{padding:0 1.6rem 1.6rem;max-width:46rem}details[open]{background:var(--scan)}
.pm{position:relative;width:1.25rem;height:1.25rem;flex:none}.pm::before,.pm::after{content:"";position:absolute;left:0;right:0;top:calc(50% - 2px);height:4px;border-radius:2px;background:var(--ink);transition:transform .3s var(--sp)}.pm::after{transform:rotate(90deg)}[open] .pm::after{transform:none}
.faq{display:grid;grid-template-columns:4fr 8fr;gap:var(--m)}.faq>h2{position:sticky;top:2rem;align-self:start}
.end{display:grid;grid-template-columns:1fr auto;gap:0 2rem;margin-top:clamp(5rem,9vw,8.5rem);padding:2rem clamp(1.5rem,3vw,3rem) 0;border-radius:var(--r);background:var(--scan);text-decoration:none;overflow:hidden;transition:background-color .2s,color .2s}.end-p{font-size:1.3125rem;font-weight:600}.end svg{width:clamp(2.5rem,5vw,4.5rem);transition:transform .4s var(--sp)}.end path{fill:none;stroke:currentColor;stroke-width:6;stroke-linecap:round;stroke-linejoin:round}.end b{grid-column:1/-1;font-size:var(--ef,33vw);font-weight:700;letter-spacing:-.055em;line-height:1;margin:-.04em 0 .09em -.045em;white-space:nowrap}.end:hover,.end:focus-visible{background:var(--ink);color:var(--scan)}.end:hover svg{transform:translate(8px,-8px)}
@media (max-width:900px){:root{--r:32px}.lead{font-size:1.1875rem}.sec>h2{padding-left:.75rem;padding-right:.75rem}.faq{grid-template-columns:1fr}.faq>h2{position:static}summary{font-size:1.1875rem;padding:1rem 1.25rem;min-height:4rem}details p{padding:0 1.25rem 1.25rem}.end{padding-top:1.4rem;--ef:29vw}.end-p{font-size:1.125rem}}`;
const faqHtml = qs => `<div class="qa">${qs.map(([q, a]) => `<details name="pytania"><summary><span>${nb(esc(q))}</span><i class="pm" aria-hidden="true"></i></summary><p>${nb(a)}</p></details>`).join('')}</div>`;
const end = (text, word, href) => `<a class="end" href="${href}"${/^https/.test(href) ? ' target="_blank" rel="noopener"' : ''}><span class="end-p">${text}</span><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 38L38 10M16 10h22v22"/></svg><b>${word}</b></a>`;

/* ---------- Porównanie aplikacji ---------- */
const APPS_ASOF = '23.12.2026', APPS_ISO = '2026-12-23';
const SRC = [
  ['Zdrowe Zakupy w Google Play', 'https://play.google.com/store/apps/details?id=pl.healthyfood&hl=pl&gl=PL'],
  ['Zdrowe Zakupy: regulamin subskrypcji', 'https://zdrowezakupy.org/regulamin-subskrypcji.html'],
  ['Zdrowe Zakupy w App Store', 'https://apps.apple.com/pl/app/zdrowe-zakupy/id1200020785'],
  ['Yuka w Google Play', 'https://play.google.com/store/apps/details?id=io.yuka.android&hl=pl&gl=PL'],
  ['Yuka: Premium', 'https://yuka.io/en/premium-member/'],
  ['Yuka: jak oceniane są produkty', 'https://help.yuka.io/l/en/article/ijzgfvi1jq'],
  ['Open Food Facts w Google Play', 'https://play.google.com/store/apps/details?id=org.openfoodfacts.scanner&hl=pl&gl=PL'],
  ['SkanuJemy: strona', 'https://www.skanujemy.app/'],
  ['SkanuJemy w App Store', 'https://apps.apple.com/pl/app/skanujemy/id6748965601'],
  ['Open Food Facts w App Store', 'https://apps.apple.com/pl/app/open-food-facts-product-scan/id588797948'],
  ['Yuka: ostrzeżenia i diety', 'https://help.yuka.io/l/en/article/qzr8gkygvp-food-preferences'],
  ['Yuka w App Store', 'https://apps.apple.com/DE/app/id1092799236'],
  ['Open Food Facts: własne kryteria', 'https://blog.openfoodfacts.org/en/news/choosing-the-best-food-becomes-personal-on-open-food-facts']
];
const NONE = ['unk', 'Nie znaleźliśmy w opisie'];
/* Odpowiedź: [yes | part | no | unk, tekst]. Kolejność kolumn: Lupka, Zdrowe Zakupy, Yuka, Open Food Facts, SkanuJemy. */
const questions = np => [
  ['Alergie', 'Czy ostrzeże przed alergenem?', [['yes', '14 alergenów i własne składniki, osobno dla każdej osoby'], ['yes', 'Wybrane składniki, np. alergeny, gluten, laktoza [1][3]'], ['part', 'Tylko w Premium, np. gluten, laktoza, soja [11]'], ['yes', 'Alerty dla 14 alergenów [10]'], ['yes', '22 diety i wykluczenia [8]']]],
  ['Kilka osób', 'Czy pokaże wynik osobno dla każdej osoby?', [['yes', 'Do 5 osób z jednego skanu'], NONE, NONE, NONE, NONE]],
  ['Mniej soli lub cukru', 'Czy można ustawić, że chcę mniej soli, cukru albo tłuszczu?', [['yes', 'Tak, osobno dla każdej osoby. Są też gotowe zestawy, np. „Mniej soli”'], ['part', 'Można wykluczyć cukier. Ilość soli i tłuszczu jest w tabeli [3]'], ['part', 'Sól i cukier obniżają ocenę każdemu tak samo, własnego ustawienia brak [6][11]'], ['yes', 'Wybierasz, co jest ważne, np. mało soli, cukru lub tłuszczu [13]'], ['part', 'Jest dieta low carb i wykluczenie cukru, o soli nie znaleźliśmy [8]']]],
  ['Za darmo', 'Czy wszystko jest za darmo?', [['yes', 'Całość, bez limitu skanów'], ['part', 'Darmowa wersja ma limit skanów [2]'], ['part', 'Podstawa tak, Premium 15 USD rocznie [5]'], ['yes', 'Całość, to otwarty projekt [10]'], ['part', 'Większość funkcji płatna, Pro od 59,99 zł [8][9]']]],
  ['Bez reklam', 'Czy jest bez reklam?', [['yes', 'Bez reklam'], ['no', 'Reklamy w darmowej wersji [1][2]'], ['yes', 'Bez reklam [4]'], ['yes', 'Bez reklam [10]'], ['yes', 'Bez reklam [8]']]],
  ['Duża baza', 'Czy ma dużo produktów z polskich sklepów?', [['part', `${np}, a na świecie ponad 3 mln`], ['yes', 'Ponad 300 tys. spożywczych, 1,3 mln w całej bazie [1][3]'], ['unk', '4 mln na świecie, liczby dla Polski nie podaje [4]'], ['part', 'Ta sama baza, z której korzysta Lupka [7]'], ['part', '14,4 tys. z Biedronki, Lidla, Żabki i Auchan [8]']]],
  ['Dieta lecznicza', 'Czy ma gotowe diety lecznicze, np. low FODMAP?', [['no', 'Nie mamy takich diet'], NONE, NONE, NONE, ['yes', 'Low FODMAP, bez histaminy, bez sorbitolu i inne [8]']]],
  ['Bez internetu', 'Czy działa bez internetu?', [['yes', 'Produkty zapisane w telefonie'], NONE, ['part', 'W Premium [5]'], NONE, NONE]],
  ['Lista zakupów', 'Czy ma listę zakupów?', [['yes', 'Z dyktowaniem, ułożona według działów sklepu'], NONE, NONE, ['part', 'Własne listy produktów [10]'], ['yes', 'Dodajesz do niej produkty [8]']]],
  ['Kosmetyki', 'Czy sprawdzi też kosmetyki?', [['yes', 'Skład INCI'], ['yes', 'Z poziomem ryzyka składników [1]'], ['yes', '2 mln kosmetyków w bazie [4]'], ['part', 'W osobnej bazie Open Beauty Facts'], NONE]],
  ['Po polsku', 'Czy działa po polsku?', [['yes', 'Po polsku'], ['yes', 'Po polsku [3]'], ['no', 'App Store nie wymienia polskiego [12]'], ['yes', 'Po polsku [10]'], ['yes', 'Strona i opis po polsku [8]']]],
  ['Aplikacja w sklepie', 'Czy jest w Google Play i App Store?', [['no', 'Działa w przeglądarce, w Google Play szukamy testerów'], ['yes', 'W obu sklepach [1][3]'], ['yes', 'W obu sklepach [4][12]'], ['yes', 'W obu sklepach [7][10]'], ['yes', 'W obu sklepach [8]']]]
];
const A_ = ['Lupka', 'Zdrowe Zakupy', 'Yuka', 'Open Food Facts', 'SkanuJemy'];
const V = { yes: 'Tak', part: 'Częściowo', no: 'Nie', unk: 'Nie wiemy' };
const cite = t => nb(esc(t)).replace(/ ?((?:\[\d+\])+)/g, (m, g) => `<sup>${g.replace(/\[(\d+)\]/g, (x, n) => `<a href="#zr${n}" aria-label="Źródło ${n}">${n}</a>`).replace(/<\/a><a/g, '</a> <a')}</sup>`);
const row = (name, [v, t]) => `<li class="a a-${v}"><div><b>${esc(name)}</b><span>${cite(t)}</span></div>${shape(v)}<i class="vh">${V[v]}</i></li>`;

const CMP_CSS = `.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}sup{font-size:.72em;line-height:0;margin-left:.2em}sup a{display:inline-block;padding:.5em .2em;font-weight:600;text-underline-offset:.2em}
.cmp{display:grid;grid-template-columns:1fr 1fr;gap:var(--m)}.cmp>*{min-width:0}.cmp-l{display:flex;flex-direction:column;gap:1.5rem;padding:clamp(1.5rem,3vw,3rem);border-radius:var(--r);background:var(--card)}
h1{font-size:clamp(2.1rem,4.5vw,4.75rem)}.cmp-q{margin-top:auto;font-size:1.3125rem;font-weight:600}.qs{display:flex;flex-wrap:wrap;gap:8px}.qs button{min-height:3.25rem;padding:0 1.2rem;border:0;border-radius:99px;background:var(--page);font-weight:600;transition:background-color .2s,color .2s,transform .25s var(--sp)}.qs button:not([aria-pressed=true]):hover{background:var(--sec)}.qs button:active{transform:scale(.95)}.qs [aria-pressed=true]{background:var(--ink);color:#fff}html:not(.js) .cmp-q,html:not(.js) .qs{display:none !important}
.who{font-size:1rem}.cmp-r{display:flex;flex-direction:column;gap:var(--m)}.cmp-r>h2{padding:.6rem 1.25rem .3rem;font-size:clamp(1.75rem,3vw,3rem);min-height:2.4em;display:flex;align-items:flex-end}
.as{flex:1;display:grid;gap:8px;grid-auto-rows:1fr;padding:0;list-style:none}.a{position:relative;display:flex;align-items:center;justify-content:space-between;gap:1rem;min-height:6.75rem;padding:1.1rem 1.4rem 1.1rem 1.6rem;border-radius:var(--r);background:var(--card)}.a b{display:block;font-size:clamp(1.5rem,2.1vw,2rem);letter-spacing:-.02em;line-height:1.05}.a div>span{display:block;margin-top:.35rem;font-weight:600;line-height:1.3}
.a-yes{background:var(--scan)}.a-yes .ns{--t:var(--scan)}.a-part{background:var(--warn)}.a-part .ns{--t:var(--warn)}.a-no{background:var(--sec)}.a-no .ns{--t:var(--sec)}
.js .as.go .a{animation:tile .5s calc(var(--i)*55ms) var(--sp) both}.js .as.go .ns{animation:pop .5s calc(var(--i)*55ms + .18s) var(--sp) both}@keyframes tile{from{transform:translateY(18px) scale(.97)}}@keyframes pop{from{transform:scale(.2) rotate(-30deg)}}
.pick{display:grid;grid-template-columns:repeat(12,1fr);gap:var(--m)}.p{grid-column:span 4;display:flex;flex-direction:column;gap:1.25rem;padding:clamp(1.5rem,2.6vw,2.5rem);border-radius:var(--r);background:var(--card)}.p1{grid-column:span 7;background:var(--ink);color:#fff}.p2{grid-column:span 5;background:var(--warn)}.p3{background:var(--soft)}.p4{background:var(--sec)}
.p h3{font-size:clamp(2rem,3.6vw,3.5rem);line-height:1}.p1 h3{font-size:clamp(3rem,7vw,7rem)}.p p{max-width:32rem;font-size:1.3125rem;line-height:1.4}.p .weak{margin-top:auto;padding-top:1rem;font-size:1.125rem}.p .weak b{display:block}
.tb{width:100%;border-collapse:separate;border-spacing:0;border-radius:var(--r);overflow:hidden;background:var(--card);font-size:1rem;line-height:1.4}.tb th,.tb td{padding:1rem 1.1rem;text-align:left;vertical-align:top;width:17%}.tb thead th{background:var(--ink);color:#fff;font-size:1.125rem;font-weight:700}.tb tbody th{width:15%;font-weight:700}.tb tbody tr:nth-child(even){background:#F1F6FB}.tb td b{display:block}
.tb .v-yes b::before,.tb .v-part b::before,.tb .v-no b::before,.tb .v-unk b::before{content:"";display:inline-block;width:.8em;height:.8em;margin-right:.45em;border-radius:50%;background:var(--scan);box-shadow:inset 0 0 0 2px var(--ink);vertical-align:-.06em}.tb .v-part b::before{background:linear-gradient(90deg,var(--warn) 50%,#fff 50%)}.tb .v-no b::before{background:var(--ink)}.tb .v-unk b::before{background:#fff}
.srcs{columns:2;column-gap:3rem;padding:0 1.25rem 0 2.75rem;font-size:1rem}.srcs li{break-inside:avoid;padding:.3rem 0}.srcs li:target{background:var(--warn);border-radius:.5rem}.sec>h2.sm{font-size:clamp(1.75rem,2.9vw,2.75rem);padding-bottom:1.25rem}.tm{margin-top:1.25rem;padding:0 1.25rem;font-size:1rem}
@media (max-width:1100px){.p{grid-column:span 6}.p1,.p5{grid-column:1/-1}.tb,.tb tbody,.tb tr,.tb th,.tb td{display:block;width:auto}.tb{background:none;border-radius:0}.tb thead{display:none}.tb tbody tr,.tb tbody tr:nth-child(even){margin-bottom:8px;padding:1.25rem 1.25rem .75rem;border-radius:var(--r);background:var(--card)}.tb tbody th{width:auto;padding:0 0 .5rem;font-size:1.3125rem;line-height:1.15;letter-spacing:-.01em}.tb td{width:auto;display:grid;grid-template-columns:8.5rem 1fr;gap:.75rem;padding:.55rem 0}.tb td::before{content:attr(data-a);font-weight:700}}
@media (max-width:900px){.cmp{grid-template-columns:minmax(0,1fr)}.cmp-l{gap:1.1rem;padding:1.5rem 1.25rem}.qs{gap:6px}.cmp-r{gap:8px;scroll-margin-top:4.75rem}.cmp-r>h2{padding:.5rem .75rem .2rem;min-height:0}.a{min-height:5.75rem;padding:.9rem 1.1rem .9rem 1.25rem}.a .ns{width:3.4rem;height:3.4rem}.a div>span{font-size:1.0625rem}.pick{gap:8px}.p{grid-column:1/-1;padding:1.5rem 1.25rem}.p p{font-size:1.1875rem}.srcs{columns:1;padding-left:2.25rem}.tm{padding:0 .75rem}}
@media (max-width:600px){.qs{display:grid;grid-template-rows:auto auto;grid-auto-flow:column;grid-auto-columns:max-content;gap:6px;margin:0 -1.25rem;padding:4px 1.25rem;overflow-x:auto;scrollbar-width:none}.qs::-webkit-scrollbar{display:none}.qs button{min-height:2.9rem;padding:0 1rem;font-size:1.0625rem}.who{margin-top:-.2rem}}
.tabd,.tabd[open]{background:none;border-radius:0}.tabd>summary{display:none}@media (max-width:1100px){.js .tabd>summary{display:flex;background:var(--card);margin-bottom:8px}}
@media (max-width:360px){h1{font-size:1.85rem}.tb td{grid-template-columns:6.500rem 1fr}}`;

const CMP_JS = `(()=>{const S=${JSON.stringify(Object.fromEntries(['yes', 'part', 'no', 'unk'].map(k => [k, shape(k)])))},V=${JSON.stringify(V)},rows=[...document.querySelectorAll('.tb tr[data-q]')],as=document.getElementById('as'),h=document.getElementById('pyt'),bs=[...document.querySelectorAll('.qs button')],names=${JSON.stringify(A_)};
const show=i=>{h.textContent=rows[i].dataset.q;as.innerHTML=[...rows[i].querySelectorAll('td')].map((td,j)=>{const v=td.dataset.v;return '<li class="a a-'+v+'" style="--i:'+j+'"><div><b>'+names[j]+'</b><span>'+td.querySelector('span').innerHTML+'</span></div>'+S[v]+'<i class="vh">'+V[v]+'</i></li>'}).join('');as.classList.remove('go');void as.offsetWidth;as.classList.add('go');bs.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));const q=bs[i].parentNode;if(q.scrollWidth>q.clientWidth)q.scrollTo({left:bs[i].offsetLeft-q.offsetLeft-40,behavior:'smooth'})};
if(innerWidth<=1100)document.getElementById('tabd').open=false;as.querySelectorAll('.a').forEach((l,i)=>l.style.setProperty('--i',i));as.classList.add('go');bs.forEach((b,i)=>b.addEventListener('click',()=>show(i)))})();`;

function appsBody(np) {
  const Q = questions(np);
  const faq = [
    ['Jaka aplikacja do sprawdzania składu jest darmowa?', 'W całości darmowe i bez reklam są Lupka i Open Food Facts. Yuka ma darmową podstawę, a wyszukiwarka, tryb bez internetu i ostrzeżenia o składnikach są w Premium. Zdrowe Zakupy mają w darmowej wersji reklamy i limit skanów. W SkanuJemy większość funkcji jest płatna.'],
    ['Która aplikacja sprawdzi skład dla kilku osób z różnymi alergiami?', 'Z tej piątki tylko w Lupce znaleźliśmy osobny wynik dla każdej osoby z jednego skanu. Poza tym zestawieniem też są skanery z profilami rodziny. Przy alergii w każdej aplikacji decyduje etykieta na opakowaniu, bo dane w bazach bywają niepełne.'],
    ['Która aplikacja pomoże jeść mniej soli albo cukru?', 'Własne ustawienie znaleźliśmy w Lupce i w Open Food Facts. W Lupce każda osoba ma swoje, a przy produkcie widać imię i powód, np. „Marek: dużo soli”. Yuka i Zdrowe Zakupy pokazują ilość soli i cukru wszystkim tak samo. Żadna z tych aplikacji nie zastępuje lekarza ani dietetyka.'],
    ['Która aplikacja ma najwięcej polskich produktów?', `Zdrowe Zakupy. W Google Play podają ponad 300 tys. produktów spożywczych, a w App Store 1,3 mln w całej bazie. Lupka i Open Food Facts mają wspólną bazę, w której jest ${np.replace(/^ok\. /, 'około ')}. SkanuJemy podaje 14,4 tys.`],
    ['Czy Yuka działa po polsku?', 'App Store wymienia języki Yuki: angielski, francuski, niemiecki, włoski i hiszpański. Polskiego na tej liście nie ma. Szczegóły są na stronie <a href="/lupka-czy-yuka/">Lupka czy Yuka</a>.'],
    ['Kto przygotował to porównanie?', 'Zespół Lupki, więc nie jesteśmy bezstronni. Dlatego przy innych aplikacjach podajemy źródła i piszemy też, w czym Lupka jest słabsza. „Nie znaleźliśmy w opisie” znaczy tylko tyle, że funkcji nie ma w opisie ani na stronie aplikacji.']
  ];
  return `<section class="cmp">
<div class="cmp-l"><h1>Aplikacje do sprawdzania składu</h1>
<p class="lead">${nb('Porównujemy pięć skanerów: Lupkę, Zdrowe Zakupy, Yukę, Open Food Facts i SkanuJemy. Każda czyta kod kreskowy i pokazuje skład. Różnią się ceną, bazą i tym, komu odpowiadają.')}</p>
<p class="cmp-q" id="cq">Co jest dla Ciebie ważne?</p>
<div class="qs" role="group" aria-labelledby="cq">${Q.map(([s], i) => `<button type="button" aria-pressed="${!i}">${esc(s)}</button>`).join('')}</div>
<p class="who">Stan na ${APPS_ASOF}. ${nb('Porównanie przygotował zespół Lupki, z opisów aplikacji i sklepów.')} <a href="#zrodla">Źródła</a></p></div>
<div class="cmp-r" id="odp"><h2 id="pyt" aria-live="polite">${esc(Q[0][1])}</h2><ul class="as" id="as">${Q[0][2].map((a, i) => row(A_[i], a)).join('')}</ul></div>
</section>
<section class="sec" id="ktora"><h2>Którą wybrać?</h2><div class="pick">
<div class="p p1"><h3>Lupka</h3><p>${nb('Gdy kupujesz dla kilku osób: dziecko ma alergię, ktoś pilnuje cukru, ktoś nie je mięsa. Jeden skan mówi po imieniu, komu produkt nie pasuje, i szuka zamiennika.')}</p><p class="weak"><b>Słabsza strona</b>${nb('Mniej polskich produktów niż w Zdrowych Zakupach. Na razie działa w przeglądarce.')}</p></div>
<div class="p p2"><h3>Zdrowe Zakupy</h3><p>${nb('Gdy najważniejsze jest to, żeby produkt był w bazie. Podają ponad 300 tys. produktów spożywczych i porównują je ze sobą.')}</p><p class="weak"><b>Słabsza strona</b>Reklamy i limit skanów w darmowej wersji.</p></div>
<div class="p p3"><h3>Yuka</h3><p>${nb('Gdy często kupujesz za granicą albo chcesz, żeby certyfikat bio podnosił ocenę.')}</p><p class="weak"><b>Słabsza strona</b>${nb('Wyszukiwarka i ostrzeżenia tylko w Premium. App Store nie wymienia języka polskiego.')}</p></div>
<div class="p p4"><h3>Open Food Facts</h3><p>${nb('Gdy chcesz współtworzyć otwartą bazę i patrzeć na same dane: Nutri-Score, NOVA, ślad węglowy.')}</p><p class="weak"><b>Słabsza strona</b>${nb('Najniższa ocena w Google Play z tej grupy: 3,3.')}</p></div>
<div class="p p5"><h3>SkanuJemy</h3><p>${nb('Gdy jesteś na diecie leczniczej, np. low FODMAP albo bez histaminy. Ma gotowe diety, ocenę dietetyka i przepisy.')}</p><p class="weak"><b>Słabsza strona</b>${nb('Większość funkcji jest płatna, a baza liczy 14,4 tys. produktów.')}</p></div>
</div></section>
<section class="sec" id="tabela"><h2>Pełne porównanie</h2>
<details class="tabd" id="tabd" open><summary><span>Pokaż wszystkie odpowiedzi</span><i class="pm" aria-hidden="true"></i></summary><table class="tb"><thead><tr><th scope="col">Pytanie</th>${A_.map(a => `<th scope="col">${esc(a)}</th>`).join('')}</tr></thead><tbody>
${Q.map(([, q, as]) => `<tr data-q="${esc(q)}"><th scope="row">${nb(esc(q))}</th>${as.map(([v, t], i) => `<td data-a="${A_[i]}" data-v="${v}" class="v-${v}"><div><b>${V[v]}</b><span>${cite(t)}</span></div></td>`).join('')}</tr>`).join('\n')}
<tr><th scope="row">Jak ocenia jedzenie?</th>${['0–100: 60% Nutri-Score, 30% dodatki, 10% przetworzenie. Metoda jest jawna.', 'Ze składników i wartości odżywczych [1]', '0–100: 60% Nutri-Score, 30% dodatki, 10% premia za bio [6]', 'Nutri-Score (A–E) i NOVA (1–4) [10]', 'Ocena dietetyka, bez AI [8]'].map((t, i) => `<td data-a="${A_[i]}"><span>${cite(t)}</span></td>`).join('')}</tr>
<tr><th scope="row">Oceny w sklepach</th>${['Jeszcze ich nie ma', '4,9 w Google Play (61,7 tys. opinii) [1]', '5,0 w Google Play (ok. 190 tys. opinii) [4]', '3,3 w Google Play (7,9 tys. opinii) [7]', '4,5 w App Store (35 ocen) [9]'].map((t, i) => `<td data-a="${A_[i]}"><span>${cite(t)}</span></td>`).join('')}</tr>
</tbody></table></details><p class="tm">Każdy próg w ocenie Lupki opisujemy na stronie <a href="/jak-liczymy/">Jak liczymy ocenę</a>.</p></section>
<section class="sec faq"><h2>Pytania</h2>${faqHtml(faq)}</section>
<section class="sec" id="zrodla"><h2 class="sm">Źródła</h2><ol class="srcs">${SRC.map(([t, u], i) => `<li id="zr${i + 1}"><a href="${esc(u)}">${esc(t)}</a></li>`).join('')}</ol>
<p class="tm">${nb('Sprawdzone od 24.11 do 23.12.2026. Coś się zmieniło?')} <a href="mailto:rafalmsolutions@gmail.com?subject=Por%C3%B3wnanie%20aplikacji">Napisz do nas</a>, poprawimy. Nazwy aplikacji są znakami towarowymi ich właścicieli. Lupka nie jest z nimi powiązana.</p></section>
${end('Sprawdź na swoim produkcie. Bez konta i bez instalowania.', 'Skanuj', '/app/')}
<script>${CMP_JS}</script>`;
}

/* ---------- Lupka czy Yuka ---------- */
const YSRC = [['Yuka: jak oceniane są produkty', 'https://help.yuka.io/l/en/article/ijzgfvi1jq'], ['Yuka: Premium', 'https://yuka.io/en/premium-member/'], ['Yuka: ostrzeżenia i diety', 'https://help.yuka.io/l/en/article/qzr8gkygvp-food-preferences'], ['Yuka w Google Play', 'https://play.google.com/store/apps/details?id=io.yuka.android&hl=pl&gl=PL'], ['Yuka w App Store', 'https://apps.apple.com/DE/app/id1092799236'], ['Yuka: trzy progi cenowe', 'https://help.yuka.io/l/en/article/b5wkrfepnp-why-are-there-different-tariffs']];
const YUKA_CSS = CMP_CSS + `
.vs2{display:grid;grid-template-columns:1fr 1fr 1fr;gap:var(--m)}.vs2>div{display:flex;flex-direction:column;gap:1.25rem;min-width:0;padding:clamp(1.5rem,2.6vw,2.5rem);border-radius:var(--r);background:var(--card);min-height:min(38rem,calc(100svh - 6rem))}.vs2 h1{font-size:clamp(3rem,6vw,6.5rem);line-height:.98}.vs2 h2{font-size:clamp(1.9rem,2.9vw,2.9rem);line-height:1.04}.vs2 ul{margin-top:auto;padding:0;list-style:none}.vs2 li{padding:.75rem 0;font-size:clamp(1.25rem,1.65vw,1.6rem);font-weight:600;line-height:1.2}.vs2 .l{background:var(--ink);color:#fff}.vs2 .y{background:var(--soft)}.vs2 .who{margin-top:auto}
@media (min-width:1101px){.tb2 th,.tb2 td{width:37%}.tb2 tbody th{width:26%}}
@media (max-width:1100px){.vs2{grid-template-columns:1fr 1fr}.vs2>:first-child{grid-column:1/-1;min-height:0}}@media (max-width:900px){.vs2{grid-template-columns:minmax(0,1fr);gap:8px}.vs2>div{min-height:0;padding:1.5rem 1.25rem}.tb2 td{grid-template-columns:4.500rem 1fr}}`.replace('4.500rem', '4.5rem');
function yukaBody() {
  const R = [
    ['Wynik dla kilku osób naraz', ['yes', 'Do 5 osób. Przy produkcie widać odpowiedź dla każdej'], ['unk', 'Nie znaleźliśmy profili dla kilku osób']],
    ['Ustawienie „mniej soli” lub „mniej cukru”', ['yes', 'Osobno dla każdej osoby, także jako gotowe zestawy'], ['no', 'Nie ma go na liście preferencji. Sól i cukier obniżają ocenę każdemu tak samo [1][3]']],
    ['Ocena żywności', ['', '60% Nutri-Score, 30% dodatki, 10% przetworzenie (NOVA)'], ['', '60% wartość odżywcza, 30% dodatki, 10% certyfikat bio [1]']],
    ['Dodatki', ['', 'Obniżają ocenę przy umiarkowanych i dużych zastrzeżeniach. Limit 49 na 100 tylko dla E171 oraz azotynów i azotanów'], ['', 'Każdy dodatek wysokiego ryzyka ogranicza ocenę do 49 na 100 [1]']],
    ['Ostrzeżenia, np. gluten, olej palmowy', ['yes', 'Za darmo'], ['part', 'W Premium [2][3]']],
    ['Wyszukiwanie po nazwie', ['yes', 'Za darmo'], ['part', 'W Premium [2]']],
    ['Działanie bez internetu', ['yes', 'Za darmo, produkty zapisane w telefonie'], ['part', 'W Premium [2]']],
    ['Cena', ['', 'Za darmo, bez reklam. Planujemy płatny dodatek Lupka Plus (do 10 zł miesięcznie), np. rodzina na kilku telefonach'], ['', 'Podstawa za darmo i bez reklam [4]. Premium 15 USD rocznie [2], w sklepie do wyboru trzy progi z tymi samymi funkcjami [6]']],
    ['Kosmetyki', ['yes', 'Skład INCI'], ['yes', 'Ok. 2 mln kosmetyków w bazie [4]']],
    ['Po polsku', ['yes', 'Tak'], ['no', 'App Store wymienia angielski, francuski, niemiecki, włoski i hiszpański [5]']],
    ['Skąd dane', ['', 'Otwarta baza Open Food Facts i jej polska kopia w aplikacji'], ['', 'Własna baza, ok. 4 mln produktów spożywczych [4]']],
    ['Gdzie działa', ['', 'W przeglądarce telefonu z Androidem i iPhone’a. W Google Play szukamy testerów'], ['', 'Google Play i App Store, ponad 10 mln pobrań w Google Play [4]']]
  ];
  const cell = (n, [v, t]) => `<td data-a="${n}"${v ? ` class="v-${v}"` : ''}><div>${v ? `<b>${V[v]}</b>` : ''}<span>${cite(t)}</span></div></td>`;
  const faq = [
    ['Czym Lupka różni się od Yuki?', 'Lupka odpowiada osobno każdej osobie w domu, a ostrzeżenia, wyszukiwanie i działanie bez internetu ma za darmo. Yuka ma większą bazę na świecie, aplikacje w sklepach i dolicza punkty za certyfikat bio.'],
    ['Czy Yuka jest darmowa?', 'Skanowanie i ocena tak. Wyszukiwarka, tryb bez internetu, ostrzeżenia o składnikach i nieograniczona historia są w Premium za 15 USD rocznie.'],
    ['Dlaczego Lupka nie daje punktów za bio?', 'Certyfikat mówi o sposobie uprawy. Nie zmienia ilości cukru, soli ani tłuszczu, a to je oceniamy. Szczegóły: <a href="/jak-liczymy/">Jak liczymy ocenę</a>.']
  ];
  return `<section class="vs2"><div><h1>Lupka czy Yuka?</h1><p class="lead">${nb('Obie skanują kod kreskowy i oceniają skład, a największą część oceny daje wartość odżywcza. Różnią się tym, komu odpowiadają i co jest za darmo.')}</p><p class="who">Stan na ${APPS_ASOF}. ${nb('Porównanie przygotował zespół Lupki.')} <a href="#zrodla">Źródła</a></p></div>
<div class="l"><h2>Wybierz Lupkę, gdy</h2><ul><li>${nb('kupujesz dla kilku osób z różnymi potrzebami')}</li><li>chcesz ostrzeżeń bez abonamentu</li><li>${nb('chcesz aplikacji i listy zakupów po polsku')}</li><li>${nb('wolisz „od czasu do czasu” niż „zły produkt”')}</li></ul></div>
<div class="y"><h2>Wybierz Yukę, gdy</h2><ul><li>${nb('chcesz aplikacji ze sklepu, sprawdzonej przez miliony osób')}</li><li>często kupujesz za granicą</li><li>${nb('chcesz, żeby bio podnosiło ocenę')}</li></ul></div></section>
<section class="sec"><h2>Co je różni</h2><table class="tb tb2"><thead><tr><th scope="col">Cecha</th><th scope="col">Lupka</th><th scope="col">Yuka</th></tr></thead><tbody>${R.map(([q, a, b]) => `<tr><th scope="row">${nb(esc(q))}</th>${cell('Lupka', a)}${cell('Yuka', b)}</tr>`).join('\n')}</tbody></table>
<p class="tm">Szukasz szerszego zestawienia? Zobacz <a href="/aplikacje-do-sprawdzania-skladu/">porównanie pięciu aplikacji</a>.</p></section>
<section class="sec faq"><h2>Pytania</h2>${faqHtml(faq)}</section>
<section class="sec" id="zrodla"><h2 class="sm">Źródła</h2><ol class="srcs">${YSRC.map(([t, u], i) => `<li id="zr${i + 1}"><a href="${esc(u)}">${esc(t)}</a></li>`).join('')}</ol>
<p class="tm">Coś się zmieniło? <a href="mailto:rafalmsolutions@gmail.com?subject=Lupka%20czy%20Yuka">Napisz do nas</a>, poprawimy. Yuka jest znakiem towarowym jej właściciela. Lupka nie jest z nią powiązana.</p></section>
${end('Sprawdź na swoim produkcie. Bez konta i bez instalowania.', 'Skanuj', '/app/')}`;
}

/* ---------- Testy w Google Play ---------- */
const TEST_CSS = `.end,main .end{--ef:27vw}.t1{display:grid;grid-template-columns:1fr 1fr;gap:var(--m)}.t1>div{border-radius:var(--r);padding:clamp(1.5rem,3.4vw,3.5rem)}.ta{display:flex;flex-direction:column;justify-content:center;gap:1.5rem;background:var(--warn);min-height:min(44rem,calc(100svh - 6rem))}
h1{font-size:clamp(2.6rem,5.6vw,6rem)}.ta .lead{max-width:32rem}.acts{display:flex;flex-wrap:wrap;gap:.6rem}.note{font-size:1rem}.ios .an,html:not(.ios) .io{display:none}
.tb14{display:flex;flex-direction:column;justify-content:space-between;gap:2rem;background:var(--card)}.tb14 h2{font-size:clamp(1.75rem,3vw,3rem)}.dd{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;padding:0;list-style:none}.dd li{aspect-ratio:1;display:grid;place-items:center;border-radius:clamp(.8rem,1.6vw,1.5rem);background:var(--page);font-size:clamp(1.0625rem,1.9vw,1.75rem);font-weight:700;letter-spacing:-.02em}.dd li:last-child{background:var(--scan)}.js .dd li{animation:pop .5s calc(var(--i)*45ms) var(--sp) both}@keyframes pop{from{transform:scale(.4)}}
.kr{display:grid;grid-template-columns:repeat(3,1fr);gap:var(--m);padding:0;list-style:none}.kr li{display:flex;flex-direction:column;gap:1.25rem;min-height:26rem;padding:clamp(1.5rem,2.4vw,2.25rem);border-radius:var(--r);background:var(--card);transition:background-color .3s}.kr h3{font-size:clamp(1.9rem,2.9vw,2.75rem);line-height:1.02}.kr .btn{align-self:flex-start;white-space:normal;text-align:center}.kr li.ok{background:var(--scan)}.js .kr li.hop{animation:hop .5s var(--sp) !important;animation-timeline:auto !important}@keyframes hop{0%{transform:none}35%{transform:scale(.965)}100%{transform:none}}.js h2.hop{animation:hopt .45s var(--ez) !important;animation-timeline:auto !important}@keyframes hopt{from{transform:translateY(18px);opacity:0}}
.dn{display:flex;align-items:center;gap:.8rem;margin-top:auto;min-height:3rem;font-weight:600;cursor:pointer}.dn input{appearance:none;-webkit-appearance:none;width:2.25rem;height:2.25rem;margin:0;border:3px solid var(--ink);border-radius:.8rem;background:#fff;display:grid;place-items:center;cursor:pointer}.dn input::after{content:"";width:1rem;height:.5rem;border:solid #fff;border-width:0 0 4px 4px;transform:rotate(-45deg) scale(0);margin-top:-.25rem;transition:transform .3s var(--sp)}.dn input:checked{background:var(--ink)}.dn input:checked::after{transform:rotate(-45deg) scale(1)}html:not(.js) .dn{display:none}
.uw{display:grid;grid-template-columns:1fr 24rem;gap:2rem;margin-top:var(--m);padding:clamp(1.5rem,4vw,4rem) clamp(1.5rem,4vw,4rem) 0;border-radius:var(--r);background:var(--soft);overflow:hidden}.uw h2{font-size:clamp(2.1rem,4.4vw,4.25rem)}.uw>div{display:grid;gap:1.5rem;align-content:start;padding-bottom:clamp(1.5rem,4vw,4rem)}.uw p{max-width:34rem}.uw .btn{justify-self:start}.uw img{align-self:end;width:24rem;max-height:27rem;object-fit:cover;object-position:top;border-radius:2.25rem 2.25rem 0 0}
@media (max-width:900px){.t1,.kr,.uw{grid-template-columns:1fr}.t1,.kr{gap:8px}.ta{min-height:0;gap:1.1rem;padding:1.75rem 1.35rem !important}.acts .btn{flex:1 1 auto}.dd{gap:6px}.kr li{min-height:0;padding:1.5rem 1.35rem}.uw{padding:1.75rem 1.35rem 0}.uw>div{padding-bottom:0}.uw img{width:min(19rem,100%);max-height:22rem;justify-self:center}}`;
const TEST_JS = `(()=>{const d=document,r=d.documentElement;if(/iPhone|iPad|iPod/.test(navigator.userAgent))r.classList.add('ios');
const M=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'],t=new Date(),e=new Date(t);e.setDate(t.getDate()+14);
d.getElementById('do').textContent='Dołączasz dziś? Zostaw Lupkę do '+e.getDate()+'\\u00a0'+M[e.getMonth()];[...d.querySelectorAll('.dd li')].forEach((li,i)=>{const x=new Date(t);x.setDate(t.getDate()+i+1);li.textContent=x.getDate()});
const h=d.getElementById('ile'),ile=m=>{const n=d.querySelectorAll('.dn input:checked').length,t=['Trzy kroki','Zostały dwa kroki','Został jeden krok','Gotowe. Dziękuję!'][n];if(h.textContent===t)return;h.textContent=t;if(m){h.classList.remove('hop');void h.offsetWidth;h.classList.add('hop')}};let s={};try{s=JSON.parse(localStorage.getItem('lupka-testy')||'{}')}catch(_){}
d.querySelectorAll('.dn input').forEach((c,i)=>{const li=c.closest('li'),u=()=>li.classList.toggle('ok',c.checked),k=()=>{li.classList.remove('hop');void li.offsetWidth;li.classList.add('hop');ile(1)};c.checked=!!s[i];u();c.addEventListener('change',()=>{s[i]=c.checked;u();k();try{localStorage.setItem('lupka-testy',JSON.stringify(s))}catch(_){}})});ile(0)})();`;
const GROUP = 'https://groups.google.com/g/lupka-testerzy', PLAY = 'https://play.google.com/apps/testing/app.lupka';
function testBody() {
  const done = '<label class="dn"><input type="checkbox">Zrobione</label>';
  const faq = [
    ['Sklep Play pokazuje „Nie można pobrać aplikacji”?', 'Najczęściej to opóźnienie po dołączeniu do testów. Odczekaj kilkanaście minut, czasem do kilku godzin, i spróbuj ponownie. Jeśli nadal nie działa: Ustawienia telefonu → Aplikacje → Sklep Google Play → Pamięć → „Wyczyść pamięć podręczną”, uruchom telefon ponownie, wyłącz VPN i sprawdź, czy masz wolne miejsce. Gdyby dalej nie szło, <a href="mailto:rafalmsolutions@gmail.com?subject=Lupka%20-%20instalacja">napisz do mnie</a> i podaj model telefonu oraz wersję Androida.'],
    ['Mam iPhone’a. Mogę pomóc?', 'Testy w Google Play są tylko na Androida, więc Google nie wliczy Cię do 12 testerów. Lupka działa jednak w przeglądarce iPhone’a: <a href="/app/">otwórz Lupkę</a>. Twoje uwagi bardzo się przydadzą.'],
    ['Czy to bezpieczne?', 'Tak. Lupka nie wymaga konta i nie ma reklam. Osoby, alergie i listy zostają w telefonie. Szczegóły: <a href="/privacy.html?z=strona">polityka prywatności</a>.'],
    ['Czy test jest płatny?', 'Nie. Aplikacja jest darmowa, a test nic nie kosztuje.'],
    ['Jak zrezygnować?', 'Na stronie testów w Google Play kliknij „Opuść program” i odinstaluj aplikację. Z grupy wypiszesz się na stronie grupy.']
  ];
  return `<section class="t1"><div class="ta"><h1>Zostań testerem Lupki</h1>
<p class="lead">${nb('Zanim Lupka trafi do sklepu, Google chce zobaczyć co najmniej 12 osób, które mają ją w telefonie przez 14 dni bez przerwy. Dołączenie zajmuje 2 minuty. Dziękuję!')}</p>
<div class="acts an"><a class="btn big" href="#kroki">Zaczynam</a></div><div class="acts io"><a class="btn big" href="/app/">Otwórz Lupkę w przeglądarce</a></div>
<p class="note an">Potrzebny jest telefon z Androidem i konto Google.</p><p class="note io">${nb('Testy w Google Play działają tylko na Androidzie. Na iPhonie Lupka działa w przeglądarce.')}</p></div>
<div class="tb14"><h2 id="do">Zostaw Lupkę na 14 dni</h2><ol class="dd" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<li style="--i:${i}">${i + 1}</li>`).join('')}</ol><p>${nb('Nie musisz jej używać codziennie. Wystarczy, że jej nie odinstalujesz i czasem coś zeskanujesz.')}</p></div></section>
<section class="sec" id="kroki"><h2 id="ile" aria-live="polite">Trzy kroki</h2><ol class="kr">
<li><h3>Dołącz do grupy</h3><p>${nb('Zaloguj się kontem Google z telefonu i kliknij „Dołącz do grupy”.')}</p><a class="btn" href="${GROUP}" target="_blank" rel="noopener">Otwórz grupę testerów</a>${done}</li>
<li><h3>Zainstaluj Lupkę</h3><p>${nb('Na stronie Google Play kliknij „Zostań testerem”, a potem „Pobierz”. Widzisz brak dostępu? To normalne zaraz po dołączeniu. Spróbuj za kilkanaście minut, czasem trwa to kilka godzin.')}</p><a class="btn" href="${PLAY}" target="_blank" rel="noopener">Zostań testerem i pobierz</a>${done}</li>
<li><h3>Zeskanuj coś z kuchni</h3><p>${nb('Dodaj osoby z domu i to, czego nie jedzą. Potem weź pierwszy produkt z szafki. Lupka powie, komu nie pasuje.')}</p>${done}</li></ol>
<div class="uw"><div><h2>Coś jest niejasne?</h2><p class="lead">${nb('Napisz. „Nie wiem, co tu kliknąć” to też dobra uwaga. W aplikacji: Rodzina → Jak Lupka ocenia → Napisz do nas.')}</p><a class="btn big" href="mailto:rafalmsolutions@gmail.com?subject=Lupka%20-%20uwagi%20testera">Napisz uwagę</a></div><img src="/img/ekrany/odp-krem.webp" alt="Odpowiedź Lupki po skanie ciastek: nie dla Kuby, orzechy laskowe" width="780" height="1688" loading="lazy"></div></section>
<section class="sec faq"><h2>Pytania</h2>${faqHtml(faq)}</section>
${end('Najpierw grupa testerów, potem instalacja.', 'Dołącz', GROUP)}
<script>${TEST_JS}</script>`;
}
module.exports = { RUCH_CSS, RUCH_JS, yukaBody, YUKA_CSS, esc, nb, shape, faqHtml, end, header, footer, BASE_CSS, BIG_CSS, CMP_CSS, TEST_CSS, appsBody, testBody, APPS_ISO };
