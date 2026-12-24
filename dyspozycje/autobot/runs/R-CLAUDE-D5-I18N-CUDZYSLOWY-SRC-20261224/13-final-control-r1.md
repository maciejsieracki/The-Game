> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 13-final-control-r1 — R-CLAUDE-D5-I18N-CUDZYSLOWY-SRC-20261224

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-CUDZYSLOWY-SRC-20261224
GOAL: Zdanie z cudzysłowem w całości w locales; kod nie dopisuje znaków językowych; angielska wersja ma cudzysłowy zgodnie z K3 (sporne, patrz zarzut 1); PL znak w znak jak przed zmianą.
ZMIANY/COMMIT: Zweryfikowany stan 385d09259185ac004170fca95eeecac7f414b7de (gałąź claude-wip/d5-cudzyslowy), baza 8db48a40 (przodek, merge-base = baza). Kod i locales: 5fcc0bfef. Dopisek K3 w 00-dispatch.md oraz ewaluator r1: 385d092. Diff 35 plików, wszystkie w allowliście:
- locales/{pl,en}/ui-{city,city2,city3,diplomacy,empire,hud,panels,panels2}.ftl (tylko klucze z zadania);
- src-tauri/frontend-v2/src/ui/: saveLoadDialog.ts, buildModeHud.ts (zadane) oraz hud.ts, mapLoadingOverlay.ts, scienceHubHud.ts, diplomacyNegotiationModal.ts, diplomacyTradeBasket.ts, empireDetailPanel.ts, cityPanel/{k03-cards,k06b-kolejki,k08c-podzial,k08e-karty-a}.ts (pliki z dalszymi parami);
- src-tauri/frontend-v2/src/i18n/i18n-cudzyslowy.test.mjs (test obok);
- src-tauri/frontend-v2/tools/{repin-r4-exclusions.json, repin-ui3-manifest.json, verify-repin-r4-exclusions.test.mjs} (listy i manifesty zmienione przez ten tekst);
- dyspozycje/autobot/runs/ (dispatch, operator, ewaluator).
Poza allowlistą: nic. gra/: nic. git diff --check 8db48a40..HEAD: czysto.
TESTY: Tabela poniżej (pomiary na świeżym worktree w 385d092, usunięty po pomiarach).
BLOKADY:
1. Zarzut 1 (K3): wymaga decyzji właściciela (DO DECYZJI CZŁOWIEKA).
2. K6 (CI po pushu): nie mierzone, push zakazany dla tej roli; nie jest powodem DECISION_REQUIRED.
3. harness:repin-ui2c: exit 2 zarówno na bazie, jak i na 385d092 (błąd buildu harnessu w tym środowisku: brak loadera .webp i brak katalogu gra/src/audio/utwory/zelazo w git archive origin/main). Porównanie „bez różnic" nie jest możliwe.
4. Pełna lista pozostałych miejsc z sekcji NAJPIERW (nawiasy, dwukropki) jest w raporcie Operatora; katalogu raportów nie czytałem zgodnie z zleceniem. Sprawdziłem tylko wzorzec cudzysłowów (poniżej).
RUNDY: 1/5. Werdykt nie zużywa kolejnej rundy (brak NAPRAW).
NASTĘPNY KROK: Właściciel rozstrzyga zarzut 1 (opcja A albo B niżej). Po A: integracja przez orkiestrator po zielonym CI (K6). Po B: nowa runda Operatora (NAPRAW) dla locales i strażnika.
DEPLOY/PUSH: NIE WYKONANO

## 1. Zarzuty (numeracja stała; §3c pkt 4)

| # | Zarzut | Obrona | Werdykt | Status |
|---|---|---|---|---|
| 1 | K3: angielskie cudzysłowy są typograficzne “…”, zlecenie wymagało prostych "…" | ODRZUCAM: dopisek działu w 00-dispatch.md zmienia K3 na “…” | DO DECYZJI CZŁOWIEKA | czeka na właściciela |

