/* „Ile składników”: z tekstu składu robi listę składników do pokazania i policzenia na stronie półki.
   Zasady: składnik złożony (np. „wsad (truskawki, cukier)”) liczymy po tym, z czego jest zrobiony; kultury bakterii to jeden składnik;
   ostrzeżenia („może zawierać…”), procenty i opisy obróbki nie są składnikami.
   Zwraca { items: [{ n, k }], clean } albo null, gdy tekstu nie da się wiarygodnie odczytać. k: 'c' cukier, 'd' dodatek, '' reszta. */
const FUNC = /^(substancj\S* (zagęszczając|słodząc|konserwując|żelując|spulchniając|wiążąc|utrzymując|glazurując|przeciwzbrylając|spęczniając|pianotwórcz|przeciwpieniąc|stabilizując|klarując)\S*( wilgoć)?|stabilizator\S*|emulgator\S*|barwnik\S*|regulator\S* kwasowości|kwas|przeciwutleniacz\S*|konserwant\S*|wzmacniacz\S* smaku|środ\S+ (spulchniając|żelując|do przetwarzania|glazurując|konserwując|zagęszczając)\S*( mąki)?|gaz\S* \S+|zagęstnik\S*|zagęszczacz\S*|sól emulgując\S*|sole emulgując\S*|topnik\S*|nośnik\S*|kwasowoś\S*)$/;
const ADD = /^e ?-?\d{3}|\b(pektyn\S*|karagen\S*|lecytyn\S*|sukraloz\S*|aspartam\S*|acesulfam\S*|ksylitol\S*|maltitol\S*|erytrytol\S*|erytrol\S*|sorbitol\S*|izomalt\S*|mannitol\S*|stewiol\S*|karotenoid\S*|karoten\S*|antocyjan\S*|kurkumin\S*|karmel amon\S*|karmel siarcz\S*|koszenil\S*|betanin\S*|chlorofil\S*|annato|askorbinian\S*|izoaskorbinian\S*|erytorbinian\S*|sorbinian\S*|benzoesan\S*|azotyn\S*|azotan\S*|pirosiarczyn\S*|siarczyn\S*|dwutlenek siarki|glutaminian\S*|inozynian\S*|guanylan\S*|rybonukleotyd\S*|mleczan\S*|octan\S*|cytrynian\S*|\S*fosforan\S*|polifosforan\S*|węglan\S*|wodorowęglan\S*|alginian\S*|agar|glicerol\S*|gliceryn\S*|\S*glicerydy\S*|polisorbat\S*|celuloz\S*|karboksymetylo\S*|polirycynooleinian\S*|\S*poliglicerol\S*|cyklamin\S*|karmin\S*|wodorotlenek \S+|wosk\S*|szelak|dwutlenek węgla|natamycyn\S*|lizozym\S*|tokoferol\S*)\b|^guma |^kwas \S+ow\S*$|^mączka chleba świętoj|^glikozydy/;
const SUGAR = /^(\S+ )?(cukier|cukry|cukru)\b|^(syrop|glukoz|fruktoz|dekstroz|sacharoz|laktoza|melas|karmel$|słód$)|\bsyrop\b|^cukier/;
const BACT = /bakter|streptococ|lactobac|lactococ|bifidob|leuconost|l\. ?(casei|acidoph|plant|rhamn)|casei|acidoph|jtk|actireg|\bkultur|bulgaric|thermophil|podpuszcz.*mikrob/;
const STEP = /^(uht|bio|eko|świeże|surowe|pasteryzowan\S*|mikrofiltrowan\S*|homogenizowan\S*|spożywcz\S*|normalizowan\S*|sterylizowan\S*|odtłuszczon\S*|częściowo odtłuszczon\S*|w wysokiej temp.*|mielon\S*|rozdrobnion\S*|krojon\S*|suszon\S*|gotowan\S*|wędzon\S*|solon\S*|w zmiennych proporcjach|enzym\S*|i|oraz|w tym)$/;
const TAIL = /(może|moze|mogą|możliw\S*) (zawie|zwie|wyst)|może również|zawartość |wyprodukowan|przechowywa|spożyć|należy |produkt (może|zawiera|wyprod|nie|past|bezgl)|data minim|warto(ść|ści) odżyw|alergen|zawiera (natural|tylko|lakto|glut|mlek|cukry|źród|siar|fenylo|kofein)|składnik\S* (alerg|pochodz|z ekolog|roln|ekolog)|^\*|z upraw|z rolnictw|certyfik|masa kakaowa (min|co naj)|minimum \d|co najmniej|\bmin\. ?\d|nadmiern|kraj pochodz|pochodz(eni|i|ą)|zużyto|sporządzon|otrzym|na 100|w \d+ ?g|ilość|spełnia|wysoka zaw|sztucznie|zapakowan|pakowan|opakowan|informacj|przed otw|po otw|wstrząs|smacznego|www\.|brak szczeg|patrz |gotowego produktu|na wierzchu/;
const INFO = /^(z |ze |od |w |zawiera|zaw\.|min|ok\.?|co |uht|do |na |\d|%|sacharoza|odmian|pochodz|kraj|polsk|ue|e ?\d{3}|źródł|natural|bio|eko|pszenic|gluten|mlek\S*$|soj\S*$|soi$|jaj\S*$|ryb\S*$|orzech\S*$|seler\S*$|gorczyc\S*$|przyprawa|enzym|suszon|mielon|bez |typ|minimum|sproszk|całe|przeciwutl|rafin|o obniż|o nisk|nieutw|utward|częściow|całkow|w różn|w zmien|różn|\S+ (substancj|regulator|stabiliz))/;
const EMPTY = /^(składniki|skład|ingredients|w skład.*|produkt\S*|zawiera|inne|dodatk\S*|przyprawy i zioła:|\W*|[a-z])$/;

