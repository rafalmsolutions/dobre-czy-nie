#!/usr/bin/env python3
"""Dobre czy nie? – własna kopia polskich produktów z Open Food Facts.

Uruchamiany co tydzień przez GitHub Actions (plik .github/workflows/pages.yml).
Pobiera z wyszukiwarki search.openfoodfacts.org wszystkie produkty sprzedawane w Polsce
i zapisuje je jako małe pliki JSON publikowane razem z aplikacją:

  data/meta.json          – data budowy i liczby produktów
  data/p/123.json         – produkty, których kod kończy się na 123 (szybki odczyt po kodzie)
  data/c/en_yogurts.json  – do 200 najpopularniejszych produktów z kategorii (listy i porównania)

Dzięki temu porównanie, zamienniki i listy „Najlepsze” działają od razu, nawet gdy
serwery Open Food Facts są przeciążone. Dane: Open Food Facts, licencja ODbL.

Użycie: python3 scripts/build_data.py --out site/data [--base URL] [--limit N]
Tylko biblioteka standardowa Pythona.
"""
import argparse, html, json, os, re, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request
from collections import defaultdict

SEARCH = 'https://search.openfoodfacts.org/search'
UA = 'DobreCzyNie-data/1.0 (rafalmsolutions@gmail.com)'
COUNTRY = 'en:poland'
WINDOW = 10000        # wyszukiwarka liczy dokładnie najwyżej do 10 000 wyników
CAT_MAX = 200         # produktów w pliku kategorii
CAT_MIN = 5           # kategorie z mniejszą liczbą produktów pomijamy (za mało do porównania)
FIELDS = ('code,product_name,product_name_pl,brands,quantity,image_front_small_url,image_front_url,nutriscore_grade,'
          'nova_group,ingredients_tags,ingredients_n,allergens_tags,traces_tags,ingredients_analysis_tags,labels_tags,'
          'nutriments,categories_tags,categories,stores,unique_scans_n,states_tags,lang,'
          # 12.2026: wyszukiwarka zmieniła nazwy pól (categories_tags → categories, labels_tags → labels itd.).
          # Prosimy o obie nazwy: nieznane pola na liście „fields” wyszukiwarka po prostu pomija.
          'labels,allergens,traces,states,'
          # 12.2026: tekst składu tylko na strony półek (część „Ile składników”); do plików aplikacji nie trafia.
          'ingredients_text_pl,ingredients_text')
# Pole kraju w zapytaniach: najpierw nowa nazwa, potem stara (wyszukiwarka odrzuca zapytanie z nieznanym polem).
COUNTRY_FIELDS = ('countries', 'countries_tags')
NUTRIMENTS = ['energy-kcal_100g', 'fat_100g', 'saturated-fat_100g', 'sugars_100g', 'salt_100g', 'proteins_100g',
              'fiber_100g', 'carbohydrates_100g', 'alcohol_100g', 'sodium_100g']  # sodium_100g tylko bez salt_100g
CODE_RE = re.compile(r'^\d{8,14}$')
TAG_RE = re.compile(r'^[a-z]{2}:[a-z0-9-]{2,60}$')


class HttpError(Exception):
    pass


