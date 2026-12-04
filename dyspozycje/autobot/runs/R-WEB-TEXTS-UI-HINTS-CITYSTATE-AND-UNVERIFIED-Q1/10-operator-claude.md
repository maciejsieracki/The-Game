# R-WEB-TEXTS-UI-HINTS-CITYSTATE-AND-UNVERIFIED-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES (Operator; czeka na Evaluatora)
DOMAIN: GAME (tekst podpowiedzi UI; zero zmian logiki)
TEMAT: R-WEB-TEXTS-UI-HINTS-CITYSTATE-AND-UNVERIFIED-Q1
GOAL: rozstrzygnąć pozycje NIE ZWERYFIKOWANO z audytu (R03, R16, R26, R29, R30) i poprawić podpowiedź UI miast-państw (R14), tak by opisywała wzrost ludności zgodnie z kodem.
BAZA: bcb2d7c11de73f4c71acf5687d45c4c796962d78 (origin/main, TXTFIX r2), `git checkout --detach`.

## 1. Zmiany (ZMIANY-COMMIT)

| Plik | Zmiana |
|---|---|
| `gra/src/ui/newGameFlow.ts` (hint `cityStateDifficulty`, ok. linii 1822) | tylko string: dopisano zdanie o wzroście ludności miast-państw |
| `gra/tools/wiki-rules-text-guard-test.cjs` | nowa lista `UI_WYMAGANE` (R14): sprawdza, że `newGameFlow.ts` zawiera frazę „rośnie bez premii cywilizacyjnych (wartości neutralne)" |

Diff tekstu (R14), przed → po:
- przed: „... Domyślnie: Normalny. Wyłączone = pełne wyłączenie generacji miast-państw, mapa ma tylko cywilizacje."
- po: „... Domyślnie: Normalny. Wzrost ludności miast-państw: miasto-państwo tej samej cywilizacji co gracz rośnie bez premii cywilizacyjnych (wartości neutralne), pozostałe według swojej cywilizacji. Wyłączone = pełne wyłączenie generacji miast-państw, mapa ma tylko cywilizacje."

Reguła z kodu (R14): `gra/src/game/population-growth-v85.ts:157-180` (`growthCivMapForSameTypeRivals`): miasto-państwo, którego klucz cywilizacji = klucz cywilizacji któregoś gracza-człowieka, dostaje wartości neutralne (brak premii cywilizacji, brak premii trudności gracza); pozostałe miasta-państwa liczą wzrost wg swojej cywilizacji (`populationGrowthCivEraBonus`). Ta sama mapa jest w podglądzie (`turn-economy.ts:2211`) i w rzeczywistym wzroście (`turn-economy.ts:2704`, `main.ts:44302`). Zgodne z poradnikiem `docs/PORADNIK-GRACZA/12-dyplomacja.md:84` (już poprawne, nie zmieniano).

Uwaga o zadaniu: dispatch opisuje regułę jako „miasta-państwa rosną wg tej samej reguły niezależnie od cywilizacji gracza". Kod tego nie robi: wynik zależy od tego, czy cywilizacja miasta-państwa pokrywa się z cywilizacją gracza. Tekst podpowiedzi opisuje regułę z kodu, nie z dispatchu.

Nie zmieniano: linia ~804 (`Łatwy` — opis trudności głównej, nie miast-państw; cytat z rundy 1 był błędny, tekst pozostaje), logika gry, `gra/data/ui-params.json`, `wikiBundle.json` (nie regenerowano, bo zmiana nie dotyczy poradnika/encyklopedii).

## 2. Werdykty pozycji audytu

