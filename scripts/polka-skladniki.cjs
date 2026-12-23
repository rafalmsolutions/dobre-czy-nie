/* „Ile składników” na stronie półki: długość składu widać dosłownie, jeden składnik = jeden klocek.
   Dostaje k.ing z scripts/sklad.cjs (shelfIngredients). Bez danych części nie ma. */
const { esc, nb } = require('./wyglad.cjs');
const CSS = `.sk{display:grid;grid-template-columns:4fr 8fr;gap:var(--m)}.sk-a{display:flex;flex-direction:column;justify-content:space-between;gap:2rem;padding:clamp(1.5rem,2.4vw,2.25rem);border-radius:var(--r);background:var(--scan)}.sk-a b{display:block;font-size:clamp(3.75rem,7.2vw,7.5rem);line-height:.88;letter-spacing:-.05em}.sk-a.lo{background:var(--sec)}.sk-a b small{display:block;font-size:.5em;letter-spacing:-.035em;margin-top:.12em}.sk-a strong{display:block;margin-top:1rem;font-size:clamp(1.5rem,2.1vw,2rem);line-height:1.1;letter-spacing:-.02em}
.sk ol{display:grid;gap:8px;margin:0;padding:0;list-style:none}.sk li a{display:grid;grid-template-columns:3.6rem 13.5rem 1fr;align-items:center;gap:1.1rem;height:100%;padding:.8rem 1.1rem .8rem .9rem;border-radius:2rem;background:var(--card);text-decoration:none;transition:background-color .2s,transform .28s var(--sp)}.sk li a:hover{background:#F3F7FB}.sk li a:active{transform:scale(.985)}
.sk-n{text-align:center;font-size:3.25rem;font-weight:700;line-height:1;letter-spacing:-.03em}.sk-p{min-width:0;font-size:1rem;line-height:1.25}.sk-p b{display:block;font-size:1.1875rem;line-height:1.15;font-weight:600;margin-bottom:.15rem;overflow-wrap:anywhere}
.kl{display:flex;flex-wrap:wrap;gap:5px;min-width:0}.kl span{padding:.5rem .85rem .55rem;border-radius:.95rem;background:var(--sec);font-size:1.0625rem;font-weight:600;line-height:1.15}.kl .b{background:var(--ink);color:#fff}.kl .c{background:var(--warn)}.kl .d{background:var(--soft)}
.lg{display:flex;flex-wrap:wrap;gap:.4rem 1.4rem}.lg i{display:inline-block;width:1.15rem;height:1.15rem;border-radius:.4rem;margin-right:.45rem;vertical-align:-.15rem}.lg+.ps{padding-top:.6rem}
@media (max-width:900px){.sk{grid-template-columns:minmax(0,1fr);gap:8px}.sk-a{gap:1.25rem}.sk-a b small{display:inline;margin:0}.sk li a{grid-template-columns:3rem 1fr;gap:.6rem .8rem;padding:.9rem 1rem 1rem .9rem;border-radius:1.6rem}.sk-n{font-size:2.75rem}.sk .kl{grid-column:1/-1}.sk-p b{font-size:1.125rem}}
@media (prefers-reduced-motion:no-preference){@supports (animation-timeline:view()){.kl span{animation:kloc linear both;animation-timeline:view();animation-range:entry calc(20% + var(--i)*9%) entry calc(75% + var(--i)*9%)}}}@keyframes kloc{from{transform:translateX(-1.5rem) scale(.7)}}`;
const ONE = new Set(['Mleko', 'Masło', 'Pieczywo', 'Hummus', 'Ryż', 'Ketchup', 'Pizza', 'Śmietana']);
/* Jedno zdanie o tym, skąd bierze się długość składu. Tylko tam, gdzie wynika to wprost z danych półki (sprawdzone 12.2026). */
const TIP = { 'en:milks': 'Dłuższy skład mają mleka smakowe i zagęszczone.', 'en:yogurts': 'Najkrótszy skład mają jogurty naturalne i skyry naturalne.' };
const NUM = { 1: 'jeden składnik', 2: 'dwa składniki', 3: 'trzy składniki', 4: 'cztery składniki', 5: 'pięć składników', 6: 'sześć składników', 7: 'siedem składników', 8: 'osiem składników', 9: 'dziewięć składników', 10: 'dziesięć składników' };
const form = n => n === 1 ? 'składnik' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'składniki' : 'składników';
const word = n => NUM[n] || `${n} ${form(n)}`;
const of = n => (n >= 100 && n < 200 ? 'ze ' : 'z ') + n;
const many = n => n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'mają' : 'ma';
function texts(k) {
  const g = k.ing, ma = many(g.few);
  const head = g.same ? `${ma} ${g.short > 1 ? 'tylko ' : ''}${word(g.short)}: ${g.same.join(' i ')}.` : `${ma} ${g.short > 1 ? 'najwyżej ' : ''}${word(g.short)}.`;
  const lead = [g.med > g.short ? `Połowa produktów na tej półce ma ${word(g.med)} albo więcej.` : g.p90 > g.short ? `Co dziesiąty produkt ma ${word(g.p90)} albo więcej.` : '', TIP[k.key] || ''].filter(Boolean).join(' ');
  const ex = g.best.map(p => `${p.name} (${p.brand})`), list = ex.length > 1 ? ex.slice(0, -1).join(', ') + ' i ' + ex[ex.length - 1] : ex[0];
  return { head, lead, faq: `W naszej kopii bazy ${g.few} ${of(g.N)} produktów z tej półki ${head}${list ? ` Na przykład: ${list}.` : ''} Krótki skład nie zawsze znaczy lepszy, sprawdź też, co w nim jest.` };
}
const faq = k => k.ing && ['Co z tej półki ma najkrótszy skład?', esc(texts(k).faq)];
function section(k) {
  const g = k.ing; if (!g) return '';
  const x = texts(k), seen = new Set();
  const li = p => `<li><a href="/app/#/p/${esc(p.code)}"><span class="sk-n" aria-hidden="true">${p.n}</span><span class="sk-p"><b>${nb(esc(p.name))}</b>${esc(p.brand)}, ${p.n} ${form(p.n)}</span><span class="kl">${p.items.map((s, i) => { const c = s.k || (i ? '' : 'b'); seen.add(c); return `<span${c ? ` class="${c}"` : ''} style="--i:${i}">${esc(s.n)}</span>`; }).join(' ')}</span></a></li>`;
  const rows = g.rows.map(li).join('');
  const lg = [['b', 'ink', 'główny składnik'], ['c', 'warn', 'cukier i syropy'], ['d', 'soft', 'dodatek'], ['', 'sec', 'inny składnik']].filter(l => seen.has(l[0])).map(l => `<span><i style="background:var(--${l[1]})"></i>${l[2]}</span>`).join('');
  return `<section class="sec" id="skladniki"><h2 class="md">Ile składników ${ONE.has(k.label) ? 'ma' : 'mają'} ${esc(k.label.toLowerCase())}?</h2><div class="sk"><div class="sk-a${g.few / g.N < 0.15 ? ' lo' : ''}"><div><b>${g.few} <small>${of(g.N)}</small></b><strong>${nb(esc(x.head))}</strong></div>${x.lead ? `<p>${nb(esc(x.lead))}</p>` : ''}</div><ol>${rows}</ol></div><p class="ps lg">${lg}</p><p class="ps">${nb(`Krótki skład łatwiej przeczytać, ale sam nie wystarcza: sprawdź też, co w nim jest. Liczymy ${g.N} produktów, które mają w bazie pełny skład po polsku. Składniki złożone rozbijamy na części.`)}</p></section>\n`;
}
module.exports = { CSS, section, faq };