class Source:
    """Zapytania do wyszukiwarki z ponawianiem i krótką przerwą między zapytaniami."""

    def __init__(self, base, pause, page_max=1000):
        self.base, self.pause, self.calls, self.page_max = base, pause, 0, page_max
        self.prefix_style = 'wildcard'

    def get(self, query, size=1, fields='code'):
        params = urllib.parse.urlencode({'q': query, 'page': 1, 'page_size': size, 'fields': fields})
        url = f'{self.base}?{params}'
        last = None
        for attempt in range(6):
            try:
                self.calls += 1
                req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'application/json'})
                with urllib.request.urlopen(req, timeout=90) as r:
                    data = json.loads(r.read().decode('utf-8'))
                if not isinstance(data, dict) or 'hits' not in data:
                    raise ValueError('bad response: ' + str(data)[:200])
                time.sleep(self.pause)
                return data
            except urllib.error.HTTPError as e:
                if 400 <= e.code < 500 and e.code != 429:
                    raise HttpError(f'HTTP {e.code}: {e.read()[:300]!r}')
                last = e
            except Exception as e:  # sieć, 5xx, zły JSON
                last = e
            time.sleep(min(60, 2 ** attempt * 2))
        raise RuntimeError(f'Wyszukiwarka nie odpowiada: {query}: {last}')

    def count(self, query):
        d = self.get(query, size=1)
        return int(d.get('count') or 0), bool(d.get('is_count_exact', True))

    def prefix_q(self, prefix):
        # Zakres po kodach działa jak prefiks: wszystkie kody zaczynające się od „590” leżą między „590” a „590z”.
        return f'code:{prefix}*' if self.prefix_style == 'wildcard' else f'code:[{prefix} TO {prefix}z]'


def detect(src, base_q):
    """Sprawdza, jaki największy rozmiar strony i jaki zapis prefiksu kodu przyjmuje wyszukiwarka."""
    for size in (src.page_max, 500, 200, 100):
        try:
            src.get(base_q, size=size)
            src.page_max = size
            break
        except HttpError:
            continue
    total, _ = src.count(base_q)
    for style in ('wildcard', 'range'):
        src.prefix_style = style
        try:
            parts = sum(src.count(base_q + ' AND ' + src.prefix_q(d))[0] for d in '0123456789')
        except HttpError:
            continue
        if parts >= min(total, WINDOW) * 0.98:
            return total
    raise RuntimeError('Wyszukiwarka nie pozwala dzielić zapytań po kodach – nie da się pobrać wszystkich produktów.')


def partitions(src, base_q, prefix='', depth=0):
    """Dzieli zapytanie po początkowych cyfrach kodu, aż każda część mieści się na jednej stronie wyników."""
    q = base_q + (' AND ' + src.prefix_q(prefix) if prefix else '')
    n, exact = src.count(q)
    if n == 0:
        return []
    if (n <= src.page_max and exact) or depth >= 14:
        return [(q, n)]
    out = []
    for d in '0123456789':
        out += partitions(src, base_q, prefix + d, depth + 1)
    got = sum(x for _, x in out)
    if got < min(n, WINDOW) * 0.98:
        raise RuntimeError(f'Podział zapytania zgubił produkty: {q} ma {n}, części razem {got}.')
    return out


def country_field(src):
    """Nazwa pola kraju, którą przyjmuje wyszukiwarka i która daje wyniki dla Polski."""
    errors, accepted = [], []
    for f in COUNTRY_FIELDS:
        try:
            if src.count(f'{f}:"{COUNTRY}"')[0] > 0:
                return f
            accepted.append(f)
        except HttpError as e:
            errors.append(f'{f}: {e}')
    if accepted:  # pole istnieje, ale wyników brak – dalej zatrzyma nas próg --min-products
        return accepted[0]
    raise RuntimeError('Wyszukiwarka nie przyjmuje żadnej znanej nazwy pola kraju: ' + '; '.join(errors))


def pick(h, *keys):
    """Pierwsza niepusta lista spośród pól o starej i nowej nazwie (np. categories_tags, categories)."""
    for k in keys:
        v = h.get(k)
        if isinstance(v, list) and v:
            return v
    return []


def text(v, n=200):
    if isinstance(v, list):
        v = ', '.join(str(x) for x in v if isinstance(x, (str, int, float)))
    # Część nazw w bazie ma encje HTML („Czekolad&#261;”): zamieniamy je na litery.
    return html.unescape(v).strip()[:n] if isinstance(v, str) else ''


def tags(v, n=40):
    return [x for x in v if isinstance(x, str)][:n] if isinstance(v, list) else []