| ID | Werdykt | Reguła / dowód (ścieżka:linia) | Tekst |
|---|---|---|---|
| R03 | BRAK TEKSTU (reguła potwierdzona w kodzie) | Wojna wymuszona z ochrony rebeliantów: `gra/src/main.ts:14589-14598` (`triggerRebelProtectionWarConsequence`): zdobywca miasta zbuntowanego, w oknie ochrony, który nie jest poprzednim właścicielem, wymusza wojnę z poprzednim właścicielem (`force=true`, `wymuszona_inna`); limit wojen obowiązuje także przy `force` (`main.ts:14527-14528`). Gałąź `main.ts:26610-26618` to dołączanie sojusznika do wojny (`warLimitAllowsDeclaration`) — NIE ta reguła. | Brak w poradniku i w wiki (`docs/PORADNIK-GRACZA`, `docs/encyklopedia`, `wikiBundle.json`: brak hasła o wojnie z ochrony rebeliantów). Nie dodawano tekstu (poza zakresem poprawek ROZBIEŻNYCH). |
| R16 | ROZBIEŻNE (częściowo) — NIE POPRAWIONO (poza allowlistą) | Tekst `gra/src/ui/empireDetailPanel.ts:3465`: „Wzrost ludności zależy od racji i bonusów lokalnych — nie z nadwyżki centralnej." Kod wzrostu (`gra/src/game/population-growth-v85.ts:317-336`, `computeGrowthPercentV85`) sumuje: racje (poziom Wyżywienia miasta), małe miasto, Spichlerz, zdrowie, szczęście, premię cywilizacji/epoki, premię trudności (tylko gracz-człowiek) ORAZ `zaopatrzenie` = `citizenResourceGrowthPct` (−1% za każdy brakujący surowiec budowlany w MAGAZYNIE CENTRALNYM; `citizen-resource-upkeep.ts:257`, `population-growth-v85.ts:604`, `ui/cityPanel.ts:1475`). Składnik z magazynu centralnego istnieje, więc „nie z ... centralnej" jest prawdziwe tylko dla nadwyżki żywności, nie dla magazynu surowców. | Plik panelu (`ui/empireDetailPanel.ts`) NIE jest na allowliście tematu — nie zmieniano. Do decyzji orkiestratora (UWAGI-1). |
| R26 | ZGODNE (nazwy z danych); BRAK TEKSTU dla jednej nazwy | Nazwy terenów w `gra/data/terrain-yields.json` (`terrain_types`): Łąka, Równina, Wzgórza, Góry, Wybrzeże, Morze, Pustynia, Polarny. Poradnik używa: Łąka, Równina, Wzgórza, Góry, Wybrzeże, Morze, Pustynia (`docs/PORADNIK-GRACZA/28-katalog-ulepszen.md` i in.); „Las" to nakładka (`terrain_modifiers`), zgodnie z danymi. „Polarny" nie występuje w poradniku (BRAK TEKSTU, informacyjnie). Odnośnik audytowy „#201" w rejestrze to podpowiedź „Przydziel obywatela?" (FARMHINT), a nie nazwy terenów. | Bez zmian. |
| R29 | ZGODNE (kod) | Szybki zapis (Ctrl+S, `main.ts:43384`) zawsze zapisuje do jednego slotu `AUTOSAVE_SLOT_ID` = `'autosave'` (`gra/src/game/save.ts:168`), czyli nadpisuje poprzedni szybki zapis. Słowo „zwykle" w `docs/PORADNIK-GRACZA/17-zaawansowane.md:14` jest zbędne, ale nie jest błędem. | Bez zmian (usunięcie „zwykle" — kosmetyka, poza zakresem). |
| R30 | ZGODNE (blokada i komunikat) | `gra/src/main.ts:43273-43282`: `isSaveBlockedByBattle()` = scena bitwy LUB podsumowanie bitwy; komunikat `'Zapis niedostępny w trakcie bitwy'` (`main.ts:43281`). Zgodne z `17-zaawansowane.md:16`. Widoczność komunikatu na ekranie podsumowania (zasłonięcie przez KONTYNUUJ) — rejestr #284 (zamknięty w innej rundzie), NIE re-zmierzono na żywo w tej rundzie. | Bez zmian. |
| R14 | ROZBIEŻNE → POPRAWIONE (tekst) | patrz sekcja 1. Pomiar na poziomie „Trudny" dla miast-państw: NIE ZMIERZONO (reguła odczytana z kodu, nie z pomiaru). | Zmieniono (sekcja 1). |

Zestawienie: NIE ZWERYFIKOWANO → rozstrzygnięte: R03, R26, R29, R30 (werdykt z kodem); R16 — rozstrzygnięte jako ROZBIEŻNE, poprawka poza allowlistą.

## 3. Testy i bramki (TESTY)

Środowisko: `npm ci --ignore-scripts` w `gra/` — OK (exit 0).

