STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K01A-K03-20270101
GOAL: Poz. 169: naprawić czerwone run-k01a i run-k03-units (pozostałość D5-144) albo nazwać przyczynę i właściciela.
ZMIANY/COMMIT: commit w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k01a, gałąź claude-wip/d5-k01a (baza 6ffc27538e; SHA HEAD podany w polu commit wyniku). Allowlista: src-tauri/frontend-v2/tools/** (dom-harness/k-odstepstwa.mjs, run-k03-units.mjs, mutate-k03-units.mjs, mutate-k01a.mjs, dom-harness-ci-exceptions.json), .github/workflows/frontend-v2.yml, tools/bramki-przed-push.map.json (tools/**), katalog runu. Bez zmian w gra/, src/ui/** i locales/**.

## Przyczyna (K1, plik:linia)

run-k03-units (czerwony przy 11 różnicach, EXIT 1):
- Harness porównywał z pinem edb8fb56. Port K03 jest już przepięty na web 9b019a7d8 (repin UI-3-E): src-tauri/frontend-v2/src/ui/cityPanel/k03-cards.ts:505-511 (K03_RETIRED, linie :670 i :684 w 9b). Przy pinie edb8 różnice obejmowały teksty z 9b (m.in. kroki 5/7/10 Mennicy, Targowisko, „1 tys.” -> „1k”, „1,5 tys.” -> „1,5k”), które nie są odstępstwami zarejestrowanymi.
- Przy pinie 9b19a7d8 (`pin-9b`) zostało 7 różnic. Wszystkie są zarejestrowanymi odstępstwami nazwa-z-kodu (tools/i18n-web-divergence.json, klucze kcs-* i k08d-handel-*, decyzja właściciela 2026-12-23 wg opisu rejestru), których tabela ODSTEPSTWA w tools/dom-harness/k-odstepstwa.mjs nie miała dla run-k03-units. Port 1:1 względem 9b poza tymi wpisami nie różni się w żadnym miejscu.
- Defekty harnessu: tools/dom-harness/mutate-k03-units.mjs:37 (kotwica 'formatManpowerK(mp.manpowerBiezacy)' już nie istnieje, port używa formatManpowerCompact, k03-cards.ts:306) i :41 (kotwica formuły Targowiska usunięta przy repinie UI-2-G). Dwie mutacje kończyły się błędem ustawienia (EXIT 2), nie wykryciem.

run-k01a (czerwony w dokumentacji i w wyjątkach CI: tools/dom-harness-ci-exceptions.json, wpis run-k01a.mjs):
- Markery bloków K01A wskazują web 9b019a7d8 (tools/dom-harness/run-k01a.mjs, K_REV_WEB3; src-tauri/frontend-v2/src/ui/cityPanel/k01a-fundament.ts:32, :41, :48). Czerwień z wpisu wyjątku i z nagłówka manifestu (tools/repin-ui2g-kblocks-manifest.json, note: „--pin-dir <WEB 86d510c66>”) wynika z podania webu 86d510c66: A 82 rozbieżności, S, V, E (błąd bundla __k01a_pin_ref.ts:280 — fragment z niewłaściwego zakresu), F.
- Kanoniczne wywołanie bramki (--pin-dir web 9b019a7d8 + --sel-pin-dir edb8fb56, jak w verify-repin-ui2-copies.mjs z pinFull z manifestu) było ZIELONE już przed zmianą (A,B,C,D,S,T,I,V,E,F: OK).
- mutate-k01a.mjs: M6 (kotwica 'cityPanel.ts:290-296', mutate-k01a.mjs:~61) i M8 (marker 86d510c66:1943-1949) nie istniały w aktualnych markerach, więc mutacje nie startowały. Poprawione na markery 9b (k01a-fundament.ts:32).

Nie znaleziono błędu portu K01A ani K03 niezarejestrowanego w rejestrze. Właściciel decyzji nie jest potrzebny; w tym temacie nie zmieniono treści portu ani rejestru.

## Zmiany

1. tools/dom-harness/k-odstepstwa.mjs: nowa tabela 'run-k03-units' (17 wpisów szablonowych, klucze rejestru kcs-* i k-list z rejestru, każdy użyty w wyjściu pinu; martwe wpisy są raportowane).
2. tools/dom-harness/run-k03-units.mjs: wyjście pinu przechodzi przez applyOdstepstwa (tylko zarejestrowane odstępstwa); raport martwych wpisów; komentarze po angielsku.
3. tools/dom-harness/mutate-k03-units.mjs: dwie kotwice zaktualizowane do bieżącego portu (16/16 mutacji wykrytych).
4. tools/dom-harness/mutate-k01a.mjs: M6 i M8 na markery 9b019a7d8 (9/9 wykrytych, linia bez mutacji zielona); komunikat użycia wskazuje pin 9b + --sel-pin-dir edb8.
5. .github/workflows/frontend-v2.yml (krok K-series): dodany katalog $web9b_dir (git archive repin-ui3-9b019a7d przez web-pins.sh sha) i dwa polecenia: run-k03-units.mjs --pin-dir "$web9b_dir" oraz run-k01a.mjs --pin-dir "$web9b_dir" --sel-pin-dir "$pin_dir". Wpisy run-k01a.mjs i run-k03-units.mjs usunięte z tools/dom-harness-ci-exceptions.json.
6. tools/bramki-przed-push.map.json: gate frontend-v2-harnesy-k dostał te dwa polecenia (ten sam łańcuch bash -c, pin 9b przez git archive), wymagany obiekt git 9b019a7d8 i dwie rozbieżności udokumentowane (powód ASCII). Bez tego test K2 (bramki) był czerwony.

## Pomiar PRZED / PO

| Pomiar | PRZED | PO |
|---|---|---|
| run-k03-units, pin edb8fb56 (pin-manifest) | EXIT 1, asercji=34, roznic=11 | nie dotyczy (referencja K03 = 9b) |
| run-k03-units, pin 9b019a7d8 | EXIT 1, roznic=7 (wszystkie zarejestrowane odstępstwa bez wpisu w tabeli) | EXIT 0, asercji=34, roznic=0, brak martwych wpisów |
| run-k03-units, pin 86d510c66 | EXIT 1, roznic=11, K03_RETIRED FAIL (linie 9b != 86) | nie dotyczy |
| mutate-k03-units (pin 9b) | EXIT 2, 14/16 wykonane, 2 błędy ustawienia | EXIT 0, 16/16 wykrytych |
| run-k01a, pin 9b + sel edb8 (kanoniczne) | EXIT 0 ZIELONE | EXIT 0 ZIELONE (bez zmiany kodu harnessu) |
| run-k01a, pin 86d510c66 + sel edb8 | EXIT 1 (A,S,V,E,F) | nie dotyczy (zły pin, udokumentowany) |
| mutate-k01a (pin 9b + sel edb8) | EXIT 2 (M6 kotwica nieistniejąca) | EXIT 0, 9/9 wykrytych, linia zielona |
| Czas run-k03-units (pin 9b) | real 1,28 s, user 1,45 s (PRZED 1,7 s real, 1,6 s user przy edb8) | |
| Czas run-k01a (pin 9b + sel edb8) | real 0,90 s, user 0,94 s | |

Pomiary czasu wykonano przy obciążeniu innych tematów na 4 rdzeniach; różnice są rzędu szumu.

## Testy

- Zielone: run-k03-units (EXIT 0), run-k01a (EXIT 0, A,B,C,D,S,T,I,V,E,F), mutate-k03-units 16/16, mutate-k01a 9/9, npm-free: node tools/check-dom-harness-ci.mjs (ok; 18 wpisów poza CI, było 20).
- node --test: tools/k-odstepstwa.test.mjs 12/12; tools/check-dom-harness-ci.test.mjs + check-frontend-ci-paths.test.mjs + dom-harness-run-helpers.test.mjs 33/33 i 7/7; tools/bramki-przed-push.test.mjs 84/84 (wcześniej K2 czerwony, naprawiony); check-web-pins-ci, workflows-sha-pin, workflows-node24 27/27.
- Pełny zbiór frontend-v2 (find src tools -name '*.test.mjs' bez check-frontend-ci-paths, jak gate frontend-v2-testy-node): 108 plików, 1057 testów, 1050 pass, 0 fail, rc 0 (3 min 44 s real).
- actionlint .github/workflows/frontend-v2.yml: EXIT 0. git diff --check: czysto.
- Bramka języka: `node tools/i18n/check-new-code-en.mjs --base 6ffc27538e --head HEAD`: 0 trafień, 1 ostrzeżenie (klucz rejestru `kcs-zdrowie-dodaje-do-wzrost` w k-odstepstwa.mjs:29 zawiera słowo „dodaje”; klucza nie zmieniam, bo jest zgodny z rejestrem).
- Bramka lokalna frontend-v2-harnesy-k (komenda z mapy, bash -c): EXIT 0, PRZYPADKI=17 OK=17.
- Nie uruchomiono: pełnego npm run check (wymaga całego zestawu repin/verify), CI na GitHub, Playwright i natywnej aplikacji Tauri (zakaz z dispatchu).

## Granice

- Bez push, merge, PR, deploy, zmian w gra/. Web tylko przez git archive/git show.
- Cargo: nie uruchamiano, katalog .target nie powstał (brak usuwania).
- npm ci wykonano w src-tauri/frontend-v2 worktree (node_modules, ignorowane przez git).
- git add dla konkretnych plików (bez -A).

BLOKADY: brak. Nie zgłoszono DECISION_REQUIRED: wszystkie odstępstwa K03 są w rejestrze, a K01A nie ma różnicy portu.

RUNDY: 1/10 (runda 1 wykonana w całości; bez ponownej pracy po FAIL).

NASTĘPNY KROK: Evaluator (haiku/medium) weryfikuje commit i pomiary powyżej (w tym ponowne uruchomienie run-k03-units i run-k01a na pinach 9b i edb8), następnie Final Control i integracja orkiestratora. Do sprawdzenia w CI po integracji: krok K-series frontend-v2.yml z $web9b_dir (działa tylko na GitHub, lokalnie zweryfikowane przez actionlint i odtworzenie komend).

DEPLOY/PUSH: NIE WYKONANO
