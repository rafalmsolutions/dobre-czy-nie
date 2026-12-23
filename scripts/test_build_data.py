#!/usr/bin/env python3
"""Test skryptu build_data.py na podmienionej wyszukiwarce (bez internetu).
Wyszukiwarka testowa naśladuje prawdziwą: liczy dokładnie tylko do 10 000 wyników,
odrzuca za duże strony (HTTP 422) i obsługuje prefiks kodu (code:590*).
Dwa tryby: stara wyszukiwarka (countries_tags, categories_tags…; pole „countries” istnieje, ale daje 0 wyników)
i nowa z 12.2026 (countries, categories, labels, allergens, traces, states; stare nazwy w zapytaniu → HTTP 400)."""
import json, os, random, re, shutil, sys, tempfile, threading, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

sys.path.insert(0, os.path.dirname(__file__))
import build_data as B

random.seed(7)
DB = []
for i in range(23000):
    prefix = random.choice(['590'] * 7 + ['400', '301', '850', '20'])
    code = prefix + ''.join(random.choice('0123456789') for _ in range(13 - len(prefix)))
    cats = random.choice([['en:dairies', 'en:yogurts'], ['en:dairies', 'en:cheeses'], ['en:snacks'], ['en:rare-thing']])
    if i % 997 == 0:
        cats = ['en:only-few']
    DB.append({'code': code, 'product_name': f'Produkt {i}' if i % 50 else '', 'product_name_pl': f'Produkt PL {i}' if i % 3 == 0 and i % 9 else None,
               'brands': ['Marka', 'Inna'] if i % 4 == 0 else 'Marka', 'nutriscore_grade': 'abcde'[i % 5], 'nova_group': (i % 4) + 1,
               'ingredients_tags': ['en:milk', 'en:e330'] if i % 2 else [], 'ingredients_n': 2 if i % 2 else None,
               'nutriments': {'salt_100g': (i % 30) / 10, 'sugars_100g': i % 40, 'junk_100g': 1, 'fat_100g': 'zle'},
               'categories_tags': cats, 'stores': ['Lidl'] if i % 5 == 0 else None, 'unique_scans_n': i % 100,
               'allergens_tags': ['en:milk'], 'image_front_small_url': '<script>',
               'states_tags': (['en:ingredients-to-be-completed', 'en:ingredients-photo-selected'] if i % 7 == 0 else []) + (['en:nutrition-facts-to-be-completed', 'en:nutrition-photo-selected'] if i % 11 == 0 else []) + (['en:nutrition-facts-to-be-completed'] if i % 13 == 0 else []) + (['en:ingredients-completed'] if i % 2 and i % 7 else []),
               'lang': 'pl' if i % 9 else 'fr', 'image_front_url': f'https://images.openfoodfacts.org/images/products/{i}/front_fr.400.jpg' if i % 9 == 0 else ''})
# kategoria z mniej niż 5 produktami (i=0, 997, ... → 24 sztuki – zostawiamy tylko 3)
for k, p in enumerate([p for p in DB if p['categories_tags'] == ['en:only-few']]):
    if k >= 3:
        p['categories_tags'] = ['en:snacks']
DB = list({p['code']: p for p in DB}.values())


NEW_NAMES = {'categories_tags': 'categories', 'allergens_tags': 'allergens', 'traces_tags': 'traces', 'labels_tags': 'labels', 'states_tags': 'states'}


def as_new_index(p):
    """Produkt tak, jak zwraca go nowa wyszukiwarka: nowe nazwy pól, sklepy jako tagi (stores_tags)."""
    out = {NEW_NAMES.get(k, k): v for k, v in p.items()}
    if out.get('stores'):
        out['stores'] = [x.lower() for x in out['stores']]
    return out