Uzasadnienie zarzutu 1, punkt po punkcie:
- Teza „dopisek zmienia K3 na “…”": prawdziwa co do treści. Dopisek „DOPISEK DZIAŁU — K3” jest w 00-dispatch.md (385d092, linie 46–50). Pierwotne K3 (08efd41, linia 27) brzmi: `Overwrite the existing save "X"?` i `Technology: "X"`.
- Teza „tools/i18n-overlay.test.mjs:96-108 zabrania prostego `"` w EN, gdy nie ma go w PL": prawdziwa. Reguła to linie 107–108 (`for (const c of ['<','>','"','&','`'])`, `if (!pl.get(key).includes(c)) assert.ok(!text.includes(c))`). Pierwotne K3 jest więc niewykonalne bez zmiany PL albo strażnika: po wpisaniu prostego `"` do EN `sld-overwrite-1` test overlay pada (`ui-panels.ftl sld-overwrite-1: "`), a PL tego klucza ma `«{ $label }»` bez `"`.
- Teza „pozostałe teksty locales/en używają “…”": zawyżona. Pomiar: po usunięciu placeholderów `{"…"}` w locales/en/*.ftl jest 65 linii z “ i 19 linii z prostym `"` (m.in. kcs-/k08e-regen-max, ng-epoch-navhint, found-city-capital, edpl-nowe-miasta-i-te). Te 19 ma prosty `"` także w PL (test zielony). „Większość" — prawda; „pozostałe" — nie.
- Czego wytwór nie rozstrzyga: czy zmiana K3 w trakcie rundy jest decyzją właściciela. Dopisek jest w commicie agenta (385d092, autor „Claude"); w repo nie ma wiadomości właściciela, która ją zatwierdza. Dispatch (sekcja GRANICE) kieruje decyzję produktową lub zmianę progu do DECISION_REQUIRED. Zgodnie z §3c pkt 3 brak dowodu rozstrzygającego w żadną stronę = DO DECYZJI CZŁOWIEKA.

Opcje dla właściciela:
- A. Typograficzne “…” w EN (stan 385d092, bez zmian w kodzie i locales). Strażnik zielony, wszystkie pomiary K1–K5 spełnione. Wymaga potwierdzenia, że dopisek K3 jest decyzją właściciela.
- B. Proste `"` w EN dla sld-overwrite-1 i bmhd-technologia. Wymaga zmiany strażnika (wyjątek w tools/i18n-overlay.test.mjs:107–108) albo prostego `"` w PL tych kluczy. Obie to osobne decyzje; po nich NAPRAW (locales/en, ewentualnie test) i nowa runda.

Uwaga do A: ta opcja zmienia też EN czterech kluczy, które dotąd wychodziły jako mieszane „X" (otwarcie typograficzne, zamknięcie proste dopisane w kodzie): dnml-zamknij-to-okno-i, dnml-umowa-wymiany-pw-zamknij, dnml-dar-pw-otwiera-sie, k06b-kolejki-ustaw-jako-aktualnie-budowane. Po zmianie: „X”. To zmiana obserwowalna w EN poza dwoma kluczami z K3 i powinna być częścią tej samej decyzji.

Agregat (§3c pkt 8): brak NAPRAW, jeden DO DECYZJI CZŁOWIEKA → DECISION_REQUIRED. Zlecenie podało skalę PASS / PASS-WITH-NOTES / FAIL. Wg §3c dla tego przypadku wynik to DECISION_REQUIRED, nie PASS.

## 2. Kryteria końca (K1) — pomiar na 385d092

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| NAJPIERW: inne miejsca doklejające znak językowy (tylko pary cudzysłowów) | `grep -rnE '«\|»\|„\|“\|”'` po src/**/*.ts (bez testów i komentarzy), filtr na sąsiedztwo `}`, `)}` lub konkatenację: 0 trafień po zmianie. Pełna lista (nawiasy, dwukropki) — patrz sekcja 3 | spełnione dla par cudzysłowów |
| K1: zmienna w środku zdania, kod nie dopisuje cudzysłowu ani pytajnika | `git diff 8db48a40..HEAD`: usunięte dopiski `"`, `»`, `»?`, `”`, `?` w 22 miejscach w src; sld-overwrite-1 i bmhd-technologia mają `{ $label }` / `{ $techLabel }`; wywołania 22 kluczy (grep t/tx/i18nT) przekazują zmienną we wszystkich miejscach, gdzie klucz ją ma | spełnione |
| K2: PL znak w znak; bez U+2068/U+2069; brak podwójnego escapowania | Skrypt node: wynik nowy `t(klucz,{zmienna})` vs stary kod `t_base(klucz)+sufiks`; 5 etykiet, w tym `Zapis Łódź "1" {x}` i `Zapis „Ó” {z} & <b>`; 135 porównań. PL: 0 różnic. 25 różnic wszystkie w EN (zamierzone, K3). core.ts:29 `useIsolating: false`; test asserts brak U+2068/2069; mlo escapeHtml wykonane raz (`&amp;`, `&lt;`) | spełnione |
| K3 (brzmienie z zlecenia) | sld EN: `Overwrite the existing save “X”?`; bmhd EN: `Technology: “X”`; oczekiwano `"X"` | niespełnione jako sformułowane (patrz zarzut 1) |
| K3 (brzmienie wg dopisku) | te same wyniki, typograficzne | spełnione |
| K4: strażnik czerwony przy niedomkniętej/odwróconej parze; czerwień na bazie | (a) strażnik na locales 8db48a40: czerwony, 41 naruszeń (np. `en/ui-panels.ftl:sld-overwrite-1: "«" is never closed`). (b) mutacja: usunięte `”` w EN sld-overwrite-1 → czerwony (`"“" is never closed`). (c) mutacja: `»` zamiast `”` w EN bmhd-technologia → czerwony (`"»" closes "“"`). (d) po przywróceniu 7/7 zielone. Mapa EXCEPTIONS pusta | spełnione |
| K5a: node --test | Wszystkie 58 plików `*.test.mjs` w src/ i tools/: 482/482 zielone, exit 0. i18n-cudzyslowy 7/7, i18n-overlay 10/10 | spełnione |
| K5b: test:i18n, check, typecheck, typecheck:harness | `npm run test:i18n` 7/7; `npm run check` exit 0; `npm run typecheck` exit 0; `npm run typecheck:harness` exit 0 | spełnione |
| K5c: harness:i18n, harness:newgame, harness:mapa-duza | exit 0 / exit 0 / exit 0 (mapa-duza: rc 0, consoleErrors 0). harness:newgame: różnic=128, webVectorsSha256 d10cb620…, identycznie jak na bazie (sprawdzone osobno) | spełnione |
| K5d: repin-ui2c/ui3b/ui3c/ui3d bez różnic względem bazy | ui3b: NEW różnic=37, exit 1; BASE różnic=37, exit 1; hash 08e0c960… identyczny. ui3c: NEW 0, exit 0; BASE 0, exit 0; hash eda1732d… identyczny. ui3d: NEW 0, exit 0; BASE 0, exit 0; hash c4b75cfa… identyczny. ui2c: NEW exit 2, BASE exit 2, ten sam błąd buildu (sekcja 3) | spełnione dla ui3b/ui3c/ui3d (exit 1 ui3b jest taki sam na bazie); ui2c nie mierzone |
| K6: przebieg CI po pushu | Nie wykonywano (push zakazany dla roli) | nie mierzone — NIE WYKONANO, nie jest powodem DECISION_REQUIRED |

Bramki zlecenia:
- `node tools/i18n/check-new-code-en.mjs --base 8db48a40…`: exit 0, mode=warn, 8 ostrzeżeń. Wszystkie w i18n-cudzyslowy.test.mjs i dotyczą polskich literałów testowych (asercje K2). Komentarze w nowym kodzie są po angielsku. Nie blokuje.
- `git diff --check 8db48a40..HEAD`: exit 0.
- Cargo: nie uruchamiano (zmiana wyłącznie frontend i locales; bramki K5 nie wymagają cargo). Nie powstał żaden CARGO_TARGET_DIR.

## 3. Nie mierzone (osobno, z powodem)
- K6 (CI po pushu): push zakazany dla tej roli.
- harness:repin-ui2c (baza i 385d092): exit 2 identycznie. Błąd buildu harnessu w tym środowisku: brak loadera `.webp` (gra/src/ui/seaPeoplesJournal.ts:1) i brak katalogu gra/src/audio/utwory/zelazo w `git archive origin/main`. Nie da się porównać „bez różnic".
- Pełna lista miejsc z sekcji NAJPIERW poza parami cudzysłowów (nawiasy, dwukropki): jest w raporcie Operatora. Katalogu raportów nie czytałem zgodnie z zleceniem.

## 4. Uwagi bez poprawki (nie są zarzutami)
- Dopisek mówi „22 klucze + mlo-save-label". Diff dotyka 22 kluczy łącznie z mlo-save-label (nie 23). Nit.
- Dopisek mówi, że „pozostałe teksty locales/en używają “…”". To zawyżenie (19 linii z prostym `"` w EN, wszystkie zgodne z PL); patrz zarzut 1.
- Proces: zmiana kryterium K3 w trakcie rundy jest w commicie agenta. Decyzja właściciela powinna mieć ślad poza tym commitem.
- Test i18n-cudzyslowy.test.mjs zawiera literały PL świadomie (K2). Ostrzeżenia checkera są w trybie warn.

## 5. Ustalenia do naprawy
Brak NAPRAW. defenseNeeded=false. Jedyna pozycja otwarta to decyzja właściciela z zarzutu 1.

## 6. Sprzątanie
Worktree 385d092 i worktree bazy (8db48a40) usunięte po pomiarach; katalogi `fc--CUDZYSLOWY-SRC-20261224-r1` nie istnieją. Worktree `wt-cudzyslowy` (autora) nie był dotykany. Niczego nie commitowano ani nie pushowano.