const ADJ = /^(rzepakow|słonecznikow|palmow|kokosow|sojow|kukurydzian|pszenn|żytni|jęczmienn|owsian|ryżow|gryczan|orkiszow|jaglan|shea|brązow|bawełnian|sezamow|lnian|arachidow|kakaow|laskow|włoski|nerkowc|ziemn)(y|e|a|i|ie)?$/;
/* Samo „jabłek” albo „pomarańczowy” (z „przeciery z:…”, „soki:…”) nie nadaje się na przykład, choć liczy się dobrze. */
const LONE = /^(\S+ów|jabłek|truskawek|brzoskwiń|marchwi|malin|aronii|wiśni|porzeczek|pomarańczy|cytryn|\S+ow[yae])$|^(warzyw|owoców|przypraw) i |\b(i\/lub|patrz|porcja|gotowego|oat|barley|raisins|oil|dried|organic\w*|with|and|flavou?r)\b|\be ?\d{3}|clupea|harengus|gadus|scomber|thunnus|sprattus/;
const HEADS = [[/^(rafinowan\S+ |nieutwardzon\S+ |częściowo utwardzon\S+ |utwardzon\S+ )*(olej|oleje)\b/, 'olej'], [/^(\S+ )?tłuszcz/, 'tłuszcz'], [/^(\S+ )?płatki/, 'płatki'], [/^(\S+ )?mąk[ai]/, 'mąka'], [/^(\S+ )?orzech/, 'orzechy']];

