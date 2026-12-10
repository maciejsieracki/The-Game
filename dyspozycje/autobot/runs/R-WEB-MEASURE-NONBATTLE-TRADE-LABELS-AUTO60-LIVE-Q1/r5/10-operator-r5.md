STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; gra/ bez zmian)
TEMAT: R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1
GOAL: r5 — P2 (etykiety listy ofert/karty umowy/terenu) i P3 (zapis→wczytanie) na bazie 12af28608 vs kandydacie 26724737a; P1 uznane w r4.
ZMIANY/COMMIT: tylko runs/<ID>/pomiary/ (p2-labels-render.cjs, p2-live-probe.cjs, p3-saveload.cjs, wyniki JSON, 2 PNG) + ten raport. gra/ bez zmian. Kandydat zweryfikowany: 26724737a (potomek 12af28608, `git diff --stat` 17 plików gra/). Uwaga: wskazany w zadaniu punkt startowy d0afa9def NIE zawiera kodu kandydata (gałąź dispatchów); kod do pomiaru wzięty z 26724737a i 12af28608.

## P2 — etykiety (headless Chromium, prawdziwe moduły gry zbudowane esbuildem: diplomacy-goods, diplomacyGoodsLabel, diplomacy-display, terrain-names; harness p2-labels-render.cjs)
Wejście: aktywne dostępy Sól/Koń/Żelazo/Ruda/Ruda żelaza/Ruda cyny/Drewno; magazyn sol 0, kon 3, zelazo 0, ruda 5, ruda_zelaza 2, drewno 7.

| Pozycja | BAZA 12af28608 | KANDYDAT 26724737a |
|---|---|---|
| Sól | Sól ×0 | Sól ×0 |
| Koń | Koń ×3 | Koń ×3 |
| Żelazo | Żelazo ×0 | Żelazo ×0 |
| Ruda miedzi | Ruda miedzi ×5 | Ruda miedzi ×5 |
| Ruda żelaza (lista ofert) | „Ruda_zelaza ×2” (na końcu listy, klucz ruda_zelaza) | „Ruda żelaza ×2” (osobna pozycja) |
| Ruda cyny | „Ruda cyny ×0” z błędnym kluczem „ruda cyny” (spacja) | „Ruda cyny ×0”, klucz ruda_cyny |
| Karta umowy: ruda_zelaza | „Ruda_zelaza” | „Ruda żelaza” |
| Karta umowy: ruda_cyny | „Ruda_cyny” | „Ruda cyny” |
| Zapas ruda_zelaza bez aktywnej etykiety (fallback) | „Ruda_zelaza ×4” | „Ruda żelaza ×4” |
| Teren polarny | Polarny | Polarny |
| Teren plytkie_morze | Płytkie morze | Płytkie morze |
| „Wybrzeże” w TEREN_LABEL_PL | brak | brak |
| Duplikat pozycji (ruda miedzi/żelaza) | brak | brak |
| pageerror | 0 | 0 |

Obserwacja: ×0 dla Soli/Konia/Żelaza i „Polarny” działają już w bazie na poziomie modułów (kandydat nie zmienia tych wartości w tym harnessie); zmiana kandydata widoczna w pomiarze = „Ruda żelaza”/„Ruda cyny” (etykieta + klucz). Zrzuty: pomiary/p2-base.png, pomiary/p2-cand.png; dane: pomiary/p2-wyniki.json.

NIE ZMIERZONO (z powodem):
- Lista ofert w REALNYM oknie negocjacji gry: na bundlu kandydata (?playtest=mapa) audiencja AI otwiera się (pomiary/p2-live-probe-cand.json, 0 pageerror), ale w panelu „Dobra handlowe → Surowce” jest „—” (gracz w tej mapie nie ma surowców), a klik „Umowa wymiany surowców” nie otworzył listy (selecty: brak). Dojście do listy wymagałoby haka ustawiającego magazyn/surowce w gra/ (zakaz, decyzja B1). Zamiast tego: ten sam kod etykiet w Chromium (tabela wyżej) — nie jest to pełny panel gry.
- Brak „(hex.zloze=sol)” w polu Teren warzelni: nie mierzone na żywo (poza zakresem P2 r5; pokrywa je test strażnika wiki-no-dev-keys i SALTKEYTXT).
- „Płytkie morze” w panelu/ścieżce ruchu (main.ts TEREN_LABEL_PL zamiast lokalnej mapy): zmierzone tylko jako etykieta modułu, nie jako widoczny tooltip na żywo.

## P3 — zapis→wczytanie (żywy bundle ?playtest=mapa, hak __tradeEraSaveLoadTestDebug; p3-saveload.cjs)
- Oferta handlu AI→gracz (drewno 2 ⇄ kamień 2) + skrzynka: zapis OK (negotiationInSlot 1), wczytanie bez błędu, 0 pageerror — BAZA i KANDYDAT identyczne (oba po wczytaniu mają ilość 50 zamiast 2 — normalizacja epoki handlu, przedistniejąca, bez różnicy baza/kandydat). Pliki: pomiary/p3-saveload-{base,cand}.json.
- Oferta z kluczem ruda_zelaza i zapis legacy z kluczem 'ruda': NIE ZMIERZONO — hak wstrzykuje tylko drewno/kamień, ustawienie magazynu/oferty rudy żelaza wymaga zmiany gra/ (zakaz). Z kodu: klucz ruda (miedź) w kandydacie bez zmian (LABEL_TO_ASCII_KEY 'Ruda'→'ruda'), ruda_zelaza to osobny klucz zapisu generycznego (city.surowce), więc stary zapis nie jest przemapowywany — wniosek z kodu, nie z pomiaru.

## TESTY
node p2-labels-render.cjs (base+cand): wynik w p2-wyniki.json; p3-saveload.cjs base i cand: 0 pageerror, loadError null. Chromium: /usr/bin/google-chrome, --disable-gpu --no-sandbox --disable-dev-shm-usage, jeden proces naraz.
WERDYKT: bez regresji w zmierzonych etykietach; zmiana kandydata zgodna z założeniem (Ruda żelaza/Ruda cyny osobne i czytelne; baza pokazuje „Ruda_zelaza”).
BLOKADY: brak (luki NIE ZMIERZONO wyżej, przez decyzję B1 bez haka w gra/).
RUNDY: 5/5 (ostatnia).
UWAGI-DLA-ORKIESTRATORA: (1) ×0 i „Polarny” już w bazie na poziomie modułu — jeśli oczekiwano różnicy, sprawdzić, czy te poprawki weszły wcześniej do 12af28608; (2) dla pełnego dowodu listy ofert w oknie negocjacji potrzebny hak testowy ustawiający magazyn (osobny temat, zmiana gra/); (3) sprzątanie wykonane wg dispatchu r5: usunięto /home/user/vb-p2-base, vb-base, vb-cand, alltrade-out, vb-base-src.
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
