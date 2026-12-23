# 13-final-control-r1 — R-CLAUDE-D5-I18N-NUMER-ZGLOSZENIA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA (wg dispatchu; zmiana dotyczy tekstów widocznych dla gracza)
TEMAT: R-CLAUDE-D5-I18N-NUMER-ZGLOSZENIA-20261223
GOAL: Żaden tekst widoczny dla gracza nie zawiera wewnętrznego numeru zgłoszenia; reszta zdania bez zmian i poprawna językowo.
ZMIANY/COMMIT: stan końcowy 0f6f16721a371360b740dfef4d067207a4b84d45 (gałąź claude-wip/d5-numer-zgl). Baza b25625455d606190d60c300a875f672638443fb6 (merge-base = baza). Zakres diff baza..HEAD: 20 plików, +613 / −15. Wszystkie ścieżki mieszczą się w allowliście z dispatchu i dopisku DECYZJA-1/2 (locales/pl i locales/en: 10 plików; src-tauri/frontend-v2/tools: i18n-overlay.mjs, dom-harness/run-repin-ui2e.mjs, dom-harness/expected-newgame-diffs.json, i18n-ticket-number.test.mjs, i18n-visible-text.allow.json, i18n-web-divergence.json; dyspozycje/autobot/runs/…/ 4 pliki). Zero zmian w src/ (web), gra/, frontend-v2.yml i w src-tauri/frontend-v2/src/. Nie commitowałem, nie pushowałem.
TESTY: patrz tabela K i tabela bramek poniżej.
BLOKADY: K5 (przebieg CI na gałęzi) nie jest mierzalne bez pusha — NIE WYKONANO zgodnie z dispatchem. Brak innych blokad.
RUNDY: 1/5
NASTĘPNY KROK: integracja przez dział po rozstrzygnięciu uwagi z pkt 5 (DO DECYZJI CZŁOWIEKA, nie blokuje tematu) i przy zachowaniu warunku z zarzutu 3 (test K3 wejdzie do CI dopiero z pozycją 28).
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Metoda

- Świeży worktree na stanie 0f6f16721 (detached), usunięty po pracy. `npm ci` w `src-tauri/frontend-v2` tego worktree. Bez cargo (brak zmian w Rust). Bez uruchomienia natywnej aplikacji Tauri.
- Web tylko przez `git show` / `git archive` z pinu 86d510c66 (gra/src, gra/data), do harnessów w katalogu scratch poza repo.
- Przeglądarka: `CHROMIUM_PATH=/usr/bin/google-chrome` (HeadlessChrome 159), Playwright 1.63.0 z `/opt/node-tools`.
- Nie czytałem katalogu raportów poprzednich rund. Jedynie `00-dispatch.md` z gałęzi (zgodnie z poleceniem). Incydentalnie wynik `grep` po repo pokazał jeden fragment `12-obrona-r1.md`; nie otwierałem tego pliku.