class H(BaseHTTPRequestHandler):
    calls = 0
    new = False

    def log_message(self, *a):
        pass

    def do_GET(self):
        H.calls += 1
        qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        q = qs['q'][0]
        if H.new and re.search(r'\b(countries|categories|states)_tags:', q):
            self.send_response(400); self.end_headers()
            self.wfile.write(b'{"errors":[{"title":"QueryCheckError","description":"Search field \'countries_tags\' not found in index config"}]}'); return
        size = int(qs.get('page_size', ['10'])[0])
        if size > 500:
            self.send_response(422); self.end_headers(); self.wfile.write(b'{"detail":"page_size too large"}'); return
        pres = re.findall(r'code:(\d+)\*', q)  # „code:590* AND … AND code:5901*” → kod musi pasować do każdego prefiksu
        hits = [p for p in DB if all(p['code'].startswith(x) for x in pres)]
        cf = 'countries' if H.new else 'countries_tags'
        if not H.new and re.search(r'\bcountries:', q):  # stara wyszukiwarka: pole „countries” puste (błąd w jej konfiguracji)
            hits = []
        elif f'NOT {cf}:' in q:  # produkty bez oznaczenia „Polska” (co dziewiąty: opis po francusku)
            hits = [p for p in hits if p.get('lang') == 'fr']
        elif f'{cf}:' in q:
            hits = [p for p in hits if p.get('lang') != 'fr']
        if H.new:
            hits = [as_new_index(p) for p in hits]
        n = len(hits)
        fields = qs.get('fields', [''])[0].split(',')
        body = {'hits': [{k: v for k, v in p.items() if k in fields} for p in hits[:size]],
                'count': min(n, 10000), 'is_count_exact': n <= 10000}
        self.send_response(200); self.send_header('Content-Type', 'application/json'); self.end_headers()
        self.wfile.write(json.dumps(body).encode())


