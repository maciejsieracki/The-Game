# R-WEB-MAP-RIVER-PARAMS-FULL-SPEC-BY-LEVEL-AND-FIX-CONCLUSIONS-Q1 — Final Control

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (temat analityczny; zero zmian w grze)
TEMAT: R-WEB-MAP-RIVER-PARAMS-FULL-SPEC-BY-LEVEL-AND-FIX-CONCLUSIONS-Q1
GOAL: pełna specyfikacja generowania rzek (Mało/Normalnie/Dużo × rozmiar × typ mapy × ziarno), eksperymenty E1–E5, propozycje A/B/C, wnioski do naprawy (Q74).
ZMIANY/COMMIT: kandydat ba8ca2d53 (baza 50b6e99dd9592c12ce8d242bff5e6d26235f5b54). Ten raport: jedyny plik dodany przez Final Control.

## 1. Kontrole formalne (własne uruchomienia)

| Kontrola | Wynik |
|---|---|
| `git merge-base --is-ancestor 50b6e99dd… ba8ca2d53` | TAK (ANC) |
| `git diff --stat baza..ba8ca2d53` | 26 plików, +5705, WYŁĄCZNIE `dyspozycje/autobot/runs/<ID>/**` (10-operator, 30-obrona, pomiary/) |
| `git diff --stat baza..HEAD -- gra gra-robocza rust-port WERSJE.md` | pusto (zero zmian w grze) |
| `npx tsc --noEmit` (gra/, `npm ci --ignore-scripts`) | 0 błędów (exit 0) |
| logic-test | 213/213 |
| tech-tree-test | 20/0 |
| research-test | 33/33 |
| unit-replace-test | 21/21 |
| combat-test | 6/6 |
| Testy tematu | brak (temat analityczny); zamiast tego własna weryfikacja danych, §2 |

Bramki referencyjne zgodne z tabelą §6 R-PROC-AUTOBOT; ponieważ diff nie dotyka `gra/`, wyniki są tożsame z bazą. Uwaga: dispatch-DODATEK (`00-dispatch-DODATEK-claude.md`) nie istnieje na gałęzi; oceniłem według `00-dispatch.md`.

## 2. Własna weryfikacja danych i kodu (nie z raportu)

- E4 (tierCap 6→12, Dużo): 9/9 map ma identyczny `hashTeren` i `nPaths` jak baza. Potwierdzone: brak efektu na zmierzonych mapach.
- Liczby bazy: `tabela-baza.md` zgadza się z §6 obrony (kontynenty 497,3/585,0/610,3; pangea 427,3/488,0/555,7; wyspy 654,7/836,3/971,7).
- E1 (JSON): wyspy główne 6/6/5 (baza ok. 0,7), pangea 11/13/12 (baza 8), sumy rzek zgodne z opisem. Potwierdzone.
- E5 (JSON): Mały pangea Mało/Norm/Dużo: 231/181/258, 206/224/265, 233/197/245; Mało > Normalnie w 2 z 3 ziaren. Zgodne z obroną. Hashe pól (teren/nakładka/wioska) różne między poziomami we wszystkich 9 seriach `tabela-baza.md`. Wniosek „poziom przesuwa strumień po etapie rzek; niemonotonia = szum ziarna” jest poparty danymi.
- Kod: `RIVER_TREE_FULL_MIN_MASS_DEFAULT = 57` (riverGenSwitch.ts:122), `treeTierFactor` 0,6/1/3 (gen-helpers.ts:13013), `minLen` 15/25/35 (newGameMapDefaults.ts:278–282), `tierCap` (:330), `mulberry32(effectiveSeed)` jeden strumień (generator.ts:172), `topUpRiverGridCoverage` wołany w generator.ts:539 — zgodne z raportem.
- Mutacje E1–E4 w `harness/make-exp.sh` odpowiadają opisanemu diffowi; kopie poza repo, zero zmian w `gra/`.

## 3. Ocena zarzutów Evaluatora (bez etykiet ról)