def ingredients_ok(h, ing):
    """3.0.35: czy baza ma pełny skład po polsku. Kopia nie zawiera tekstu składu, a aplikacja musi wiedzieć, czy brak alergenu
    na liście coś znaczy (jest skład i go nie ma), czy to po prostu brak danych. Skład w innym języku się nie liczy: tak samo ocenia
    go aplikacja (ingredientsReadable w app/core.js). Tagi „pl:…” to składniki z polskiego tekstu, których baza nie rozpoznała."""
    st = tags(pick(h, 'states_tags', 'states'), 80)
    if 'en:ingredients-completed' not in st or not (ing or h.get('ingredients_n')):
        return False
    pl = [t[3:] for t in ing if t.startswith('pl:')]
    # Same nierozpoznane składniki bez śladu polszczyzny („pl:Pasteurised Skimmed Milk”) to skład w innym języku.
    if pl and len(pl) == len(ing) and not re.search(r'[ąćęłńóśźż]|\b(sol|cukier|woda|mleko|maka|mieso|olej|kultury|bakterii|z|i|w)\b', ' '.join(pl).lower().replace('-', ' ')):
        return False
    return text(h.get('lang'), 5) == 'pl' or bool(pl)


# 3.0.40: alergeny wyczytane z listy składników. Baza często nie zaznacza alergenu, choć w składzie jest „mleko”; kopia nie ma tekstu
# składu, więc bez tego aplikacja polecała twaróg osobie z alergią na mleko. Tylko dodajemy, nigdy nie usuwamy.
ING_ALLERGENS = {
    'en:milk': r'(?<!coconut )(?<!almond )(?<!oat )(?<!soy )(?<!soya )(?<!rice )\bmilk\b|\bmilkfat|\bdairy\b|\bbuttermilk|(?<!cocoa )(?<!shea )(?<!peanut )(?<!nut )(?<!almond )\bbutter\b(?! bean)|\bcheese|(?<!coconut )\bcream\b(?! of tartar)|\bwhey|\byogh?urt|\blactose|\bcasein|\bquark\b|\bkefir|\bmozzarella|\bmascarpone|\bparmigiano|\bricotta|\bcurd\b(?<!bean curd)',
    'en:gluten': r'\bgluten\b|(?<!buck)\bwheat|\bbarley|\brye\b|\boats?\b|\bspelt|\bsemolina|\bmalt\b|\bdurum|\bbulgur|\bcouscous|\bkamut',
    'en:eggs': r'\beggs?\b(?! plant)|\balbumen|\blysozyme',
    'en:nuts': r'\btree nut|\bnuts?\b(?<!coco nut)(?<!pine nut)|\bhazelnut|\balmond|\bwalnut|\bcashew|\bpistachio|\bpecan|\bmacadamia|\bbrazil nut',
    'en:peanuts': r'\bpeanut', 'en:soybeans': r'\bsoya?\b|\bsoybean|\btofu', 'en:sesame-seeds': r'\bsesame|\btahin', 'en:celery': r'\bceler',
    'en:mustard': r'\bmustard', 'en:sulphur-dioxide-and-sulphites': r'\bsul(f|ph)ite|\b(meta|di)bisulf|\be22[0-8]\b|\bsul(f|ph)ur dioxide',
    'en:fish': r'\bfish\b|\bsalmon|\btuna|\bcod\b|\bherring|\banchov|\bmackerel|\bsardine|\bpollock|\btrout',
    'en:crustaceans': r'\bcrustacean|\bshrimp|\bprawn|\bcrab\b|\blobster', 'en:molluscs': r'\bmollus|\bmussel|\bsquid|\boyster|\bclam\b', 'en:lupin': r'\blupin'}
ING_ALLERGENS = {k: re.compile(v) for k, v in ING_ALLERGENS.items()}