| Bramka | Wynik (surowe wyjście) |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `tools/logic-test.cjs` | `LOGIC OK (213/213)` |
| `tools/tech-tree-test.cjs` | `tech-tree-test: 20 pass, 0 fail` |
| `tools/research-test.cjs` | `PASSED: 33 / FAILED: 0 / TOTAL: 33` |
| `tools/unit-replace-test.cjs` | `WSZYSTKIE TESTY ZIELONE (21/21)` |
| `tools/combat-test.cjs` | `COMBAT TEST: 6/6 pass` |
| `tools/unit-power-test.cjs` | `unit-power-test: 6 pass, 0 fail` |
| `tools/civpedia-glod-karencja-tekst-guard-test.cjs` | `GREEN: ... 8 PASS, 0 FAIL` |
| `tools/civpedia-okno-laski-zapis-tekst-guard-test.cjs` | `GREEN: ... 10 PASS, 0 FAIL` |
| `tools/polish-language-audit-q1-guard-test.cjs` | `runda 2, UI: 5456 ok, 0 fail`; `7623 ok, 0 fail` |
| `tools/diplo-trust-war-n6-cleanup-test.cjs` | `17 pass / 0 fail` |
| `tools/wiki-rules-text-guard-test.cjs` (po zmianie) | `GREEN: 17 fraz PASS, 2 zakazanych nieobecnych PASS, 0 FAIL` |

Czerwony na bazie (strażnik UI R14): fraza „rośnie bez premii cywilizacyjnych (wartości neutralne)" występuje 0 razy w `gra/src/ui/newGameFlow.ts` z bazy bcb2d7c11 (sprawdzone kopią pliku z `git show`), czyli nowy sprawdzian UI jest czerwony na bazie i zielony po zmianie.

Diff tekstów: `git diff --check` czysty; zmieniony jest wyłącznie jeden string w `newGameFlow.ts` i lista w strażniku.

Pomiary (R14, „Trudny"): NIE ZMIERZONO (brak uruchomienia gry/harnessu; wynik oparty na odczycie kodu).

## 4. Granice / zakazy

- Zero zmian logiki w `gra/src`; zmiana tylko stringu w `newGameFlow.ts`.
- Nie uruchamiano `npm run build/dev/export-data`. Nie użyto `git add -A`. Nie użyto `--no-gpg-sign`. Nie tworzono zadań ani sesji.
- Nie dotknięto `WERSJE.md`, `gra-robocza/`, `rust-port/`, `gra/data/`.

## 5. BLOKADY

Brak blokad procesu. Ograniczenia pomiaru: R14 na „Trudny" NIE ZMIERZONO; R16 (`empireDetailPanel.ts`) poza allowlistą.

## 6. UWAGI-DLA-ORKIESTRATORA

1. R16 (poza zakresem): tekst panelu `gra/src/ui/empireDetailPanel.ts:3465` pomija składnik `zaopatrzenie` (−1% za brakujący surowiec w magazynie centralnym). Ten sam błąd jest w poradniku: `docs/PORADNIK-GRACZA/03-pasek-zasobow.md:344` („Wzrost miast nadal idzie z lokalnego bufora, nie z magazynu państwa"). Wymaga osobnego tematu (allowlista panelu + poradnik) i decyzji, czy tekst ma o tym mówić.
2. Dispatch (R14) opisywał regułę miast-państw jako „niezależną od cywilizacji gracza" — kod ma regułę zależną od zgodności cywilizacji (zob. sekcja 1). Poradnik `12-dyplomacja.md:84` jest zgodny z kodem.
3. Linia `newGameFlow.ts:804` (`Łatwy`): opis „AI/miasta-państwa ×2 za budynki/jednostki/badania, rośnie normalnie (AI ×2 wolniej)" nie była weryfikowana co do wzrostu miast-państw; do osobnej weryfikacji, jeśli orkiestrator chce.
4. Odnośnik audytu „#201 nazwy terenów" jest błędny (#201 = podpowiedź „Przydziel obywatela?").

## 7. RUNDY / NASTĘPNY KROK

RUNDY: 1/5 — werdykt Operatora PASS-WITH-NOTES, czeka na Evaluatora (SONNET).
NASTĘPNY KROK: Evaluator ocenia commit z poprawką R14 i strażnikiem; Final Control po PASS.

DEPLOY/PUSH: NIE WYKONANO