function tree(t) {
  const root = { kids: [] }, st = [root]; let buf = '', closed = false; // closed: tuż po nawiasie, więc „kluski (85%) [mąka…]” to dalej kluski
  const push = sep => { const s = buf.trim(); if (s) st[st.length - 1].kids.push({ t: s, kids: [], sep }); buf = ''; };
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if ('([{'.includes(c)) { const top = st[st.length - 1], again = closed && !buf.trim(); push('('); let n = top.kids[top.kids.length - 1]; if (!n || (n.kids.length && !again)) { n = { t: '', kids: [], sep: '(' }; top.kids.push(n); } st.push(n); }
    else if (')]}'.includes(c)) { push(')'); if (st.length > 1) { st.pop(); closed = true; continue; } }
    else if (c === ',' && /\d$/.test(buf) && /\d/.test(t[i + 1] || '')) buf += c;
    else if (',;•·|'.includes(c)) push(c);
    else if (c === ':') push(':');
    else if (c === '.' && /\s|$/.test(t[i + 1] || ' ') && !/\b(subsp|l|b|s|str|lb|min|max|ok|m\.in|np|tzw|ang|spp|var|wit|zaw|temp|proc|kons|stab)$/.test(buf)) push('.');
    else { buf += c; if (c === ' ') continue; }
    closed = false;
  }
  push(''); return root.kids;
}
const strip = s => s.replace(/\d+([.,]\d+)?\s*(%|g\b|mg\b|ml\b|µg\b|procent\b)(\s*(\/|na|w)\s*\d+\s*(g|ml))?/g, ' ').replace(/[<>≥≤~±=]+|%/g, ' ').replace(/\s+/g, ' ').replace(/^[\s.\-–—+/'"„”:]+|[\s.\-–—+/'"„”:]+$/g, '').replace(/^(w tym|oraz|i|a także|ponadto)\s+/, '').replace(/\s+(min|ok|co najmniej|w tym|z|w serku|w jogurcie)\.?$/, '').trim();
const norm = n => {
  if (BACT.test(n)) return 'kultury bakterii';
  if (/^(bio |eko |surowe |świeże |pełne |odtłuszczone |pasteryzowane )*mleko\b/.test(n) && !/proszk|zagęszcz|kokos|sojow|owsian|migdał|kozi|owcz|ryżow|w płynie z/.test(n)) return 'mleko';
  n = n.replace(/ pasteryzowan\S*$/, '').replace(/^(barwnik|karmel|kamel|emulgator|stabilizator) (?=e ?\d{3})/, '').replace(/(\S{4}) \d+([.,]\d+)?$/, '$1');
  return n.replace(/^(bio|eko|ekologiczn\S+|naturalna|świeże|100) (?=\S{3})/, '').replace(/\s*\bbio$/, '');
};
const kind = n => SUGAR.test(n) && !/bez cukr|z cukrem|cukini/.test(n) ? 'c' : ADD.test(n) ? 'd' : '';

function parse(text) {
  let t = String(text || '').toLowerCase().replace(/&quot;/g, '"').replace(/&[a-z]+;/g, ' ').replace(/[_*†‡¹²³°®™]+/g, '').replace(/\s+/g, ' ').trim();
  if ((t.match(/składniki?\s*:/g) || []).length > 1) return null; // kilka składów w jednym polu (zestaw albo warianty)
  t = t.replace(/^.*?składniki?\s*:\s*/, '');
  t = t.replace(/((?:substancj\S*|środek) \S+|stabilizator\S*|emulgator\S*|barwnik\S*|regulator\S* kwasowości|przeciwutleniacz\S*|konserwant\S*)\s*[-–]\s*/g, '$1: ');
  t = t.replace(/\([^()]*\)/g, g => { const i = g.search(TAIL); return i < 0 ? g : i < 4 ? ' ' : g.slice(0, i) + ')'; }); // dopisek w nawiasie nie kończy składu
  const m = t.search(TAIL); if (m >= 0) t = t.slice(0, m);
  if (!/[a-ząćęłńóśźż]{3}/.test(t)) return null;
  const out = []; let bad = 0;
  let head = '', odd = false; // head: „oleje roślinne (rzepakowy, palmowy)” → „olej rzepakowy”, „olej palmowy”
  const add = (raw, d) => {
    let n = strip(raw); if (LONE.test(n) && !/^(barwnik |karmel |emulgator |stabilizator )?e ?\d{3}[a-f]?$/.test(n)) odd = true; if (ADJ.test(n)) { if (head) n = head + ' ' + n; else odd = true; } if (!n || STEP.test(n) || EMPTY.test(n) || /^[a-z]\d{0,2}$/.test(n)) return;
    n = norm(n); if (FUNC.test(n)) return; // sama nazwa funkcji bez substancji
    if (n.length > 38 || n.split(' ').length > 5) bad++;
    if (out.some(x => x.n === n)) return;
    if (/^e ?-?\d{3}/.test(n)) n = n.replace(/^e ?-?(\d{3,4}) ?([a-f]?)/, (_, a, b) => 'E' + a + b);
    const k = n === 'kultury bakterii' || n === 'mleko' ? '' : kind(n.toLowerCase()) || (d ? 'd' : ''); out.push({ n, k });
  };
  const walk = (list, d, d2) => {
    let grp = d;
    list.forEach((x, i) => {
      const name = strip(x.t), next = list[i + 1];
      if (!/^\S+(ow|n|sk|ian|zow)[yae]$/.test(name)) { const h = HEADS.find(([re]) => re.test(name)); if (h) head = h[1]; else if (!d2 && !ADJ.test(name)) head = ''; }
      if (BACT.test(name)) { add('kultury bakterii'); return; }
      if (x.sep === ':' && next && !x.kids.length) { // „emulgator: lecytyny”, „wsad: truskawki, cukier”
        grp = FUNC.test(name); if (!grp && !/^(z |ze )/.test(strip(next.t)) && /^(aromat|witamin)/.test(name)) add(name); return;
      }
      const kids = x.kids.filter(k => k.t || k.kids.length);
      if (kids.length) {
        if (FUNC.test(name) || !name) walk(kids, FUNC.test(name));
        else if (/^witamin|^przypraw|^zioł|^aromat|^enzym/.test(name)) add(name, grp);
        else { const real = kids.filter(k => !INFO.test(strip(k.t)) && strip(k.t).length > 2); if (real.length >= 2 || real.some(k => k.sep === ':')) walk(kids.filter(k => !/^(w tym|zawiera|z |ze )/.test(strip(k.t)) || k.sep === ':'), false, true); else add(name, grp); }
      } else add(x.t, grp);
      grp = d;
    });
  };
  walk(tree(t), false);
  if (!out.length || bad > out.length * 0.4) return null;
  return { items: out, clean: !bad && !odd && out[0].k !== 'd' && out.every(x => !/\d|["„”<>]| [-–] |^mieszanina|^\S\S? | (jest|ty|z|i|w)$|^(z|w|o|na|ze) /.test(x.n) || /^E\d{3}|\bb\d/.test(x.n)) };
}

/* ---------- Liczby i przykłady dla jednej półki ---------- */
/** rows: [{ code, name, brand, scans, text }] – produkty z półki z pełnym polskim składem. Za mało danych → null (części nie pokazujemy). */
const MIN_N = 20, MAX_SHOW = 10, MAX_LONG = 13; // dłuższe składy tylko tam, gdzie krótszych prawie nie ma
function shelfIngredients(rows) {
  const all = rows.map(r => ({ ...r, p: parse(r.text) })).filter(r => r.p).map(r => ({ ...r, items: r.p.items, n: r.p.items.length, clean: r.p.clean }));
  if (all.length < MIN_N) return null;
  const ns = all.map(r => r.n).sort((a, b) => a - b), N = ns.length;
  // Najkrótszy skład, który ma co najmniej 8% produktów (pojedynczy błąd w bazie nie ustala wyniku).
  let short = ns[0]; while (ns.filter(n => n <= short).length < Math.max(3, N * 0.08)) short++;
  const few = all.filter(r => r.n <= short), med = ns[Math.floor(N / 2)], p90 = ns[Math.ceil(N * 0.9) - 1];
  if (p90 === short && short === 1 && few.length === N) return null; // wszędzie jeden składnik: nie ma czego porównywać
  // Czy wszystkie najkrótsze mają to samo (np. „mleko”)? Wtedy mówimy, co to jest.
  const sig = r => r.items.map(x => x.n).sort().join(' i '), sigs = {}; few.forEach(r => { sigs[sig(r)] = (sigs[sig(r)] || 0) + 1; });
  const [topSig, topN] = Object.entries(sigs).sort((a, b) => b[1] - a[1])[0];
  const same = short <= 2 && topN >= 3 && topN >= few.length * 0.8 ? few.find(r => sig(r) === topSig).items.map(x => x.n) : null; // wtedy podajemy dokładnie tyle, ile ma ten sam skład
  // Przykłady: od najkrótszego, coraz dłuższe. Po jednym na długość, najczęściej skanowany, bez powtórek tej samej nazwy.
  const by = new Map(), used = new Set();
  const okRow = max => all.filter(r => r.clean && r.show && r.n <= max && r.n >= short), max = new Set(okRow(MAX_SHOW).map(r => r.n)).size >= 3 ? MAX_SHOW : MAX_LONG;
  const cand = okRow(max).sort((a, b) => b.scans - a.scans);
  [...new Set(cand.map(r => r.n))].sort((a, b) => a - b).forEach(n => { const r = cand.find(x => x.n === n && !used.has(x.name.toLowerCase())); if (r) { used.add(r.name.toLowerCase()); by.set(n, r); } });
  const lens = [...by.keys()], top = Math.max(short + 4, Math.min(p90, max)), use = lens.filter(n => n <= top), L = use.length >= 4 ? use : lens;
  if (L.length < 3) return null;
  const K = Math.min(5, L.length), pick = [...new Set(Array.from({ length: K }, (_, i) => L[Math.round(i * (L.length - 1) / (K - 1))]))];
  return { N, short, few: same ? topN : few.length, med, p90, same, best: few.filter(r => (!same || sig(r) === topSig) && r.show && r.clean).sort((a, b) => b.scans - a.scans).filter((r, i, a) => a.findIndex(x => x.brand === r.brand) === i).slice(0, 3), rows: pick.map(n => by.get(n)) };
}
module.exports = { parse, shelfIngredients };
