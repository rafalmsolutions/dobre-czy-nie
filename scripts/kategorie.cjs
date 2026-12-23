/* „Najlepszy skład”: spis półek i strona jednej półki (wygląd jak strona główna).
   Dostaje gotowe liczby (widok półki) z scripts/build_pages.cjs:
   { slug, label, group, key, n, sample, good, v:[4 procenty], drinks, issues:[{pct,label,tip}], top:[{code,name,brand,qty,sugars,salt,protein,adds,score,image}], medSugar } */
const fs = require('fs'), path = require('path');
const W = require('./wyglad.cjs'), ING = require('./polka-skladniki.cjs');
const { esc, nb, shape, faqHtml, end } = W;
const app = fs.readFileSync(path.join(__dirname, '..', 'app', 'ui-n.js'), 'utf8');
const ART = require('vm').runInNewContext('(' + app.match(/const ART = (\{.*?\});/s)[1] + ')');
const num = (v, d = 1) => new Intl.NumberFormat('pl-PL', { maximumFractionDigits: d }).format(v);
const GROUPS = [['dairy', 'Nabiał'], ['breakfast', 'Śniadanie'], ['meat', 'Mięso i ryby'], ['pantry', 'Spiżarnia'], ['ready', 'Dania gotowe i mrożonki'], ['fresh', 'Owoce i warzywa'], ['snacks', 'Przekąski i słodycze'], ['drinks', 'Napoje']];

/* ---------- Porządek na liście najlepszych ---------- */
/* Alkoholu nie oceniamy na stronie (zasada z CLAUDE.md: bez nagród za alkohol). */
const SKIP = new Set(['en:beers']);
/* Produkt z innej półki, który w bazie trafił do tej kategorii. */
const WRONG = { 'en:milks': /bita śmietana|nie mleko|shake|serek|maślank|buttermilk/i, 'en:cheeses': /skyr|jogurt|yog/i, 'en:nuts': /płatk|platk|owsian|musli|granol|baton/i, 'en:breads': /tarta|paluszk|krakers/i, 'en:pastas': /sambal|gnocchi|nudle|zup[ay]/i, 'en:vegetable-oils': /orzesz/i, 'en:chocolates': /cacao|kakao/i, 'en:prepared-meats': /sałatk/i,
  'en:butters': /orzech/i, 'en:dairy-desserts': /twar[oó]g|skyr|jogurt (naturalny|typu)/i, 'en:sauces': /hummus/i, 'en:sweet-spreads': /dżem|\bjam\b|\bmus\b|kakao|galaretk|frulove|powid|konfitur|kapust|wiśnia|owocow/i, 'en:mueslis': /^mus\b|^drugie śniadanie/i,
  'en:legumes': /orzesz|carmelove|mieszanka student|migdał|rodzynk|fasolka szparag/i, 'en:soups': /passata/i, 'en:meals': /^(kuskus|couscous|pierogi)/i, 'en:creams': /bita śmietana/i, 'en:salty-snacks': /^original$/i, 'en:sodas': /yerbata/i };