| nr | zarzut | ocena | uzasadnienie |
|---|---|---|---|
| 1 | E1–E5 niewykonane | ODDAL (obrona przyjęta) | E1, E2a, E2b, E3, E4, E5 wykonane, JSON w `pomiary/`; zweryfikowane punktowo (§2). |
| 2 | (D) bez weryfikacji, brak Duży/ziaren 7/123 | ODDAL | Pomiar powtórzony na ziarnach 42/7/123; liczby spójne z poprzednią rundą. Duży tylko ziarno 42/Dużo, jawnie w NIE ZMIERZONO. |
| 3 | ziarno bez eksperymentu | ODDAL | E5 zrobiony i zgodny z danymi. Uwaga: konkretne linie losowań zależnych od poziomu nadal podane przybliżeniem („ok. l. 12505–12535”). |
| 4 | błąd o pangeaSingleMass | ODDAL | Poprawione w 30-obrona §0/§3.5/§4 z liniami; zgodne z kodem (generator.ts:539). |
| 5 | brak osi typu mapy | ODDAL częściowo | Oś dodana (kontynenty/pangea/wyspy/Ziemia). Luki jawne: Mały wyspy, Mało dla Ziemi, Duży poza ziarnem 42. |
| 6 | pominięte parametry/pliki | ODDAL z notą | Parametry z plików, sieci MEDIUM/SMALL, odstępy źródeł dodane. Wykluczenia terenu (pustynia, lodowiec, góry, jezioro) NIE przeanalizowane — luka względem kryterium (B) dispatchu, jawnie w NIE ZMIERZONO. |
| 7 | brak celu Q56 / Malenki; TF zahardkodowany | ODDAL | `params-dump-v2.cjs` woła realne `riverInteriorCoverGoal`; kolumna `want` jawnie opisana jako wzór z kodu. |
| 8 | sprzeczność krok 7/8 | ODDAL | Wyjaśnione (jedna funkcja: filtr, potem dokładanie). Nota: cytat „gen-helpers.ts:12786” dla `mass.length < 8` jest przesunięty o 1 (faktycznie :12785, a :12786 to `isLargeMass`). |
| 9 | propozycje szkicowe | ODDAL z notą | Tabela A/B/C przebudowana z FAKTY; wiersze dla Mało/Normalnie częściowo „—” lub „nieliczone” (hipotezy oznaczone H). Koszt czasu NIE ZMIERZONO (cytat). |
| 10 | status zawyżony | ODDAL | Status zastąpiony przeliczeniem na kryterium binarne; pozostałe luki jawnie wymienione. |

Zarzutów kwalifikujących się jako NAPRAW (FAIL): brak. Wszystkie luki są jawnie oznaczone NIE ZMIERZONO i nie podważają głównych wniosków.

## 4. Uwagi (PASS-WITH-NOTES)

1. Dwa dokumenty z częściowo sprzecznymi treściami: `10-operator-claude.md` (runda 1) nadal zawiera błędy skorygowane w `30-obrona-claude.md` (Mały 84×60 zamiast 108×74; pangeaSingleMass „nieczytany”). Kanonicznym dokumentem dla właściciela jest `30-obrona-claude.md`; `10-` jest nieaktualny. Orkiestrator nie powinien pokazywać właścicielowi `10-`.
2. Wykluczenia terenu i skala usuwania rzek przez `enforceRiverTreeParentRatio` — NIE ZMIERZONO/NIE PRZEANALIZOWANO.
3. Czas generowania wariantów A/B/C — NIE ZMIERZONO (pomiary równoległe, ms niemiarodajne); koszt tylko cytat z FAKTY.
4. Wniosek E2 („sam próg 57 nie wystarcza dla B; potrzebna zmiana logiki dla mas 9–56”) jest poparty E2a/E2b, ale sama logika alternatywna nie jest zaprojektowana ani zmierzona — rekomendacja B pozostaje nieprzetestowana.
5. E4 jest spójny z kodem tylko częściowo: `tierCap` jest czytany (newGameMapDefaults.ts:347, `gridTraceMinLen`), a mimo to wynik na 9 mapach identyczny; wniosek „bez efektu na zmierzonych mapach” jest poprawny, „parametr martwy” byłby za mocny.
6. Rozrzut ziarna (±15–25 % na ziarno, n=3) ogranicza pewność liczb procentowych w E1–E3; kierunki (E1 główne rosną, E3 masy 5–8 dostają rzekę, E4 zero) są jednoznaczne.

## 5. Wnioski z danych istotne dla Q74 (do orkiestratora; decyzja o grze należy do właściciela)

- Poziom Dużo daje dziś więcej rzek tylko na dużych lądach (kontynenty +4 %, pangea +14 %, wyspy +16 % względem Normalnie); na masach 9–56 różnica to szum.
- Najtańsze potwierdzone poprawki: krótkie cieki od masy 5 (E3: masy 5–8 z rzeką 1/6 → 6/6 na wyspach, +1 % rzek) i minLen Dużo 35→25 (E1: więcej głównych; suma rzek zależy od typu mapy).
- Obniżenie progu drzewa (E2) nie uruchamia mnożnika poziomu — wariant B wymaga nowej logiki.

BLOKADY: brak
UWAGI-DLA-ORKIESTRATORA: patrz §4 pkt 1, 2, 3. Nie tworzono sesji ani zadań.
RUNDY: FC po rundzie 2/5
NASTĘPNY KROK: orkiestrator — integracja dokumentacji (tylko `runs/<ID>/**`), pokazanie właścicielowi `30-obrona-claude.md` jako kanonicznego; Q74 do zadania wg kolejki.
DEPLOY/PUSH: NIE WYKONANO
