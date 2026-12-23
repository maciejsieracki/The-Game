# 13 — FINAL CONTROL, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA (wg dispatchu)
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-TECHNICZNE-20261223
GOAL: Gracz nie widzi skrótu „P-A”; teksty z nazwami z kodu mają listę A/B/C do decyzji właściciela, bez zmiany locales dla tych kluczy.
ZMIANY/COMMIT: stan końcowy 0f673b364 (gałąź claude-wip/d5-teksty-tech). Łańcuch: 39ecb032d (dispatch), 44f233697 (zmiana), 0f673b364 (tabela K4). Baza 2dfd846dc = tip poz. 27 (rust-port-wip/claude-d5-numer-zgl-fc), merge-base zgodny z dispatchem. Zakres vs baza: 8 plików, +261 −9.
Allowlista (zmierzona, `git diff --name-only 2dfd846dc..0f673b364`): locales/{pl,en}/ui-panels.ftl (1 klucz), locales/{pl,en}/ui-empire.ftl (1 klucz), src-tauri/frontend-v2/tools/i18n-web-divergence.json (+2 wpisy, tylko pl), src-tauri/frontend-v2/tools/i18n-ticket-number.test.mjs, dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-TECHNICZNE-20261223/{00-dispatch.md, 10b-k4-tabela-r1.md}. Poza allowlistą: brak. src/ i gra/: bez zmian. `git diff --check 2dfd846dc..HEAD`: rc 0.

## Zarzuty (orzeczenie per numer)

1. NAPRAW. Tabela per klucz jest w repo (10b, 103 wiersze z tt-gates/k4-keys.txt, 0 brakujących; wszystkie 103 mają PL i EN A/B/C albo „= A/B”). Dodatkowo 9 kluczy z pełnego skanu w drugiej tabeli. Locales nie zmienione dla tych kluczy (zmiana dotyczy tylko 2 kluczy).
   Korekta liczb (nie blokuje): grupy w zarzucie i w odpowiedzi są błędne. Stan z listy: err-field-power-* = 11 (nie 10), k08d-handel-* = 13 (nie 12), k08e-karty-b-* = 7. Razem 31 (nie 29). Tabela zawiera wszystkie 31 wiersze z właściwymi plik:linia (ui-errors.ftl:5–15, ui-city3.ftl:143–174, ui-city3.ftl:459–498).
   Nie zweryfikowano: status „K4 w :74” i odsyłacze do 10-operator-r1.md. Plik jest nieśledzony i leży poza zakresem czytania tej rundy (katalog raportów). Status K4 mierzę na artefakcie w repo.

2. NAPRAW. Zmierzone: 112 unikalnych kluczy w k4-scan.txt (257 wierszy), 103 na liście, 9 poza nią. Osiem EN-only + kcs-zdrowie-dodaje-do-wzrost (PL i EN, „p.p”). Zgadza się z odpowiedzią. Liczba 115 była błędna, potwierdzono. Klasyfikacja w drugiej tabeli: cytaty EN sprawdzone na źródle (kus-wyl-to-miasto-dziedziczy ui-city.ftl:83 „e.g. "Greeks"”; k04c-kultura-kazda-cywilizacja-ma-religie ui-city.ftl:288 „e.g. Polytheism, Animism”; k04c-porzadek-sz-i-prawo-sa ui-city.ftl:371 „e.g. army…”). Słowo „end-of-turn” w ui-city3.ftl:542 jest zwykłym zdaniem EN, nie identyfikatorem widocznym dla gracza (w src występuje tylko w komentarzach).

3. DO DECYZJI CZŁOWIEKA. Zarzut trafny: w repo nie ma definicji układu A/B/C dla brzmienia tekstów. W śledzonych plikach A/B/C występuje wyłącznie jako format pytania do właściciela: `.cursor/rules/abc-pelna-forma.mdc:9` („warianty A/B/C, co najmniej dwa za i dwa przeciw oraz rekomendację”), `.claude/skills/civ-autobot/SKILL.md:135`. Definicja robocza (A = usunięcie nazwy, B = pojęcie z glosariusza, C = usunięcie wzmianki) jest w 10b (legenda) i jest oznaczona w pliku jako robocza. Wymaga decyzji właściciela w pełnej formie ABC w głównym czacie orkiestratora (C-043). Do tego czasu locales dla tych 29–31 kluczy pozostają bez zmian (zweryfikowane diffem).

## Uwagi poza zarzutami (nie wymagają poprawki przed integracją)
- K2, EN bez wpisu w divergence: pow-subtitle i edpl-pkt-kanon-p-a zmieniły też EN, a w JSON są tylko wpisy pl. Zweryfikowano, że web nie ma angielskiego tekstu tych fraz (`git grep -e 'Empire strength' -e 'Respect %'` w 2dfd846dc: jedyne trafienie to locales/en/ui-panels.ftl:27). Wpis EN nie jest wymagany, a harness:i18n przechodzi.
- Weryfikacja w przeglądarce: w tej rundzie nie renderowano paneli (pow-subtitle, edpl). Zmiana jest czysto tekstowa. Bramki harness:i18n i harness:newgame działają w headless Chromium, ale nie zrzucają tych dwóch widoków.
- harness:newgame: 6 wpisów KNOWN_BUG_Q27 (city_states_count, civ_types_count) to znany, niezwiązany problem. nieoczekiwane=0.
- Uwagi w 10b (poza zakresem K4, niezweryfikowane w tej rundzie): literówka „parametów” w k04c-kultura-brak-danych-silnika-hak (ui-city.ftl:334) i otwarty nawias w kcs-odejmij-korupcje-dzis-staly (ui-city.ftl:207). Kandydat na osobny temat.