def polish_words(path=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'data.js')):
    """Polskie nazwy alergenów z app/data.js (jedno źródło słów dla aplikacji i kopii)."""
    src = open(path, encoding='utf-8').read()
    src = src[src.index('const PROFILE_OPTIONS'):src.index('diet: [')]
    out = {}
    for tag, words in re.findall(r"tags: \['(en:[a-z-]+)'\],(?: butter: true,)? words: \[([^\]]*)\]", src):
        out[tag] = [' ' + w for w in re.findall(r"'([^']*)'", words)]
    return out


PL_ALLERGENS = polish_words()
PL_BUTTER = re.compile(r' masl(o|a|em|u) (?!(z )?(kakaow|shea|karite|roslinn|orzech|orzesz|arachid|migdal|sezam|kokosow|slonecznik|pistacj|nerkow|mango))')


def allergens_from_ingredients(ing):
    out = []
    for t in ing:
        lang, _, name = t.partition(':')
        s = ' ' + unicodedata.normalize('NFD', name.lower().replace('ł', 'l')).encode('ascii', 'ignore').decode().replace('-', ' ').strip() + ' '
        if re.search(r' (bez|free|without) ', s):
            continue
        for tag, rx in ING_ALLERGENS.items():
            if tag in out:
                continue
            # W polu na polski skład bywa tekst angielski („pl:Pasteurised Skimmed Milk”), więc angielskie nazwy sprawdzamy zawsze.
            if rx.search(s) or lang == 'pl' and (any(w in s for w in PL_ALLERGENS.get(tag, [])) or tag == 'en:milk' and PL_BUTTER.search(s)):
                out.append(tag)
    return out


def compact(h):
    """Tylko pola, których używa aplikacja, w kształcie jak w API Open Food Facts."""
    code = str(h.get('code') or '')
    if not CODE_RE.match(code):
        return None
    name = text(h.get('product_name_pl')) or text(h.get('product_name'))
    if not name:
        return None
    n = h.get('nutriments') if isinstance(h.get('nutriments'), dict) else {}
    nut = {}
    for k in NUTRIMENTS:
        if k == 'sodium_100g':
            continue
        v = n.get(k)
        if isinstance(v, (int, float)) and not isinstance(v, bool) and v >= 0:
            nut[k] = round(float(v), 3)
    # 3.0.19: sód tylko wtedy, gdy brakuje soli – aplikacja wylicza z niego sól (× 2,5).
    sod = n.get('sodium_100g')
    if 'salt_100g' not in nut and isinstance(sod, (int, float)) and not isinstance(sod, bool) and sod >= 0:
        nut['sodium_100g'] = round(float(sod), 4)
    ing = tags(h.get('ingredients_tags'), 200)
    stores = h.get('stores')
    stores = stores.split(',') if isinstance(stores, str) else stores if isinstance(stores, list) else []
    nova = h.get('nova_group')
    p = {
        'code': code, 'product_name': name, 'brands': text(h.get('brands'), 80), 'quantity': text(h.get('quantity'), 40),
        'image_front_small_url': text(h.get('image_front_small_url'), 300), 'image_front_url': text(h.get('image_front_url'), 300),
        'nutriscore_grade': text(h.get('nutriscore_grade'), 20), 'nova_group': nova if isinstance(nova, int) and 1 <= nova <= 4 else None,
        # Dodatki E z listy składników; gdy składu brak – „nie wiadomo” (null).
        'additives_tags': [t for t in ing if re.match(r'^en:e\d{3}', t)] if (ing or h.get('ingredients_n')) else None,
        'allergens_tags': list(dict.fromkeys(tags(pick(h, 'allergens_tags', 'allergens')) + allergens_from_ingredients(ing))), 'traces_tags': tags(pick(h, 'traces_tags', 'traces')),
        'ingredients_analysis_tags': tags(pick(h, 'ingredients_analysis_tags', 'ingredients_analysis')),
        'labels_tags': tags(pick(h, 'labels_tags', 'labels')),
        'ing_ok': 1 if ingredients_ok(h, ing) else '',
        'nutriments': nut, 'categories_hierarchy': [t for t in tags(pick(h, 'categories_tags', 'categories'), 60) if TAG_RE.match(t)],
        # Nazwy kategorii po ludzku (tekst). W nowej wyszukiwarce „categories” to lista tagów – wtedy pomijamy.
        'categories': text(h.get('categories'), 300) if isinstance(h.get('categories'), str) else '',
        'stores': [s.strip()[:40] for s in stores if isinstance(s, str) and s.strip()][:10],
    }
    # Puste pola usuwamy, żeby pliki były mniejsze.
    return {k: v for k, v in p.items() if v not in ('', [], {}) or k in ('additives_tags',) and v == []}, int(h.get('unique_scans_n') or 0)


