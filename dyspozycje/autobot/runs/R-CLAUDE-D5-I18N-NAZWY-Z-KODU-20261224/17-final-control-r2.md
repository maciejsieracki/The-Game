> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 17 — Final Control, runda 2/5 — R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224
GOAL: Gracz nie widzi w polskiej ani angielskiej wersji nazwy funkcji, pola, pliku ani stałej z kodu; zdania są zrozumiałe i mówią to samo co dotąd (wariant B, rejestr D5 poz. 44).
ZMIANY/COMMIT: brak zmian w repo (FC niczego nie commituje). Badany stan: 8db48a40c (gałąź claude-wip/d5-nazwy-z-kodu). Baza e7d23dacae672655e25ebf5355700eb9c9a2d12c, merge-base = baza. Zakres: 56 plików, wszystkie w allowliście (w tym B3 i Q6), brak zmian w gra/, `git diff --check` czysty. Worktrees FC i bazowy usunięte po zapisie raportu.

## Werdykt i powody FAIL (realne wady, wymagają rundy 3)

1. K1: tabela `10b-k1-tabela-przed-po-r1.md` jest nieaktualna względem HEAD 8db48a40c. Kolumny PO w 4 kluczach (7 komórek) pochodzą z 16e13e6a9 (zob. zarzut 2, F1).
2. B2: brak testu na nieaktualny wpis dla `PIX_TEXT_DIVERGENCE` w `run-repin-ui3b.mjs`. Logika istnieje w harnessie, ale żaden `*.test.mjs` jej nie sprawdza (zob. F2).

Pozostałe ustalenia nie blokują same w sobie, ale muszą wejść do rundy 3 (F3–F10).

## Pomiary kryteriów (K1–K7 oraz B1–B3, T1–T10)