## 2. Kryteria końca (K1–K5) — pomiar na 0f6f16721

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: oba klucze PL i EN bez numeru zgłoszenia | `grep` wartości w `locales/{pl,en}` po wzorcu numeru: 0 trafień dla kluczy `bmhd-zakres-0-max-ulepszenia`, `bmhd-p-praca-ulepszenia-reczny`; `ticketHits()` na HEAD: 0 | spełnione |
| K1: zmiana ograniczona do usunięcia numeru i poprawki interpunkcji/wielkiej litery; treść ta sama | `git diff baza..HEAD -- locales/`: w obu kluczach usunięty wyłącznie fragment `P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1: ` (PL i EN); pozostałe słowa bez zmian; brak zmiany wielkości liter (kolejne słowo „własny”/„its own” już było małą literą) | spełnione |
| K1: tabela przed/po | patrz tabela 3 | spełnione |
| K2: inne numery zgłoszeń w locales usunięte tą samą metodą | `ticketHits(baza)`: 12 trafień (PL 6, EN 6); `ticketHits(HEAD)`: 0. Usunięte: `ng-seat2-distance` (ABC-Q4, PL/EN), `k04c-porzadek-10-licznik-grace-brak` (B2-Q12, PL/EN), `k08e-karty-b-10-licznik-grace-brak` (B2-Q12, PL/EN), `dtbt-oddajesz-mniej-niz-fair` (W4-A, PL/EN). Razem 6 kluczy z K1+K2, zgodnie z DECYZJA-4 | spełnione |
| K2: numery w src/ tylko wypisane | `grep` po `src-tauri/frontend-v2/src` (wzorce P-…/R-…-…, `-Qn`, `X9-Y`, `C-nnn`, `T1.2`): 237 plików, trafienia to komentarze deweloperskie (np. `ui/newGameFlow.ts:321,463,1628`, `ui/entityCards/renderer.ts:796–1068`, `ui/techDiscoveryNotice.ts:783–868`, `ui/cityPanel/k05a-fundament.ts:34,203,811`), dane SVG (`ui/battleHudTheme.ts:1048`) i jedna wartość `note` w `ui/icons/brand/resources-map-icon-map.json` (nieweryfikowano renderowania; wygląda na metadane). Web `src/` w tym worktree nie istnieje; trafienia w `gra/` pominięte zgodnie z zakresem | spełnione (wypisane) |
| K3: test czerwony na BAZIE, zielony po zmianie, wyjątki jawne z powodem, wzorzec nie łapie zwykłych tekstów | Baza (`ticketHits`/`ticketViolations` na `locales` z b25625455): 12 trafień, 12 naruszeń (czerwono). HEAD: 0 trafień, 0 naruszeń. `node --test tools/i18n-ticket-number.test.mjs`: 5/5. Lista wyjątków pusta (`TICKET_EXCEPTIONS = []`). Negatywy w teście (AUTO-ULEPSZENIA, „kanon P-A”, „Labour ×0.95”, „pkt/turę” itp.) nie są łapane; w obecnych locales HEAD: 0 trafień | spełnione |
| K3: mutacja (numer dopisany do kopii locales) wykryta | test „mutacja …”: zielony (wykrywa `ABC-Q4` w kopii) | spełnione |
| K4: odstępstwo od webu jawne i tylko dla tych kluczy | `i18n-web-divergence.json`: 6 wpisów, wszystkie `lang: pl`, każdy z `reason` ≥ 40 znaków; `divergenceViolations()`: 0 naruszeń; `expected-newgame-diffs.json`: nowa kategoria `NUMER_ZGLOSZENIA_USUNIETY` z 3 wpisami, wszystkie dotyczą wyłącznie `ng-seat2-distance` (web „(ABC-Q4)” vs port) | spełnione |
| K4: bramki bajtowe/DOM nadal zielone z odstępstwem | `harness:newgame`: exit 0, `nieoczekiwane=0`, `OCZEKIWANE … NUMER_ZGLOSZENIA_USUNIETY=3`; 6 KNOWN_BUG (Q27, `city_states_count`/`civ_types_count`) to błąd przed zmianą, nie wchodzi w ten temat. `harness:repin-ui2e` (pin 86d510c66): exit 0, `różnic=0`, 183 wektory, 30 scen, `K4 odstępstwa zastosowane: 6` | spełnione |
| K5: przebieg CI na gałęzi | wymaga pusha; push zakazany w tym etapie | NIE MIERZONE (NIE WYKONANO, powód: brak pusha) |
| Reguła przeciw samooszukiwaniu: tekst jak widzi gracz | Fluent bundle (`@fluent/bundle`, te same pliki .ftl, args `MAX_ULEPSZENIA_P=50`), PL: „Odległość heksu startowego fotela 2”, „10%: licznik grace — brak reakcji → miasto może przejść pod rebeliantów.”, „Oddajesz mniej niż fair min — partner może odrzucić.”, „Zakres 0–50% (własny, ”, „(własny, niezależny zakres tego pola, także w trybie ”; EN analogicznie („Distance of the seat 2 starting hex”, „Range 0–50% (its own, ”). Port renderuje `ng-seat2-distance` w scenie `k4-fotel2-*` (log harnessu newgame: `port="Odległość heksu startowego fotela 2"`). Klucze `bmhd-*` nie mają sceny w żadnym harnessie (sprawdzone grepem), więc ich widok w DOM potwierdzony tylko przez wywołanie Fluent, nie przez render panelu | częściowo: zrealizowane przez Fluent i harness newgame; render DOM `bmhd-*` nie pokryty (nota, nie blokada) |

Pełne bramki (wszystkie na 0f6f16721):

| Bramka | Wynik |
|---|---|
| `npm run typecheck` (tsc --noEmit) | exit 0 |
| `npm run check` (check-no-logic-imports, verify-pin-copies, verify-repin-ui2/ui3-copies, verify-repin-r4-exclusions) | exit 0; r4: 12 plików, 946 wyłączeń, niezgodnych 0 |
| `npm run test:i18n` | exit 0, fail 0 |
| `npm run harness:i18n` | exit 0, WYNIK: PASS |
| `npm run harness:i18n:mutate` | exit 0 (wszystkie mutacje czerwone, oczekiwane) |
| `npm run typecheck:harness` | exit 0 |
| `npm run harness:newgame` | exit 0, nieoczekiwane=0, czas wall 125 s (CPU nie mierzono) |
| `npm run harness:repin-ui2e` (web-dir = git archive pinu 86d510c66) | exit 0, różnic=0 |
| `node --test` wg listy z `.github/workflows/frontend-v2.yml` (8 plików) | 41/41 |
| `node --test` wszystkie `src/**/*.test.mjs` i `tools/**/*.test.mjs` (39 plików) | 288/288 |
| `git diff --check` baza..HEAD | exit 0 |
| `git status` worktree po bramkach | czysto |

## 3. Tabela przed/po (K1)

| Klucz | Język | Przed | Po |
|---|---|---|---|
| bmhd-zakres-0-max-ulepszenia | PL | `Zakres 0–{ $MAX_ULEPSZENIA_P }% (P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1: własny,` | `Zakres 0–{ $MAX_ULEPSZENIA_P }% (własny,` |
| bmhd-zakres-0-max-ulepszenia | EN | `Range 0–{ $MAX_ULEPSZENIA_P }% (P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1: its own,` | `Range 0–{ $MAX_ULEPSZENIA_P }% (its own,` |
| bmhd-p-praca-ulepszenia-reczny | PL | `(P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1: własny, niezależny zakres tego pola, także w trybie` | `(własny, niezależny zakres tego pola, także w trybie` |
| bmhd-p-praca-ulepszenia-reczny | EN | `(P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1: its own, independent range for this field, also in` | `(its own, independent range for this field, also in` |

Dodatkowo K2 (ten sam mechanizm): `ng-seat2-distance` PL/EN (ABC-Q4), `k04c-…`/`k08e-…` PL/EN (B2-Q12), `dtbt-oddajesz-mniej-niz-fair` PL/EN (W4-A), każdy przypadek usunięty tylko wraz z nawiasem i poprzedzającą spacją.

## 4. Ustalenia dodatkowe (poza zarzutami)

- Mechanizm zmiany słownika detektora (ważne dla zarzutu 2): w bazie słowa `praca`, `ulepszenia`, `reczny` występowały w wartościach EN wyłącznie przez tekst numeru zgłoszenia, więc detektor `i18n-visible-text.test.mjs` (słowo „polskie” = występuje w PL, nie w EN) ich nie łapał. Sprawdzone skryptem: BAZA `praca` w EN: true, HEAD: false. Po usunięciu numeru detektor zaczyna je łapać, dlatego potrzebne były 23 wpisy w allow.json. Baza src + baza locales: test zielony bez nich; HEAD src + baza allow: test czerwony. Zmiana wzmacnia detektor, nie osłabia go.
- Pre-existing, poza K1–K5 (nie blokuje): `locales/pl/ui-empire.ftl:539` i `locales/en/ui-empire.ftl:539` (klucz `edpl-grupy-wg-building-group`) zawierają widoczną dla gracza nazwę stałej kodu i plik źródłowy: „Grupy wg `BUILDING_GROUP_ORDER` (building-upgrades.ts):”. Nie zostało to wymienione w zarzutach ani w K2 (kryterium dotyczy numerów zgłoszeń). Czy klucz jest renderowany w panelu imperium, nie sprawdzono. Do osobnego tematu.
- Tekst w `ui-panels.ftl:27` i `ui-empire.ftl:483` (P-A) — patrz zarzut 5.

## 5. Odpowiedzi na zarzuty (rozstrzygnięcie)

1. **ODDAL.** Zakres allowlisty rozszerzony decyzją działu (`00-dispatch.md`, DOPISEK 16:35 UTC, DECYZJA-1). Zmiany w `i18n-overlay.mjs` (`webPolishMessages`, `expandDivergence`) są niezbędne dla K4: bramki bajtowe muszą odczytać listę odstępstw. `run-repin-ui2e.mjs` i listy odstępstw (`i18n-web-divergence.json`, `expected-newgame-diffs.json`) mieszczą się w „świadomych różnicach bramek w granicach K4”. Nie ma zmian w src/ ani gra/.
2. **ODDAL.** Teza prawdziwa co do mechanizmu (dopasowanie per tekst i plik), ale nie jest to nowa luka wprowadzona przez tę zmianę: mechanizm istnieje wcześniej, a rozbudowa detektora jest w pozycji 12 (DECYZJA-2). Sprawdzona próbka 23 wpisów (buildModeHud `data-ulepszenia-*`, `civ-build-*`; `praca` jako identyfikator zasobu w `resourceTextClass`, `k01b-f`/`k01b-t`, `hud.ts` (`act: 'praca'`), `resourceColors.ts`, `empireMiastaTable.ts` (`id`), `k08e-topbar.ts`, `diplomacyDealDisplay.ts`; `ulepszenia` jako folder civpedia w `improvementAdapter.ts:275`; `data-praca-empire-split-*` w `empireDetailPanel.ts`) to identyfikatory i atrybuty, nie tekst widoczny. Nie sprawdziłem linia po linii wszystkich 23 wpisów.
3. **ODDAL z warunkiem.** Teza prawdziwa: `i18n-ticket-number.test.mjs` nie ma w liście `node --test` w `.github/workflows/frontend-v2.yml` (potwierdzone). Pozycja 28 `I18N-PARITY-CI` w `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` ma status „W TOKU” i zapowiada uruchamianie wszystkich testów frontendu. Do jej integracji K3 działa lokalnie, a w CI nie jest egzekwowane. Warunek dla integracji: nie uznawać K3 za pilnowane w CI przed domknięciem pozycji 28.
4. **NAPRAW (zrobione w c8d6a2e5c, zweryfikowane).** `expandDivergence` dopasowuje zmienne Fluent (`{ $MAX_ULEPSZENIA_P }`), `run-repin-ui2e.mjs` jej używa, test „K4 w DOM …” zielony (5/5 w pliku). Uwaga: żadna scena `repin-ui2e` nie renderuje `bmhd-*` (grep `buildModeHud|bmhd` w `tools/dom-harness/*ui2e*`: brak), więc ścieżka ze zmienną jest pokryta testem jednostkowym, nie sceną harnessu.
5. **DO DECYZJI CZŁOWIEKA.** Teza „P-A nie jest numerem zgłoszenia w sensie K1–K3” jest prawdziwa: wzorce K3 go nie łapią i nie łamie to kryteriów. Uzasadnienie DECYZJI-5 („nazwa metryki”) jest jednak niedokładne: `docs/decyzje/P-A-power-kanon.md` opisuje P-A jako identyfikator kanonu decyzji („P-A — MOC (Power) — jedyny aktywny kanon”); nazwa metryki w grze to „Moc” / „Power”. Czy identyfikatory decyzji mają być widoczne dla gracza, to pytanie polityki produktowej. Trafienia: `pl/ui-panels.ftl:27` (`pow-subtitle`), `en/ui-panels.ftl:27`, `en/ui-empire.ftl:483` (`edpl-pkt-kanon-p-a`), PL odpowiednik z niełamliwym myślnikiem. Poza zakresem K1–K5; nie blokuje.

## 6. Werdykt

PASS-WITH-NOTES. defenseNeeded=false. Kryteria K1–K4 spełnione i zmierzone na 0f6f16721; K5 nie mierzalne bez pusha (NIE WYKONANO). Zarzuty: 1 ODDAL, 2 ODDAL, 3 ODDAL z warunkiem (poz. 28), 4 NAPRAW (zrobione), 5 DO DECYZJI CZŁOWIEKA. Uwagi do integracji: (a) warunek z zarzutu 3; (b) pre-existing `edpl-grupy-wg-building-group` z nazwą stałej i pliku — osobny temat; (c) render `bmhd-*` nie jest pokryty żadną sceną harnessu.

Stan repo po pracy: worktree przeglądowy usunięty, scratch-kopie usunięte; w worktree `wt-numer-zgl` nie wykonano zmian poza zapisem tego raportu (plik nieśledzony, bez commita).
