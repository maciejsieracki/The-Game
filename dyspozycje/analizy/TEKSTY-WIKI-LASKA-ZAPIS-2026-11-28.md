# Teksty wiki i komunikat bramki: okno łaski, blokada zapisu, skarbiec (R-WEB-WIKI-GRACE-SAVE-TEXT-Q1, tag WIKI2)

## Stan wiążący
- Baza: `origin/main` = `f9fef0d81` (FALA 942). Zmiana tylko tekstowa: 4 pliki wiki źródłowej (`docs/PORADNIK-GRACZA/`), wygenerowany `gra/src/data/wikiBundle.json`, literały i komentarze w `gra/src/game/no-negative-stocks.ts`, nowy guard `gra/tools/civpedia-okno-laski-zapis-tekst-guard-test.cjs`. Logika, liczby i balans nietknięte.
- Bramki (surowe wyniki z tej rundy): tsc `--noEmit` exit 0; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; ai-test 297/0; no-negative-stocks-test 25/0, -endturn 19/0, -end-turn-gate-levers 34/0, -projection 49/0, -c2 44/0, -ai 8/0; starvation-no-food-gate 31/0; save-block-pre-capital 26/0; glod-wojska-karencja 40/0; end-turn-block-event 36/0; end-turn-gate-projection-only 49/0; nowy guard GREEN 10/0 (na bazie f9fef0d81 RED, 10 braków).
- NIE ZMIERZONO: `end-turn-input-stability-test` (wymaga przeglądarki Chromium, brak w środowisku: `/opt/pw-browsers/...`); `no-negative-stocks-c3-turn-test` (wymaga `--dist` z buildu, nie uruchamiano — zakaz buildu). Oba niezwiązane z tekstem wiki; do uruchomienia przez orkiestratora w środowisku z przeglądarką.
- Pomiar live w przeglądarce tekstów: NIE ZMIERZONO.

## Zmiany
1. **Wiki (PORADNIK):**
   - `14-ai-zagrozenia.md` §90 — okno łaski: tury 1–15 barbarzyńcy nie wykonują tury (brak spawnu, ruchu, ataków), na każdym poziomie; klucz `barbarzyncy_okno_laski_tury` (`gra/data/ai-params.json` = 15; `barbarians.ts:715-716`).
   - `08-ekonomia-imperium.md` §50.3 — utrzymanie jednostek gracza = 0 (żywność, złoto, surowce) w turach 1–15; od tury 16 wraca (`ai-free-unit-upkeep.ts:43-44`, `utrzymanie_gracza_okno_laski_tury` = 15).
   - `17-zaawansowane.md` §100.2 i `01-pierwsze-kroki.md` §1.3 — blokada zapisu do założenia pierwszego miasta, komunikat „Zapis niedostępny przed założeniem pierwszego miasta” (`gra/src/main.ts:43088`), wczytanie zawsze działa (komentarz `main.ts`, „Wczytywanie nie jest blokowane”).
   - Regeneracja: `node gra/tools/bundle-wiki-for-game.cjs` (diff bundla = 1 linia zmienionego JSON).
2. **Komunikat bramki skarbca** (`no-negative-stocks.ts`, literał komunikatu `evaluateEndTurnStocks`): „Zwiększ podatki, zmniejsz racje albo rozwiąż jednostkę.” → „Zwiększ podatki albo rozwiąż jednostkę (dla żywności także zmniejsz racje).” Racje są dźwignią wyłącznie spichlerza (`suwak-zywnosc`, `levers`), więc przy brakach skarbca tekst nie obiecuje już obniżki racji. Żaden test nie pinował starego literału (grep: brak w `gra/tools`).
3. **Komentarze:** nagłówek `no-negative-stocks.ts` mówił, że żywność blokuje turę; poprawiono na: dla AI oba zasoby, dla GRACZA blokuje wyłącznie skarbiec (Q44A / FALA 941).
4. **Guard:** `gra/tools/civpedia-okno-laski-zapis-tekst-guard-test.cjs` — 10 asercji na wikiBundle (4 rozdziały). Argument opcjonalny = ścieżka innego bundla (mutacja: bundle bazowy → RED 10 braków, exit 1).

## Rozbieżności z dispatchem (do decyzji orkiestratora)
- Dispatch pisze „od t17 pojawiają się obozy/spawny”. Kod mówi inaczej: okno blokuje tury 1–15 włącznie (`barbariansGraceBlocksTurnEnd`, `barbarians.ts:700-710`), a od domknięcia tury 16 barbarzyńcy działają jak dotąd. Start spawnów to osobny parametr `barbarzyncy_start_tura` = 5, ograniczony oknem. W wiki opisano wersję z kodu (tury 1–15, powrót po 15/16), nie „t17”.
- Dispatch wspomina o „×0,75 głodu wojska” i „−10% zdrowia od 3. tury na Trudnym” jako opisie okna. Nie dodawano tych liczb do wiki (wykraczają poza okno łaski; osobny temat z już istniejącym `glod-wojska` w `50.3`).

## Nie zmienione (świadomie)
- `main.ts:18882` („Zwiększ produkcję żywności lub zmniejsz racje w miastach”) — poprawny tekst dla żywności.
- Opisy dźwigni `OPIS_DZWIGNI_ID` (`suwak-zywnosc` = „obniżka racji żywności”) — poprawne.
- Test `end-turn-block-event-test` (tytuł „Nie można zakończyć tury”, podtytuł ze „Spichlerz państwa (żywność)”) — zielony bez zmian.