| Kryterium | Pomiar (polecenie → wynik) | Wynik |
|---|---|---|
| K1 zmiany kluczy | skrypt porównujący `locales/{pl,en}/*.ftl` base vs 8db48a40c → PL zmienione 152, EN zmienione 152, zbiory równe, dodane 0, usunięte 0 | spełnione (zmiany) |
| K1 tabela przed/po | parser tabeli: 152 wiersze = 152 unikalne klucze = zmienione klucze; kolumny PRZED zgodne z bazą; kolumny PO porównane z 8db48a40c (⏎ znormalizowane) → 7 komórek nieaktualnych w 4 kluczach: `err-field-power-fields` PL/EN, `err-field-power-finite` PL/EN, `err-field-power-not-number` PL/EN, `err-load-no-generation` EN | NIESPEŁNIONE |
| K1 wyłączenia | tabela deklaruje 9 wyłączeń z powodami (sekcja „Wyłączenia”), wykaz odczytu obecny | nie da się zmierzyć niezależnie: lista 10b-k4 leży poza zakresem czytania katalogu raportów; wymienione osobno |
| K2 strażnik | `node --test tools/i18n-nazwy-z-kodu.test.mjs`: HEAD 3/3 pass, RC=0; base (test i lib skopiowane do worktree bazowego, potem usunięte): 1 fail, RC=1, 282 wiersze naruszeń | spełnione (czerwony na bazie, zielony na HEAD) |
| K3 kind i powody | 87 wpisów `kind: nazwa-z-kodu`, każdy z powodem „decyzja właściciela 2026-12-23, poz. 44 rejestru D5, wariant B”; piny (86d510c66, 9b019a7d8, dde5e903, edb8fb56, 07d2fbd7) bez zmian; `npm run check` RC=0; `i18n-overlay.mjs` nietknięty; istniejące wpisy: 52 plural i 8 legacy bez zmian, 2 plural rozszerzone (F7) | spełnione z uwagami (F6, F7) |
| K4 newgame | `npm run harness:newgame` RC=0: oczekiwane=141, known_bug=6 (Q27, jak wcześniej), nieoczekiwane=0, nieaktualne=0 | spełnione |
| K4 surowe repin | ui2c: HEAD 557 / BAZA 560 (RC=1 obie); ui3b: HEAD 37 / BAZA 37 (RC=1 obie, PIX_różnych 6 obie); ui3c: HEAD 0 / BAZA 40 (HEAD RC=0, baza RC=1); ui3d: HEAD 0 / BAZA 0 (RC=0) | spełnione w sensie „bez nowych nieopisanych różnic”; ui2c czerwony także na bazie (F5) |
| K5 pełne teksty | `node --test tools/i18n-nazwy-z-kodu-tekst.test.mjs`: 29 przypadków (wymóg ≥15), PL i EN, prawdziwy `@fluent/bundle`, pass 2/2 | spełnione |
| K6 dowód wizualny | brak zrzutów panelu handlu, panelu porządku i ekranu startu przed/po dla 1280x720 i 360x640 (w scratchpadzie są zrzuty innych tematów) | NIESPEŁNIONE; nie blokuje wg B1 i Q5 |
| K7 CI po pushu | nie wykonywane przez agentów | poza zakresem; nie blokuje wg dispatchu |
| B1 | jak K6 | jw. |
| B2 | ui3c: spacja końcowa obsłużona przez `asRendered` (0 różnic); ui3b: 3 PNG `siege-*@360x640` jako jawna lista `PIX_TEXT_DIVERGENCE`, ale brak testu na wpis nieaktualny | częściowo (F2) |
| B3 | allowlista rozszerzona o controller/*, rendering/visibleMapSvg.ts, native-harness, i18n-visible-text.allow.json, $where w fieldPower.ts — zgodnie z diffem | spełnione |
| T1–T9 | sprawdzone w locales HEAD: create-unconfirmed-text/-title, ng-loading, ng-create-session, start-catalog-read, start-opening-wizard, ng-unsupported-note, ng-hotseat-unavailable, ng-sum-no-preview, session-title, session-render-info, error-stale-render, sld-idb-warning, kcs-potencjal (magazyn), Skarbiec „rośnie o”, postęp „rośnie o”, procent równowagi (PL/EN), EN gross trade, edpl-grupy (PL/EN), k04c-kultura, err-field-power-missing — zgodne z dispatchem; brak `+=` (test K2) | spełnione |
| T10 | `where` w err-field-power-* przekazywane jako nr jednostki (fieldPower.ts:53–105); ścieżka `units[N].power` tylko w `message` (log) | spełnione (civ-id: zob. zarzut 3) |

Testy i bramki CI (kolejno, na 8db48a40c, lokalny worktree, `npm ci` OK):
- Obiekty pinów weba: 5/5 obecnych, `gra/src/ui/newGameFlow.ts` w 86d510c66 obecny.
- `node --test` wszystkich `*.test.mjs` (57 plików): 475 testów, pass 475, fail 0, RC=0; real 1m34s, user 1m30s.
- `npm run check`: RC=0 (wszystkie verify-*); real 16,3 s, user 15,1 s.
- `harness:i18n`: WYNIK PASS, RC=0; `typecheck:harness`: RC=0; `harness:i18n:mutate`: RC=0 (wszystkie mutacje czerwone); real 1m11s, user 1m23s; `typecheck`: RC=0.
- `harness:mapa-duza`: RC=0, clickMismatches 0; real 4,3 s, user 2,1 s.
- `harness:newgame`: RC=0; real 54,8 s, user 17,9 s.
- Playwright: zamiast `npm install` z CI użyto `/opt/node-tools` i `/opt/pw-browsers` (ta sama rola, wersji z CI nie weryfikowano).
- Zarzut 1: `run-newgame-rust-path.mjs --pin-dir` (pin edb8fb56): HEAD exit=0, 23 przypadki, 0 niespełnionych; baza identycznie.
- Repin (HEAD / baza): ui2c real 33,6 s user 4,3 s; ui3b real 2m45s user 24 s; ui3c real 54 s user 9 s; ui3d real 1m32s user 9 s.
- Brak Cargo: w diffie nie ma zmian Rust, `CARGO_TARGET_DIR` nie był tworzony.

## Zarzuty — orzeczenia

| Nr | Zarzut | Weryfikacja FC | Orzeczenie |
|---|---|---|---|
| 1 | run-newgame-rust-path: oczekiwania z tekstów rundy 1 | HEAD: 23/23 przypadków, RC=0; oczekiwania zawierają teksty HEAD („Utwórz grę”, „Wczytywanie danych gry…”) | NAPRAW (zrobione w 51d03f5a3) |
| 2 | tabela 10b-k1 nieaktualna i niekompletna | 152 wiersze, 9 wyłączeń i wykaz odczytu obecne: zarzut „niekompletna” nieprawdziwy. PO nieaktualne w 4 kluczach (7 komórek), tabela z 16e13e6a9 | NAPRAW WYMAGANE (zob. F1) |
| 3 | T10: nie sprawdzono wszystkich zmiennych; main.ts:240, 242, 374 pokazują identyfikator cywilizacji | Zmienne Fluent z nazwami kodu: `where` już nr jednostki; `label` (ng-unsupported-note) z kluczy ustalonych; `civId`/`civKey` (main.ts:240, 242) i `value` (main.ts:374) to identyfikatory cywilizacji w postaci słów danych (np. „grecja”, „rzymianie”), nie nazwy funkcji/pola/pliku/stałej; `message` to treść diagnostyczna (dispatch). Q1 rozstrzyga identyfikatory | ODDAL (Q1; reszta zweryfikowana) |
| 4 | err-field-power-finite bez nazwy pola; powtórzenie „siła” w ui-errors.ftl:5–7 | PL finite: „wartość siły jednostki nr N”; EN: „a power value of unit no. N”. Wspólny prefiks „Siła pola:” zostaje (Q4). Uwaga EN: patrz F4 | NAPRAW (8db48a40c); F4 otwarte |
| 5 | trailer 16e13e6a9 inny niż w zleceniu | 16e13e6a9 i 51d03f5a3 mają „Co-Authored-By: Claude Haiku 5.5”; 8db48a40c i 578b47ff2/538d1a2e6 mają „Claude <noreply@anthropic.com>”. Q6: nie blokuje | ODDAL (Q6), rozbieżność odnotowana |
| 6 | raport pomija pliki allowlisty | Dwa pliki K2 (`i18n-nazwy-z-kodu-lib.mjs`, `i18n-nazwy-z-kodu.exceptions.json`) nie są w jawnej liście dispatchu; Q6 je zalicza. Pozostałe pliki pokryte allowlistą, B3 i Q6 | NAPRAW (uzupełnione; zakres zgodny z Q6) |
| 7 | K6: brak zrzutów panelu handlu i porządku | Brak zrzutów tego tematu. B1 i Q5: brak zrzutów nie blokuje | ODDAL jako blokada (K6 odnotowane jako niespełnione) |
| 8 | K4: 29 wpisów przeniesionych do WARIANT_B, potwierdzić tylko zmianę tekstu | expected: 147 = 80 bez zmian + 65 zmienionych + 2 nowe. Przejścia kategorii: 29 NOT_IMPLEMENTED→NAZWY, 12 RUST_START→NAZWY, 24 RUST_START→RUST_START. Dla 39 wpisów sparowanych po scenariuszu, rodzaju, części i tekście weba: strona `web=` identyczna. Pozostałe 26 wpisów `layout` sprawdzono ręcznie (k4-fotel2): strona web identyczna, zmienia się tylko wymiar portu (1082→1064 px); harness nieoczekiwane=0, nieaktualne=0; opis k3-pusty-profil uzupełniony | ODDAL (zarzut zweryfikowany, zmiana tylko po stronie tekstu portu) |
| 9 | act handel/surowce trafia do data-act; literały bez uzasadnienia w allow.json | hud.ts:935: `data-act="${act}"` (atrybut, nie tekst widoczny). hexContextTooltip.ts:62, 116: `handel` to klucz wewnętrzny. allow.json: klasa a (identyfikator); klasy opisane w komentarzu i18n-visible-text-lib.mjs (TECHNICAL_EXCEPTIONS) | ODDAL |

## Ustalenia FC (do rundy 3)

F1 (ważne, NAPRAW wymagane) — `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224/10b-k1-tabela-przed-po-r1.md`: wygenerować kolumny PO ponownie z 8db48a40c dla kluczy `err-field-power-fields`, `err-field-power-finite`, `err-field-power-not-number` (PL i EN) oraz `err-load-no-generation` (EN). Zaktualizować nagłówek „PO = …” i sekcję podsumowania.

F2 (ważne, NAPRAW wymagane) — B2 „test na nieaktualny wpis”: `src-tauri/frontend-v2/tools/dom-harness/run-repin-ui3b.mjs` (blok `PIX_TEXT_DIVERGENCE`, około linii 711–720) nie ma żadnego testu `node --test`. Wydzielić sprawdzenie do funkcji i dodać test (wpis z równym PNG musi liczyć się jako różnica; brak wpisu przy różnym PNG też).

F3 (NAPRAW, reguła dispatchu „Nowy kod i komentarze po angielsku”): nowe komentarze i nagłówki po polsku w: `tools/i18n-nazwy-z-kodu-lib.mjs`, `tools/i18n-nazwy-z-kodu.test.mjs`, `tools/i18n-nazwy-z-kodu-tekst.test.mjs`, `tools/dom-harness/k4-dom-expand.mjs`, `src/controller/fieldPower.ts` (JSDoc nad `decodePower`), blok D5 w `run-repin-ui3b.mjs`. Nowe teksty logów w `fieldPower.ts`, `saveLoad.ts`, `foundFirstCity.ts` są po polsku; dział decyduje, czy to też „nowy kod”.

F4 (nit, decyzja działu) — EN `err-field-power-fields` (ui-errors.ftl:4) wciąż używa „defense” (dispatch wymaga pisowni brytyjskiej dla zmienionych tekstów EN; baza jest mieszana Defence/Defense). Tekst EN wymienia też nazwy pól z kodu („attack, defense, total”), podczas gdy PL tłumaczy je („atak, obrona, suma”). Propozycja: „attack, defence, total” albo słowa, zgodnie z decyzją działu.

F5 (uwaga) — ui2c jest czerwony również na bazie (560) i na HEAD (557, RC=1). Różnica −3 wynika z jawnych wpisów (`k4DomText`). Odnotować w raporcie integracji; nie jest nową wadą.

F6 (uwaga, K3) — `k4DomText` (tools/dom-harness/k4-dom-expand.mjs) stosuje wszystkie wpisy pl niebędące plural (w tym 8 wpisów legacy z NUMER-ZGLOSZENIA oraz 87 nazwa-z-kodu) w trzech surowych harnessach repin. Porównania pozostają ścisłe poza zadeklarowanymi parami, ale legacy wpisy, które wcześniej były różnicami, są teraz tolerowane. Odnotować.

F7 (uwaga, K3) — dwa istniejące wpisy `kind: plural` (kcs-trasy-handlowe-z-budynkiem, k08d-handel-trasy-handlowe-z-budynkiem) zmienione (value, webValue, changedWords). Nie osłabiają rodzaju; zgodne z wariantem B.

F8 (uwaga) — ui3b: 3 PNG `siege-*@360x640` jako odstępstwo tekstu (smpl-prebattle-bitwa-z-murem) są jawne i z nieaktualnością w kodzie; PIX_różnych pozostaje 6, identycznie jak na bazie.

F9 (uwaga, B1/K6, K7) — brak zrzutów przed/po dla trzech ekranów; K7 poza zakresem agentów. Dział zdecydował, że nie blokują.

F10 (uwaga) — trailer: dwa commity z atrybucją systemową (zarzut 5); decyzja Q6 bez zmian.

Metoda: z katalogu raportów przeczytano tylko `00-dispatch.md` z gałęzi tematu oraz wytwór objęty zarzutem 2 (`10b-k1-tabela-przed-po-r1.md`). Odpowiedzi działu oceniono na stanie repo, nie na ich treści.

RUNDY: 2/5
NASTĘPNY KROK: Obrona rundy 3 (3/5): F1, F2, F3; F4 do rozstrzygnięcia przez dział. Po naprawie FC rundy 3 powtórzy K1 (tabela względem HEAD) i test F2.
DEPLOY/PUSH: NIE WYKONANO