## Kryteria końca (K1) — pomiar na 0f673b364

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 PL pow-subtitle | `git show 0f673b364:locales/pl/ui-panels.ftl` → „Siła imperium — punkty obiektywne · ranking · Respekt %”; python: wartość == oczekiwana, a stara wartość minus „ (P-A)” == nowa: True | spełnione |
| K1 EN pow-subtitle | „Empire strength — objective points · ranking · Respect %”; == oczekiwana: True; stara minus „ (P-A)” == nowa: True | spełnione |
| K1 PL edpl-pkt-kanon-p-a | „pkt (bez mnożnika epoki)”; == oczekiwana: True; stara minus „kanon P‑A · ” == nowa: True | spełnione |
| K1 EN edpl-pkt-kanon-p-a | „pts (without era multiplier)”; == oczekiwana: True; stara minus „P-A canon · ” == nowa: True | spełnione |
| K1 nazwy kluczy bez zmian | `git diff 2dfd846dc..HEAD -- locales \| grep -c '^+[a-z]'` = 4 (te same 4 linie kluczy, tylko wartości) | spełnione |
| K2 wpisy divergence | 2 nowe wpisy (pow-subtitle pl, edpl-pkt-kanon-p-a pl), reason „decyzja właściciela 2026-12-23, wariant A”, tylko te klucze | spełnione |
| K2 bramki z webem zielone | `npm run harness:i18n` → WYNIK: PASS; `npm run check` → rc 0; `npm run test:i18n` → 7/7 pass; testy K4 w i18n-ticket-number.test.mjs (ok 7, ok 8) | spełnione |
| K3 test pilnuje P-A | `node --test tools/i18n-ticket-number.test.mjs` na 0f673b364: 8/8 ok. Ten sam plik na bazie 2dfd846dc: 7 pass, 1 fail; test „skrótu P-A” czerwony z 4 trafieniami (pl/en ui-panels.ftl:27, pl/en ui-empire.ftl:483) | spełnione |
| K4 lista per klucz | 10b: 103 wiersze z tt-gates/k4-keys.txt, brak brakujących (0/103); 9 wierszy w drugiej tabeli; każdy wiersz ma PL i EN A/B/C albo „bez zmian”; locales bez zmian dla tych kluczy | spełnione (artefakt w repo) |
| K4 status w raporcie operatora | nieśledzony 10-operator-r1.md, poza zakresem czytania tej rundy | nie mierzalne tutaj (powód: raport nieśledzony, katalog raportów wyłączony z oceny) |
| K5 przebieg CI na gałęzi | wymaga pushu przez dział; agenci nie pushują | nie mierzalne tutaj (powód: brak pushu, granice dispatchu); w raporcie NIE WYKONANO |

Dodatkowe pomiary (bramki z dispatchu i reguła „pokaż oba teksty”):
- typecheck (`tsc --noEmit`): rc 0.
- check: rc 0.
- test:i18n: 7/7 pass.
- harness:i18n: WYNIK: PASS.
- harness:newgame: rc 0; nieoczekiwane=0; KNOWN_BUG 6 (poza zakresem).
- `node --test` na 39 plikach test w src i tools: 291 pass, 0 fail, rc 0.
- `git diff --check 2dfd846dc..HEAD`: rc 0.
- Reguła „pokaż oba teksty z wywołania t()”: src-tauri/frontend-v2/src/ui/powerOverlayHud.ts:168 `t('pow-subtitle')` (PL i EN jak w K1); src-tauri/frontend-v2/src/ui/empireDetailPanel.ts:3913 `i18nT('edpl-pkt-kanon-p-a')` (PL i EN jak w K1).
- Widoczny P-A w src (poza komentarzami i komunikatem binarnym): brak.

## Odstępstwa od procedury
- Nie uruchamiano natywnej aplikacji Tauri (zgodnie z dispatchem).
- Cargo nieużywane w tej rundzie, nic do usunięcia z CARGO_TARGET_DIR.
- Worktree przeglądu (fc-KSTY-TECHNICZNE-20261223-r1 i pomocniczy fc-base-r1) usunięte po pomiarach.
- Ten raport jest zapisany jako zamówiony artefakt tego zadania.

## Werdykt
PASS-WITH-NOTES. K1, K2 i K3 spełnione z pomiarem. K4 spełnione na artefakcie w repo (103+9 kluczy). Zarzut 1 i 2 NAPRAW (zrobione w 0f673b364, korekta liczby 29→31 nieobowiązkowa, bo dotyczy nieśledzonego raportu). Zarzut 3 DO DECYZJI CZŁOWIEKA. K5 NIE WYKONANO (poza zakresem tej rundy). defenseNeeded=false.

NASTĘPNY KROK: decyzja właściciela w formie ABC (główny czat orkiestratora, C-043) dla brzmienia 31 kluczy z tabeli 10b; po niej integracja po poz. 27 zgodnie z dispatchem.
DEPLOY/PUSH: NIE WYKONANO
RUNDY: 1/5