def polish_ingredients(h, p):
    """Tekst składu po polsku do liczenia składników na stronach półek. Tylko gdy baza ma pełny polski skład (ing_ok)."""
    if not p.get('ing_ok'):
        return ''
    return text(h.get('ingredients_text_pl'), 2000) or (text(h.get('ingredients_text'), 2000) if h.get('lang') == 'pl' else '')


def shop_categories(path=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'data.js')):
    """Klucze półek z app/data.js (SHOP_CATEGORIES)."""
    src = open(path, encoding='utf-8').read()
    src = src[src.index('const SHOP_CATEGORIES'):]
    return re.findall(r"key: '(en:[a-z-]+)'", src[:src.index('];')])


# Produkty z polskim kodem (590…), którym w bazie brakuje oznaczenia „Polska” (ok. 12,6 tys. w X 2026).
# Bierzemy tylko te opisane po polsku (język produktu „pl” albo polska nazwa), żeby na listach nie było francuskich nazw.
def pl_code_q(field='countries'):
    return f'code:590* AND NOT {field}:"{COUNTRY}"'


def polish_described(h):
    return h.get('lang') == 'pl' or bool(text(h.get('product_name_pl')))


# Do uzupełnienia bez produktu w ręku: zdjęcie jest w bazie, przepisanego tekstu brak.
def needs(st, pl=True):
    # Skład przepisujemy po polsku, więc tylko przy produktach opisanych po polsku; tabela wartości to same liczby.
    k = ''
    if pl and 'en:ingredients-to-be-completed' in st and 'en:ingredients-photo-selected' in st:
        k += 's'
    if 'en:nutrition-facts-to-be-completed' in st and 'en:nutrition-photo-selected' in st:
        k += 'w'
    return k


def name_candidate(h):
    """Polski kod, opis w obcym języku, ale jest zdjęcie przodu: ktoś przepisze polską nazwę z opakowania."""
    code, name, front = str(h.get('code') or ''), text(h.get('product_name')), text(h.get('image_front_url'), 300)
    if not CODE_RE.match(code) or not name or not front.startswith('https://images.openfoodfacts.org/'):
        return None
    return {'c': code, 'n': name[:80], 'b': text(h.get('brands'), 60), 'i': text(h.get('image_front_small_url'), 300), 'f': front,
            's': int(h.get('unique_scans_n') or 0)}