/* W napojach gazowanych „najlepszy” nie może mieć tyle cukru co zwykła cola. */
const MAX_SUGAR = { 'en:sodas': 5 };
const FOREIGN = /[éèêëàâäçîïôöûùüßñåøæœčěřšžýáíůú]|[\u0400-\u04FF]/i;
const FOREIGN_W = /\b(frais|plein|sans|sel|sucre|ajout[eé]?|lait|blanc|nature|avec|integrale|con|fiocchi|avena|galletas|muesli|added|sugar|flavour|jelly|mit|und|ohne|butter|tuna|chunks|brine|olio|olive|oil|extravergine|lentilles|champignons|dattelcherrytomaten|couscous|powder)\b/i;
const NEED_SUGAR = new Set(['en:yogurts', 'en:milks', 'en:quarks', 'en:dairy-desserts', 'en:fruit-juices', 'en:jams', 'en:biscuits', 'en:chocolates', 'en:mueslis']);
/* Na słodkich półkach bez znanej ilości cukru nie da się powiedzieć „najlepszy”. */
const SWEET = new Set(['en:candies', 'en:ice-creams', 'en:biscuits', 'en:chocolates', 'en:jams', 'en:sweet-spreads', 'en:sodas', 'en:dried-fruits']);
/** Czy produkt może stać na liście najlepszych: polska nazwa, właściwa półka, wartości możliwe w tej kategorii. */
const okName = (key, p) => !!p.name && !FOREIGN.test(p.name) && !FOREIGN_W.test(p.name) && !/\*{2}/.test(p.name) && !(WRONG[key] && WRONG[key].test(p.name));
const wrongShelf = (key, name) => !!(WRONG[key] && WRONG[key].test(name));
const okData = (key, group, p) => !(SWEET.has(key) && p.sugars == null) && !(key === 'en:chocolates' && p.sugars < 3 && !/bez (dodatku )?cukr/i.test(p.name)) && !(key === 'en:dried-fruits' && p.sugars != null && p.sugars < 10) && !(NEED_SUGAR.has(key) && p.sugars === 0) && !(group === 'meat' && key !== 'en:fishes' && key !== 'en:fresh-meats' && p.salt === 0);
/** Najlepszy skład nie może oznaczać „dużo cukru”. Gdy na półce prawie nic innego nie ma, zostaje pierwotna lista. */
function pickTop(key, group, list, hiSugar, max) {
  const base = list.filter(p => okName(key, p) && okData(key, group, p));
  const lim = Math.min(hiSugar, MAX_SUGAR[key] || hiSugar), low = base.filter(p => p.sugars == null || p.sugars <= lim);
  return (low.length >= 3 ? low : base).slice(0, max);
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const calm = s => { s = String(s || '').trim(); return /[a-ząćęłńóśźż]/.test(s) || s.replace(/[^A-ZĄĆĘŁŃÓŚŹŻ]/g, '').length < 5 ? cap(s) : cap(s.toLowerCase()); };
const brandName = s => { s = calm(String(s || '').replace(/^[a-z]{2}:/, '')); if (/^[a-ząćęłńóśźż0-9]+(-[a-ząćęłńóśźż0-9]+)+$/i.test(s) && s.slice(1) === s.slice(1).toLowerCase()) s = s.replace(/-/g, ' '); s = s.replace(/([a-z]) s(?= |$)/g, "$1's"); return /^carrefour/i.test(s) ? 'Carrefour' : s; };

/* ---------- Drobne ---------- */
const icon = (k, cls) => ART[k.key] ? `<img class="${cls || ''}" src="/app/img/n/${ART[k.key]}.webp" alt="" width="240" height="240" loading="lazy">` : `<span class="lt ${cls || ''}" aria-hidden="true">${esc(k.label.charAt(0).toLowerCase())}</span>`;
const pic = (k, p) => p.image ? `<img src="${esc(p.image)}" alt="" width="96" height="96" loading="lazy" decoding="async" referrerpolicy="no-referrer"${ART[k.key] ? ` onerror="this.onerror=null;this.className='ic';this.src='/app/img/n/${ART[k.key]}.webp'"` : ' onerror="this.remove()"'}>` : icon(k, 'ic');
const shelf = k => `<a href="/kategorie/${k.slug}/" data-n="${esc(k.label.toLowerCase())}">${icon(k)}<b>${esc(k.label).replace('śniadaniowe', 'śniada\u00adniowe')}</b><span>${k.good}% dobrych</span></a>`;
const unitNb = s => s.replace(/(\d) (g|kg|ml|l)\b/g, '$1\u00a0$2');
const facts = (p, unit) => { const o = []; if (p.sugars != null) o.push(`cukier ${num(p.sugars)} g`); if (p.salt != null) o.push(`sól ${num(p.salt, 2)} g`); if (p.protein != null && p.protein >= 5) o.push(`białko ${num(p.protein)} g`); return o.length ? unitNb(o.join(', ') + ` w ${unit}`) : ''; };

const CAT_CSS = `.hr{display:grid;grid-template-columns:1fr 1fr;gap:var(--m)}.hr>*{min-width:0}.hl{display:flex;flex-direction:column;justify-content:center;gap:1.4rem;padding:clamp(1.5rem,3vw,3rem);border-radius:var(--r);background:var(--card)}h1{font-size:clamp(2.3rem,4.7vw,5rem)}.hl .lead{max-width:34rem}.hl .btn{align-self:flex-start}.crumb{font-size:1rem;font-weight:600}.crumb a{text-underline-offset:.25em}.dt{font-size:1rem}
.lt{display:grid;place-items:center;aspect-ratio:1;border-radius:1.25rem;background:var(--sec);font-size:clamp(3rem,6vw,5.5rem);font-weight:700;line-height:1;padding-bottom:.12em}
.tw{display:grid;grid-template-columns:repeat(6,1fr);gap:var(--m)}.tw a{display:flex;flex-direction:column;gap:.25rem;padding:1rem 1.25rem 1.1rem;border-radius:var(--r);background:var(--card);text-decoration:none;transition:background-color .2s}.tw a>:first-child{width:100%;margin-bottom:.35rem;transition:transform .4s var(--sp)}.tw b{font-size:1.25rem;font-weight:600;line-height:1.15}.tw a>span:last-child{margin-top:auto;font-size:1rem}.tw a:hover{background:var(--scan)}.tw a:hover>:first-child{transform:scale(1.05) rotate(-4deg)}.tw a[hidden],.gr[hidden]{display:none}
@media (max-width:900px){.hr{grid-template-columns:minmax(0,1fr);gap:8px}.hl{gap:1.1rem;padding:1.5rem 1.25rem}.hl .btn{align-self:stretch}.tw{gap:8px;grid-template-columns:repeat(3,minmax(0,1fr))}.tw a{padding:.7rem .75rem .8rem;border-radius:1.5rem}.tw b{font-size:1rem;overflow-wrap:anywhere;hyphens:auto}.tw a>span:last-child{font-size:.9375rem}.lt{border-radius:1rem}}
@media (max-width:350px){.tw{grid-template-columns:1fr 1fr}}`;
const INDEX_CSS = `${CAT_CSS}
.ff{display:flex;align-items:center;gap:.8rem;min-height:4rem;padding:0 1.5rem;border-radius:99px;background:var(--page)}.ff svg{width:1.6rem;flex:none}.ff path{fill:none;stroke:var(--ink);stroke-width:3;stroke-linecap:round}.ff input{flex:1;min-width:0;height:4rem;border:0;background:none;font:600 1.25rem Outfit,system-ui,sans-serif;color:var(--ink)}.ff input::placeholder{color:#48607C;opacity:1}.ff input:focus{outline:0}.ff:focus-within{outline:4px solid var(--ink);outline-offset:2px}html:not(.js) .ff{display:none}.nof{padding:1rem 1.25rem;font-size:1.3125rem;font-weight:600}
.two{display:grid;grid-template-columns:1fr 1fr;gap:var(--m)}.two>div{display:flex;flex-direction:column;gap:.5rem;padding:clamp(1.25rem,2vw,2rem);border-radius:var(--r);background:var(--scan)}.two>.w{background:var(--warn)}.two h2{font-size:clamp(1.4rem,2vw,1.9rem);line-height:1.08;padding-bottom:.75rem}.two a{display:block;margin-top:auto;padding:.5rem 0;text-decoration:none}.two a b{display:block;font-size:clamp(3.2rem,6vw,6rem);line-height:.95;letter-spacing:-.045em}.two a span{font-weight:600;line-height:1.2;display:block}.two a:hover span{text-decoration:underline;text-underline-offset:.25em}
.js .two>div{animation:kaf .55s .1s var(--sp) both}.js .two>.w{animation-delay:.2s}@keyframes kaf{from{transform:translateY(22px) scale(.96)}}.tw a.wraca{animation:wraca .3s var(--sp) !important;animation-timeline:auto !important}@keyframes wraca{from{transform:scale(.85)}}
.gr{padding-top:clamp(3rem,5.5vw,5rem)}.gr h2{padding:0 1.25rem 1.25rem;font-size:clamp(2rem,3.6vw,3.5rem)}
@media (max-width:900px){.two{gap:8px}.gr h2{padding-left:.75rem}.ff{padding:0 1.1rem;min-height:3.5rem}.ff input{height:3.5rem;font-size:1.125rem}}`;
const INDEX_JS = `(()=>{const f=document.getElementById('szukaj'),no=document.getElementById('nic'),z=s=>s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/ł/g,'l');f.addEventListener('input',()=>{const q=z(f.value.trim());let n=0;document.querySelectorAll('.gr').forEach(g=>{let m=0;g.querySelectorAll('.tw a').forEach(a=>{const ok=!q||z(a.dataset.n).includes(q)||z(g.dataset.g).includes(q);if(a.hidden&&ok)a.classList.add('wraca');a.hidden=!ok;if(ok)m++});g.hidden=!m;n+=m});no.hidden=!!n})})();`;

function indexBody(cats, day) {
  const n = cats.reduce((s, k) => s + k.n, 0), pick = l => { const g = new Set(); return l.filter(k => !g.has(k.group) && g.add(k.group)).slice(0, 3); };
  const best = pick(cats.filter(k => k.n >= 30).sort((a, b) => b.good - a.good || b.n - a.n)), low = pick(cats.filter(k => k.n >= 30).sort((a, b) => a.good - b.good || b.n - a.n));
  const big = k => `<a href="/kategorie/${k.slug}/"><b>${k.good}%</b><span>${esc(k.label)}</span></a>`;
  return `<section class="hr"><div class="hl"><h1>Najlepszy skład na każdej półce</h1>
<p class="lead">${nb(`Oceniliśmy ${num(n)} produktów z polskich sklepów w ${cats.length} kategoriach. Wybierz półkę, zobaczysz najlepsze produkty i to, na co patrzeć na etykiecie.`)}</p>
<label class="ff"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 4a6.5 6.5 0 1 1 0 13a6.5 6.5 0 0 1 0-13zM15.5 15.5L20 20"/></svg><input id="szukaj" type="search" placeholder="Czego szukasz? np. jogurt" aria-label="Szukaj kategorii" autocomplete="off"></label>
<p class="dt">${nb(`Dane: Open Food Facts, kopia z ${day}. Kolejność zależy tylko od oceny składu. Nikt za nią nie płaci.`)}</p></div>
<div class="two"><div><h2>Tu łatwo o dobry skład</h2>${best.map(big).join('')}</div><div class="w"><h2>Tu wybieraj uważnie</h2>${low.map(big).join('')}</div></div></section>
<p class="dt" style="padding:1rem 1.25rem 0">${nb('Procent mówi, ile produktów z półki ma ocenę „Dobre” albo „Dobre na co dzień”.')} <a href="/jak-liczymy/">Jak liczymy ocenę</a></p>
<p class="nof" id="nic" role="status" hidden>Nie ma takiej półki. W aplikacji wyszukasz też pojedynczy produkt.</p>
${GROUPS.map(([g, label]) => { const ks = cats.filter(k => k.group === g); return ks.length ? `<section class="gr" data-g="${label.toLowerCase()}"><h2>${label}</h2><div class="tw">${ks.map(shelf).join('')}</div></section>` : ''; }).join('\n')}
${end('Te same półki, ułożone dla Twojej rodziny.', 'Skanuj', '/app/')}
<script>${INDEX_JS}</script>`;
}

const SHELF_CSS = `${CAT_CSS}
.hi{width:9rem;border-radius:2rem;background:var(--sec)}.hi.lt{font-size:5rem}
.po{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1.35fr 1fr;gap:var(--m)}.pr{position:relative;display:flex;flex-direction:column;gap:.35rem;min-width:0;padding:1.5rem 1.6rem;border-radius:var(--r);background:var(--card);text-decoration:none;transition:background-color .2s}.pr b{font-size:clamp(1.25rem,1.7vw,1.6rem);line-height:1.12;letter-spacing:-.015em;overflow-wrap:anywhere}.pr span{font-size:1rem;line-height:1.35}.pr .s{margin-top:auto;padding-top:1rem;font-size:clamp(2.75rem,5vw,4.75rem);font-weight:700;line-height:.9;letter-spacing:-.045em}.pr .s small{font-size:1rem;font-weight:600;letter-spacing:0;margin-left:.4rem}.pr:first-child{grid-column:1/-1;background:var(--scan);padding-right:clamp(8rem,15vw,14rem)}.pr:first-child b{font-size:clamp(1.6rem,2.7vw,2.6rem);line-height:1.04}.pr:first-child .s{font-size:clamp(4rem,8.5vw,8rem)}.pr img,.pr .ic{position:absolute;right:1.25rem;bottom:1.25rem;width:4.5rem;height:4.5rem;object-fit:contain;border-radius:1.25rem;background:#fff}.pr .ic{background:var(--sec);aspect-ratio:1}.pr .ic.lt{font-size:2.6rem}.pr:first-child img,.pr:first-child .ic{width:clamp(6rem,12vw,11rem);height:clamp(6rem,12vw,11rem);border-radius:2rem}.pr.lo:first-child{background:var(--warn)}.pr:hover{background:var(--sec)}.pr:first-child:hover{background:#84DDA3}.pr.lo:first-child:hover{background:#F5C638}
.js .pr{animation:kaf .55s calc(var(--i)*80ms + .1s) var(--sp) both}.js .pr img,.js .pr .ic{animation:ikp .6s calc(var(--i)*80ms + .3s) var(--sp) both}@keyframes kaf{from{transform:translateY(22px) scale(.96)}}@keyframes ikp{from{transform:scale(.5) rotate(-14deg)}}
.rs{display:grid;gap:8px;padding:0;list-style:none}.rs a{display:grid;grid-template-columns:4.5rem 1.2fr 1fr auto;align-items:center;gap:1.25rem;padding:.8rem 1.6rem .8rem .8rem;border-radius:2rem;background:var(--card);text-decoration:none;transition:background-color .2s}.rs a:hover{background:var(--scan)}.rs img,.rs .ic{width:4.5rem;height:4.5rem;object-fit:contain;border-radius:1.25rem;background:#fff}.rs .ic{background:var(--sec)}.rs .lt{font-size:2.6rem}.rs b{display:block;font-size:1.25rem;line-height:1.2;font-weight:600}.rs span{font-size:1rem}.rs .s{font-size:2.25rem;font-weight:700;letter-spacing:-.03em;line-height:1}
.vd{display:flex;gap:var(--m);min-height:17rem}.vd>div{flex:var(--w) 1 0;min-width:9.5rem;display:flex;flex-direction:column;justify-content:space-between;padding:1.5rem 1.6rem;border-radius:var(--r);background:var(--c)}.vd b{font-size:clamp(2.75rem,5vw,5rem);line-height:.9;letter-spacing:-.045em}.vd span{font-weight:600;line-height:1.2}
.ti{display:grid;grid-template-columns:repeat(auto-fit,minmax(18rem,1fr));gap:var(--m)}.ti>div{display:flex;flex-direction:column;gap:.75rem;padding:clamp(1.5rem,2.4vw,2.25rem);border-radius:var(--r);background:var(--soft)}.ti>:nth-child(2){background:var(--warn)}.ti>:nth-child(3){background:var(--sec)}.ti b{font-size:clamp(3.5rem,6vw,6rem);line-height:.9;letter-spacing:-.045em}.ti h3{line-height:1.12}.ti p{max-width:38rem}
.ps{padding:1.25rem 1.25rem 0;font-size:1rem;max-width:64rem}.sec>h2.md{font-size:clamp(2.1rem,4.2vw,4.25rem)}
@media (max-width:900px){.hi{width:5.5rem;border-radius:1.4rem}.hi.lt{font-size:3.2rem}.po{gap:8px;grid-template-rows:auto auto}.pr{padding:1.15rem 1.1rem}.pr:first-child{padding:1.35rem 7.5rem 1.35rem 1.25rem}.pr .s{padding-top:1.25rem}.pr:not(:first-child) img,.pr:not(:first-child) .ic{width:3rem;height:3rem;right:.9rem;bottom:.9rem;border-radius:.9rem}.pr:not(:first-child) .lt{font-size:1.75rem}.pr .s small{display:none}.rs a{grid-template-columns:3.5rem 1fr auto;gap:.8rem;padding:.7rem 1.1rem .7rem .7rem;border-radius:1.5rem}.rs img,.rs .ic{width:3.5rem;height:3.5rem;border-radius:1rem}.rs a>span:nth-of-type(2){display:none}.rs b{font-size:1.125rem}.rs .s{font-size:1.75rem}.vd{flex-direction:column;gap:8px;min-height:0}.vd>div{flex-direction:row-reverse;justify-content:flex-end;align-items:center;gap:1rem;min-width:0;min-height:calc(4rem + var(--w)*1.6px);padding:.9rem 1.25rem}.vd b{font-size:2.5rem;min-width:5.5rem}.ti{gap:8px;grid-template-columns:1fr}.ps{padding:1rem .75rem 0}}`;

const LAB = ['Dobre na co dzień', 'Dobre', 'Od czasu do czasu', 'Raczej rzadko'], COL = ['var(--scan)', '#CFF3DB', 'var(--warn)', 'var(--soft)'];
function shelfBody(k, all, day) {
  const unit = k.drinks ? '100 ml' : '100 g', best = k.top[0], rest = k.top.slice(3);
  const who = p => unitNb([p.brand, p.qty].filter(Boolean).join(', '));
  const others = all.filter(x => x !== k && x.group === k.group).sort((a, b) => b.good - a.good).slice(0, 6);
  const faq = [
    best && [`Który produkt z kategorii „${k.label}” ma najlepszy skład?`, `W naszej kopii bazy najwyżej jest ${esc(best.name)}${best.brand ? ` (${esc(best.brand)})` : ''}: ${best.score} na 100. ${k.top.filter(p => p.score === best.score).length > 1 ? 'Tyle samo mają też inne produkty z listy. Wyżej stoi ten, który ludzie częściej skanują.' : ''}`],
    ING.faq(k),
    ['Ile produktów z tej półki ma dobrą ocenę?', `${k.good}% z ${k.n} ocenionych produktów ma co najmniej 50 na 100.`],
    k.medSugar != null && ['Ile cukru mają te produkty?', `Połowa ocenionych produktów ma najwyżej ${num(k.medSugar)} g cukrów w ${unit}.`],
    ['Czy ta lista uwzględnia alergie?', 'Nie. To ogólna ocena składu, taka sama dla wszystkich. W aplikacji ta sama półka jest ułożona dla Twojej rodziny: produkty z alergenami trafiają na koniec, z podanym powodem. Przy alergii zawsze sprawdź etykietę.'],
    ['Czego nie ma na liście najlepszych?', `Pomijamy produkty z dużą ilością cukru, z nazwą w obcym języku i z danymi, które wyglądają na błąd. Oceniamy ${k.n} z ${k.sample} najpopularniejszych produktów, bo reszta nie ma w bazie pełnych danych.`]
  ].filter(Boolean);
  const prod = (p, i) => `<a class="pr${p.score < 50 ? ' lo' : ''}" style="--i:${i}" href="/app/#/p/${esc(p.code)}"><b>${nb(esc(p.name))}</b><span>${esc(who(p))}</span>${i ? '' : `<span>${facts(p, unit)}</span>`}<span class="s">${p.score}<small>na 100</small></span>${pic(k, p)}</a>`;
  return `<section class="hr"><div class="hl"><p class="crumb"><a href="/kategorie/">Najlepszy skład</a></p>${icon(k, 'hi')}
<h1>${esc(k.label)}: które wybrać?</h1>
<p class="lead">${best ? nb(k.top.filter(p => p.score === best.score).length > 1 ? `Najwyższą ocenę składu, ${best.score} na 100, ma kilka produktów naraz, między innymi ${esc(best.name)}${best.brand ? ` (${esc(best.brand)})` : ''}. ` : `Najwyższą ocenę składu ma ${esc(best.name)}${best.brand ? ` (${esc(best.brand)})` : ''}. `) : ''}${nb(`Dobrą ocenę ma ${k.good}% z ${k.n} produktów, które sprawdziliśmy.`)}</p>
<a class="btn big" href="/app/#/lista/${esc(k.key)}">Ułóż dla mojej rodziny</a></div>
<div class="po">${k.top.slice(0, 3).map(prod).join('')}</div></section>
${rest.length ? `<section class="sec"><h2 class="md">Kolejne na liście</h2><ol class="rs" start="4">${rest.map(p => `<li><a href="/app/#/p/${esc(p.code)}">${pic(k, p)}<span><b>${nb(esc(p.name))}</b>${esc(who(p))}</span><span>${facts(p, unit)}</span><span class="s">${p.score}</span></a></li>`).join('')}</ol>
<p class="ps">${nb('Ocena od 0 do 100 jest ogólna, bez alergii. Przy równej ocenie wyżej jest produkt częściej skanowany.')} <a href="/jak-liczymy/">Jak liczymy ocenę</a></p></section>` : ''}
${ING.section(k)}<section class="sec"><h2 class="md">Jak wypada cała półka</h2><div class="vd">${k.v.map((x, i) => x ? `<div style="--w:${x};--c:${COL[i]}"><span>${LAB[i]}</span><b>${x}%</b></div>` : '').join('')}</div></section>
${k.issues.length ? `<section class="sec"><h2 class="md">Na co patrzeć na etykiecie</h2><div class="ti">${k.issues.map(i => `<div><b>${i.pct}%</b><h3>${nb(esc('ma ' + i.label))}</h3><p>${nb(esc(i.tip))}</p></div>`).join('')}</div></section>` : ''}
<section class="sec faq"><h2>Pytania</h2>${faqHtml(faq)}</section>
${others.length ? `<section class="sec"><h2 class="md">Podobne półki</h2><div class="tw">${others.map(shelf).join('')}</div></section>` : ''}
<p class="ps">Dane: <a href="https://pl.openfoodfacts.org/">Open Food Facts</a>, kopia z ${day}. Zdjęcia: Open Food Facts (CC BY-SA). ${nb('Dane mogą zawierać błędy, dlatego sprawdź też etykietę. Kolejność zależy tylko od oceny składu, nikt za nią nie płaci.')}</p>
${end('Sprawdź to, co masz w koszyku.', 'Skanuj', '/app/')}`;
}
module.exports = { SKIP, okName, wrongShelf, pickTop, calm, brandName, INDEX_CSS, SHELF_CSS, indexBody, shelfBody, LAB };