srv = ThreadingHTTPServer(('127.0.0.1', 0), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
out = tempfile.mkdtemp()
ok = fail = 0


def t(name, cond, info=''):
    global ok, fail
    if cond: ok += 1
    else:
        fail += 1; print('FAIL', name, str(info)[:300])


rc = B.main(['--out', out, '--base', f'http://127.0.0.1:{srv.server_port}/search', '--pause', '0', '--min-products', '100', '--prev-hist', '', '--hist-url', ''])
t('exit 0', rc == 0, rc)
meta = json.load(open(os.path.join(out, 'meta.json')))
named = [p for p in DB if (p['product_name'] or p['product_name_pl']) and p.get('lang') != 'fr']  # opisane po francusku: tylko jako kandydaci do polskiej nazwy
t('wszystkie produkty z nazwą', meta['products'] == len(named), (meta, len(named)))
shard = json.load(open(os.path.join(out, 'p', named[0]['code'][-3:] + '.json')))
p = shard[named[0]['code']]
t('produkt w paczce po 3 ostatnich cyfrach', p['code'] == named[0]['code'])
t('marki z listy', all(isinstance(json.load(open(os.path.join(out, 'p', f)))[c]['brands'], str) for f in os.listdir(os.path.join(out, 'p'))[:5] for c in list(json.load(open(os.path.join(out, 'p', f))))[:3]))
t('tylko znane wartości odżywcze', set(p['nutriments']) <= set(B.NUTRIMENTS) and 'fat_100g' not in p['nutriments'], p['nutriments'])
t('obraz bez zmian (aplikacja i tak sprawdza https)', 'image_front_small_url' in p)
y = json.load(open(os.path.join(out, 'c', 'en_yogurts.json')))
t('kategoria: najwyżej 200', len(y['products']) == 200 and y['count'] > 200, len(y['products']))
scans = [next(d for d in DB if d['code'] == x['code'])['unique_scans_n'] for x in y['products']]
t('kategoria: najpopularniejsze najpierw', scans == sorted(scans, reverse=True), scans[:10])
t('mała kategoria pominięta', not os.path.exists(os.path.join(out, 'c', 'en_only-few.json')))
t('dodatki z listy składników', any(x.get('additives_tags') == ['en:e330'] for x in y['products']))
t('brak składu = dodatki nieznane', any(x.get('additives_tags') is None for x in y['products']))
t('sklepy', any(x.get('stores') == ['Lidl'] for f in os.listdir(os.path.join(out, 'p'))[:20] for x in json.load(open(os.path.join(out, 'p', f))).values()))
t('zapytania: rozsądna liczba (z drugim przebiegiem po polskich kodach)', H.calls < 900, H.calls)
# Historia gramatur (skurczflacja)
t('historia gramatur zapisana', os.path.exists(os.path.join(out, 'qhist.json')))
t('gramatura: wielopak i jednostki', B.qty_norm('4 x 125 g') == '500 g' and B.qty_norm('1,5 l') == '1500 ml' and B.qty_norm('75 cl') == '750 ml' and B.qty_norm('12 sztuk') is None)
c = '5900000000017'
h, n = B.update_history({c: {'quantity': '360 g'}}, {}, '2026-10-20')
p2 = {c: {'quantity': '340 g'}}; h, n = B.update_history(p2, h, '2026-11-03')
t('zmiana gramatury wykryta', n == 1 and p2[c]['qchg'][-1][2] == '340 g' and p2[c]['qchg'][0][2] == '360 g', p2)
p3 = {c: {'quantity': '340g'}}; h, n = B.update_history(p3, h, '2026-11-10')
t('inny zapis tej samej gramatury to nie zmiana', n == 0 and len(h[c]) == 2, h[c])
h4, _ = B.update_history({}, h, '2026-11-17')
t('historia produktu znikniętego z bazy zostaje', c in h4)
t('złe dane w historii pominięte', B.update_history({}, {'abc': [['x']], c: 'zle'}, '2026-11-17')[0] == {})
mis = json.load(open(os.path.join(out, 'uzupelnij.json')))
t('misje: plik z kolejką', 0 < len(mis['items']) <= 500 and mis['count'] >= len(mis['items']), (len(mis['items']), mis.get('count')))
t('misje: najpopularniejsze najpierw', [x['s'] for x in mis['items']] == sorted([x['s'] for x in mis['items']], reverse=True))
t('misje: tylko gdy jest zdjęcie (s = skład, w = wartości)', all(x['k'] in ('s', 'w', 'sw') for x in mis['items']) and any(x['k'] == 'sw' for x in mis['items']))
t('polskie nazwy: kandydaci tylko z polskim kodem, obcym opisem i zdjęciem przodu', isinstance(mis.get('names'), list) and len(mis['names']) > 0 and all(x['c'].startswith('590') and x['f'].startswith('https://images.openfoodfacts.org/') for x in mis['names']) and mis.get('namesCount', 0) >= len(mis['names']), (len(mis.get('names') or []), mis.get('namesCount')))
t('encje HTML w nazwach zamienione na litery', B.text('Baton z czekolad&#261; &amp; orzechami') == 'Baton z czekoladą & orzechami')
t('skład do przepisania tylko po polsku', B.needs({'en:ingredients-to-be-completed', 'en:ingredients-photo-selected', 'en:nutrition-facts-to-be-completed', 'en:nutrition-photo-selected'}, False) == 'w')
t('polski kod bez „Polska”: tylko po polsku', B.polish_described({'lang': 'pl'}) and B.polish_described({'lang': 'fr', 'product_name_pl': 'Jabłka'}) and not B.polish_described({'lang': 'fr', 'product_name': 'Mousseline'}))
cat_st = B.store_catalog({'1': {'stores': ['Lidl', 'Społem PSS']}, '2': {'stores': ['lidl ', 'spolem pss', 'http://x.pl']}, '3': {'stores': ['Żabka']}})
t('sklepy: łączenie pisowni, liczba produktów, bez adresów i pojedynczych', [(x['key'], x['n']) for x in cat_st] == [('lidl', 2), ('spolempss', 2)] and cat_st[0]['name'] == 'Lidl', cat_st)
t('sklepy: plik stores.json w kopii', os.path.exists(os.path.join(out, 'stores.json')))
# Nowa wyszukiwarka (12.2026): nowe nazwy pól – kopia ma wyjść taka sama jak ze starej.
H.new = True
out2 = tempfile.mkdtemp()
rc3 = B.main(['--out', out2, '--base', f'http://127.0.0.1:{srv.server_port}/search', '--pause', '0', '--min-products', '100', '--prev-hist', '', '--hist-url', ''])
t('nowe nazwy pól: exit 0', rc3 == 0, rc3)
meta2 = json.load(open(os.path.join(out2, 'meta.json')))
t('nowe nazwy pól: tyle samo produktów i kategorii', (meta2['products'], meta2['categories']) == (meta['products'], meta['categories']), (meta2, meta))
y2 = json.load(open(os.path.join(out2, 'c', 'en_yogurts.json')))
t('nowe nazwy pól: kategoria z hierarchią', y2['count'] == y['count'] and all(x['categories_hierarchy'] == ['en:dairies', 'en:yogurts'] for x in y2['products']), y2['count'])
t('nowe nazwy pól: lista tagów nie trafia do nazwy kategorii', all('categories' not in x for x in y2['products']))
t('nowe nazwy pól: alergeny', all(x.get('allergens_tags') == ['en:milk'] for x in y2['products']))
mis2 = json.load(open(os.path.join(out2, 'uzupelnij.json')))
t('nowe nazwy pól: misje ze stanów', mis2['count'] == mis['count'], (mis2['count'], mis['count']))
t('nowe nazwy pól: sklepy', any(x.get('stores') == ['lidl'] for f in os.listdir(os.path.join(out2, 'p'))[:20] for x in json.load(open(os.path.join(out2, 'p', f))).values()))
shutil.rmtree(out2)
H.new = False
# 3.0.35: znacznik pełnego składu po polsku.
OK = {'code': '5900000000999', 'product_name': 'X', 'lang': 'pl', 'ingredients_tags': ['en:flour'], 'states_tags': ['en:ingredients-completed']}
ing = lambda **k: B.compact({**OK, **k})[0].get('ing_ok')
t('skład: pełny po polsku', ing() == 1)
t('skład: brak stanu albo do uzupełnienia', ing(states_tags=[]) is None and ing(states_tags=['en:ingredients-to-be-completed']) is None)
t('skład: sam alergen bez składu', ing(ingredients_tags=[], allergens_tags=['en:milk']) is None)
t('skład: tylko w obcym języku', ing(lang='de') is None and ing(lang='de', ingredients_tags=['en:flour', 'pl:mieszanka-ziol']) == 1)
t('skład: angielski tekst w polskim polu', ing(ingredients_tags=['pl:Pasteurised Skimmed Milk', 'pl:Lactic Acid Bacteria Culture']) is None)
# 3.0.40: alergeny z listy składników.
al = lambda *tags_, **k: B.compact({**OK, 'ingredients_tags': list(tags_), **k})[0].get('allergens_tags') or []
t('alergeny ze składników: twaróg 5900120070066', al('pl:Pasteurised Skimmed Milk', 'pl:Lactic Acid Bacteria Culture') == ['en:milk'])
for tags_, want in [(['en:skimmed-milk'], ['en:milk']), (['pl:maslo-ekstra'], ['en:milk']), (['pl:ser-twarogowy'], ['en:milk']), (['en:oat-flakes', 'en:oat'], ['en:gluten']), (['en:wheat-flour'], ['en:gluten']), (['en:hazelnut'], ['en:nuts']), (['en:peanut-butter'], ['en:peanuts']), (['en:soya-lecithin'], ['en:soybeans']), (['pl:żółtko-w-proszku'], ['en:eggs']),
                    (['en:coconut-milk'], []), (['en:cocoa-butter', 'pl:maslo-kakaowe'], []), (['en:buckwheat'], []), (['en:nutmeg', 'en:coconut', 'en:pine-nut'], []), (['pl:bez-glutenu'], []), (['en:eggplant'], []), (['en:maltodextrin'], []), (['en:lactic-ferments', 'pl:kwas-mlekowy'], []), (['en:butternut-squash'], [])]:
    t('alergeny ze składników: ' + ', '.join(tags_), al(*tags_) == want, al(*tags_))
t('alergeny ze składników: nie kasują zaznaczonych', al('en:milk', allergens_tags=['en:soybeans', 'en:milk']) == ['en:soybeans', 'en:milk'])
t('skład: nowa nazwa pola stanów', ing(states_tags=None, states=['en:ingredients-completed']) == 1)
t('meta: liczby składów', 0 < meta['ingOk'] < meta['products'] and meta['allergensNoIng'] == meta['products'] - meta['ingOk'], (meta.get('ingOk'), meta.get('allergensNoIng')))
# Teksty składów na strony półek: tylko pełny polski skład, tylko półki ze sklepu.
pi = lambda p, **h: B.polish_ingredients(h, p)
t('tekst składu: polski', pi({'ing_ok': 1}, ingredients_text_pl='mleko, sól', lang='pl') == 'mleko, sól')
t('tekst składu: bez pełnego składu nic', pi({}, ingredients_text_pl='mleko') == '')
t('tekst składu: obcy język nic', pi({'ing_ok': 1}, ingredients_text='milk, salt', lang='en') == '')
t('półki ze sklepu', 'en:milks' in B.shop_categories() and len(B.shop_categories()) >= 40, len(B.shop_categories()))
o2 = tempfile.mkdtemp(); mp = {str(5900000000000 + i): {'code': str(5900000000000 + i), 'product_name': 'x', 'categories_hierarchy': ['en:milks'], 'nutriments': {}} for i in range(6)}
B.build(mp, {}, o2, log=lambda *a: None, texts={'5900000000001': 'mleko', '5900000000099': 'spoza półek'})
t('sklady.json: tylko produkty z półek', json.load(open(os.path.join(o2, 'sklady.json'), encoding='utf-8')) == {'5900000000001': 'mleko'})
shutil.rmtree(o2)
# Pusta wyszukiwarka nie może opublikować pustej kopii.
saved = DB[:]; DB.clear()
rc2 = B.main(['--out', tempfile.mkdtemp(), '--base', f'http://127.0.0.1:{srv.server_port}/search', '--pause', '0', '--prev-hist', '', '--hist-url', ''])
t('pusta odpowiedź: błąd, nie publikujemy', rc2 == 1, rc2)
DB.extend(saved)
shutil.rmtree(out)
print(f'build_data: {ok} OK, {fail} błędów')
sys.exit(1 if fail else 0)