def fetch_all(src, limit=None, log=print, states=None, names=None, texts=None):
    field = country_field(src)
    base_q = f'{field}:"{COUNTRY}"'
    total = detect(src, base_q)
    log(f'Produktów w Polsce (wg wyszukiwarki): {total}; pole kraju: {field}; strona: {src.page_max}; prefiks: {src.prefix_style}')
    parts = partitions(src, base_q)
    log(f'Części zapytania: {len(parts)}, produktów razem: {sum(n for _, n in parts)}')
    try:
        extra_q = pl_code_q(field)
        extra = partitions(src, extra_q)
    except Exception as e:  # dodatek: przy kłopocie z wyszukiwarką publikujemy samą Polskę
        log(f'Polskie kody bez oznaczenia „Polska”: pominięte ({e})')
        extra = []
    log(f'Polskie kody bez oznaczenia „Polska”: {sum(n for _, n in extra)} w {len(extra)} częściach')
    products, pop = {}, {}
    added = 0
    for q, n in parts + [(q, n) for q, n in extra]:
        is_extra = bool(extra) and q.startswith(extra_q)
        try:
            d = src.get(q, size=src.page_max, fields=FIELDS)
            hits = d.get('hits') or []
            if len(hits) < min(n, src.page_max) * 0.98:
                raise RuntimeError(f'Za mało wyników dla {q}: {len(hits)} z {n}')
        except Exception as e:
            if not is_extra:
                raise
            log(f'Pominięta część z polskim kodem: {e}')
            continue
        for h in hits:
            if not isinstance(h, dict):
                continue
            if is_extra and names is not None and not polish_described(h) and str(h.get('code')) not in products:
                cand = name_candidate(h)
                if cand:
                    names[cand['c']] = cand
            if is_extra and (str(h.get('code')) in products or not polish_described(h)):
                continue
            r = compact(h)
            if r:
                p, scans = r
                products[p['code']] = p
                pop[p['code']] = scans
                if texts is not None:
                    t = polish_ingredients(h, p)
                    if t:
                        texts[p['code']] = t
                added += 1 if is_extra else 0
                if states is not None:
                    k = needs(set(tags(pick(h, 'states_tags', 'states'), 80)), polish_described(h))
                    if k:
                        states[p['code']] = k
        if limit and len(products) >= limit:
            break
    log(f'Dodane z polskim kodem: {added}')
    return products, pop


def write_missions(products, pop, states, out, built, top=500, names=None):
    """data/uzupelnij.json: najpopularniejsze produkty do uzupełnienia ze zdjęć (misje w aplikacji).
    items – skład/wartości ze zdjęć; names – polskie kody opisane w obcym języku, do których brakuje polskiej nazwy."""
    codes = sorted((c for c in states if c in products), key=lambda c: (-pop.get(c, 0), c))[:top]
    items = [{'c': c, 'n': products[c].get('product_name', ''), 'b': products[c].get('brands', ''), 'i': products[c].get('image_front_small_url', ''),
              's': int(pop.get(c, 0)), 'k': states[c]} for c in codes]
    nm = sorted((names or {}).values(), key=lambda x: (-x['s'], x['c']))[:top]
    write_json(os.path.join(out, 'uzupelnij.json'), {'built': built, 'count': len(states), 'items': items, 'namesCount': len(names or {}), 'names': nm})
    return len(items)


def write_json(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))


def scan_tiers(pop):
    """Progi rzadkości: epicka = 10% najrzadziej skanowanych produktów, rzadka = do 40%, reszta zwykła."""
    vals = sorted(int(v or 0) for v in pop.values())
    if not vals:
        return {'epic': 2, 'rare': 10}
    q = lambda f: vals[min(len(vals) - 1, int(f * (len(vals) - 1)))]
    epic = max(1, q(0.10))
    return {'epic': epic, 'rare': max(epic + 1, q(0.40))}


QTY_RE = re.compile(r'(?:(\d+)\s*[x×]\s*)?(\d+(?:[.,]\d+)?)\s*(kg|g|mg|l|ml|cl|dl)(?![a-ząćęłńóśźż])', re.I)
QTY_UNIT = {'kg': (1000, 'g'), 'g': (1, 'g'), 'mg': (0.001, 'g'), 'l': (1000, 'ml'), 'ml': (1, 'ml'), 'cl': (10, 'ml'), 'dl': (100, 'ml')}
HIST_URL = 'https://rafalmsolutions.github.io/dobre-czy-nie/data/qhist.json'


def qty_norm(q):
    """Gramatura do porównań: '4 x 125 g' → '500 g', '1,5 l' → '1500 ml'. None, gdy nie da się odczytać."""
    m = QTY_RE.search(q or '')
    if not m:
        return None
    n = int(m.group(1)) if m.group(1) else 1
    f, unit = QTY_UNIT[m.group(3).lower()]
    v = round(n * float(m.group(2).replace(',', '.')) * f, 1)
    if v <= 0 or v > 100000:
        return None
    return f'{v:g} {unit}'


def update_history(products, prev, day):
    """Historia gramatur (skurczflacja): [data, tekst z etykiety, gramatura]. Nowy wpis tylko przy zmianie gramatury."""
    hist = {}
    for code, h in (prev or {}).items():
        if isinstance(h, list) and CODE_RE.match(str(code)):
            ok = [x for x in h if isinstance(x, list) and len(x) == 3 and all(isinstance(y, str) for y in x)]
            if ok:
                hist[code] = ok[-6:]
    changed = 0
    for code, p in products.items():
        qn = qty_norm(p.get('quantity'))
        if not qn:
            continue
        h = hist.get(code, [])
        if not h:
            hist[code] = [[day, p.get('quantity', '')[:40], qn]]
        elif h[-1][2] != qn:
            hist[code] = (h + [[day, p.get('quantity', '')[:40], qn]])[-6:]
            changed += 1
        if len(hist[code]) > 1:
            p['qchg'] = hist[code][-3:]
    return hist, changed


def load_prev_hist(path=None, url=HIST_URL, log=print):
    try:
        if path and os.path.exists(path):
            with open(path, encoding='utf-8') as f:
                return json.load(f)
        if url:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode('utf-8'))
    except Exception as e:  # brak historii to nie błąd: zaczynamy od dziś
        log(f'Historia gramatur: brak poprzedniej ({e.__class__.__name__}).')
    return {}


def store_slug(v):
    import unicodedata
    t = unicodedata.normalize('NFD', str(v or '').lower().replace('ł', 'l'))
    return re.sub(r'[^a-z0-9]', '', ''.join(c for c in t if not unicodedata.combining(c)))[:40]


def store_catalog(products, top=200, min_n=2):
    """Sklepy wpisywane przy produktach w Open Food Facts (pole stores, tekst od kupujących): nazwa w najczęstszej pisowni
    i liczba produktów. Z tego aplikacja podpowiada sklepy, także spoza listy znanych sieci."""
    count, names = defaultdict(int), defaultdict(lambda: defaultdict(int))
    for p in products.values():
        seen = set()
        for raw in p.get('stores', []):
            name = re.sub(r'\s+', ' ', str(raw)).strip()[:40]
            key = store_slug(name)
            if len(key) < 2 or key.isdigit() or re.search(r'https?:|www\.', name, re.I) or key in seen:
                continue
            seen.add(key)
            count[key] += 1
            names[key][name] += 1
    out = []
    for key, n in sorted(count.items(), key=lambda kv: (-kv[1], kv[0])):
        if n < min_n:
            break
        best = sorted(names[key].items(), key=lambda kv: (-kv[1], kv[0]))[0][0]
        out.append({'key': key, 'name': best[:1].upper() + best[1:], 'n': n})
        if len(out) >= top:
            break
    return out


def build(products, pop, out, built=None, log=print, prev_hist=None, texts=None):
    # Liczba skanów w Open Food Facts: z niej wersja D liczy rzadkość karty w albumie.
    for code, p in products.items():
        if pop.get(code):
            p['unique_scans_n'] = int(pop[code])
    built = built or time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
    hist, changed = update_history(products, prev_hist or {}, built[:10])
    write_json(os.path.join(out, 'qhist.json'), hist)
    log(f'Historia gramatur: {len(hist)} produktów, {changed} zmian od poprzedniej kopii.')
    shards = defaultdict(dict)
    for code, p in products.items():
        shards[code[-3:]][code] = p
    for key, items in shards.items():
        write_json(os.path.join(out, 'p', key + '.json'), items)
    cats = defaultdict(list)
    for code, p in products.items():
        for t in p.get('categories_hierarchy', []):
            cats[t].append(code)
    written = 0
    for t, codes in cats.items():
        if len(codes) < CAT_MIN:
            continue
        codes.sort(key=lambda c: (-pop.get(c, 0), c))
        write_json(os.path.join(out, 'c', t.replace(':', '_') + '.json'),
                   {'tag': t, 'count': len(codes), 'products': [products[c] for c in codes[:CAT_MAX]]})
        written += 1
    if texts:
        shop = {c for t in shop_categories() for c in cats.get(t, [])[:CAT_MAX]}  # listy w cats są już ułożone wg popularności
        sklady = {c: texts[c] for c in sorted(shop) if c in texts}
        write_json(os.path.join(out, 'sklady.json'), sklady)
        log(f'Teksty składów na strony półek: {len(sklady)} z {len(shop)} produktów.')
    stores = store_catalog(products)
    write_json(os.path.join(out, 'stores.json'), {'country': COUNTRY, 'built': built, 'stores': stores})
    log(f'Sklepy: {len(stores)} nazw z produktów.')
    meta = {'built': built, 'country': COUNTRY,
            'products': len(products), 'categories': written, 'source': 'Open Food Facts (ODbL)',
            'scanTiers': scan_tiers(pop),
            # 3.0.35: ile produktów ma pełny skład po polsku, a ile ma tylko zaznaczone alergeny (przy alergii: „nie wiemy”).
            'ingOk': sum(1 for p in products.values() if p.get('ing_ok')),
            'nutriscore': sum(1 for p in products.values() if p.get('nutriscore_grade') in ('a', 'b', 'c', 'd', 'e')),  # 3.0.41: ile produktów ma literę Nutri-Score
            'allergensNoIng': sum(1 for p in products.values() if p.get('allergens_tags') and not p.get('ing_ok'))}
    write_json(os.path.join(out, 'meta.json'), meta)
    log(f'Pełny skład po polsku: {meta["ingOk"]}; alergeny bez składu: {meta["allergensNoIng"]}.')
    log(f'Zapisano: {len(products)} produktów w {len(shards)} plikach, {written} kategorii.')
    return meta


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default='site/data')
    ap.add_argument('--base', default=SEARCH)
    ap.add_argument('--pause', type=float, default=0.2)
    ap.add_argument('--page-max', type=int, default=1000)
    ap.add_argument('--limit', type=int, default=None, help='tylko do testów: zatrzymaj po N produktach')
    ap.add_argument('--min-products', type=int, default=1000, help='przerwij, jeśli pobrano mniej (chroni przed opublikowaniem pustej kopii)')
    ap.add_argument('--prev-hist', default='datacache/qhist.json', help='historia gramatur z poprzedniej kopii')
    ap.add_argument('--hist-url', default=HIST_URL, help='zapas: historia z opublikowanej strony; pusty = bez')
    a = ap.parse_args(argv)
    src = Source(a.base, a.pause, a.page_max)
    states, names, texts = {}, {}, {}
    products, pop = fetch_all(src, a.limit, states=states, names=names, texts=texts)
    if len(products) < a.min_products:
        print(f'Za mało produktów ({len(products)} < {a.min_products}). Nie publikuję.', file=sys.stderr)
        return 1
    meta = build(products, pop, a.out, prev_hist=load_prev_hist(a.prev_hist, a.hist_url), texts=texts)
    print(f'Do uzupełnienia ze zdjęć: {len(states)}, w kolejce: {write_missions(products, pop, states, a.out, meta["built"], names=names)}, bez polskiej nazwy: {len(names)}')
    print(f'Zapytań do wyszukiwarki: {src.calls}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
