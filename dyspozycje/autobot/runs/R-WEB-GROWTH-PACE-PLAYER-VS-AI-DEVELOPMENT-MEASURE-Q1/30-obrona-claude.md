# R-WEB-GROWTH-PACE-PLAYER-VS-AI-DEVELOPMENT-MEASURE-Q1 — Obrona Operatora (Claude, Haiku 5.5), runda 2/5 → odpowiedź na zarzuty Evaluatora (commit 70550578445)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/src, gra/data, testach, WERSJE.md, rust-port)
TEMAT: R-WEB-GROWTH-PACE-PLAYER-VS-AI-DEVELOPMENT-MEASURE-Q1
GOAL: ustalić pomiarem, czy samo tempo wzrostu ludności (Normalny) tłumaczy wolniejszy rozwój gracza względem AI przy ustawieniu Normalnym (kryterium GOAL), z rozbiciem przyczyn.
BAZA/KANDYDAT: 4d3180060f477092f1ef6a0c72702b6e77146414 (detached); wynik obrony: patrz ZMIANY/COMMIT.

## Wniosek

- **Tempo wzrostu NIE tłumaczy różnicy (0 %).** Mnożnik ×1 po obu stronach (potwierdzone w r1).
- **Trudność NIE tłumaczy różnicy przy Normalnej (0 %)**: mnożnik progu wzrostu = 1 dla gracza i AI (`difficulty-cost.ts`, `getPopulationGrowthDifficultyMultiplier`, gałąź `normal`).
- **Liczba miast NIE tłumaczy różnicy wzrostu %** z konstrukcji (wzrost % jest liczony per miasto); wpływa tylko na sumę ludności.
- **Różnica przy tym samym rozmiarze miasta: ok. 100 % różnicy (Normalna) NIE WYJAŚNIONA przyczynowo.** Gracz rośnie wolniej niż AI o tę samą pop: przy pop 1: 10,8 vs 13,2 % (+2,4 pp); pop 2: 7,1 vs 12,0 (+4,9 pp); pop 3: 5,0 vs 11,2 (+6,1 pp); pop 4: 3,4 vs 10,0 (+6,7 pp).
- Rozkład (T≥5, bez obserwacji po utracie miasta, Normalna): gracz 5,49 % vs AI 10,88 % → różnica +5,39 pp = składnik rozmiaru −0,17 pp (−3 %) + składnik „ten sam rozmiar” +5,56 pp (+103 %).
- Kandydaci przyczyn (bez dowodu przyczynowego, patrz sekcja Przyczyny): irygacja (tylko łącznie, bez podziału), Praca AI (NIE ZMIERZONO), administrator (korelacja mylona z turą), poziom racji (gracz 1,1–2,5 vs AI 2,8–3,3).

## Odpowiedzi na zarzuty Evaluatora

1. **Praca gracza — PRZYJMUJĘ, naprawione.** Tabela `tabela-r3.md` ma kolumnę „gracz Praca” (`player.praca`, np. 382 w T40 ziarno 42) i „gracz nauka”. Praca AI: zrzut `owners[*].praca` zwraca 0 dla wszystkich właścicieli AI (slot `_lastPracaSlot` nie jest zasilany dla AI w tym trybie) — **Praca AI NIE ZMIERZONA** (wartość 0 nie jest dowodem braku Pracy AI; podejście poprawne dla gracza, nie dla AI).
2. **Badania AI i irygacja — PRZYJMUJĘ, dodano do zrzutu.** Badania AI: `owners[*].zbadane` (`aiResearchDone`) = 12–15 w T40, kolumna „AI zbadane (śr.)”. Irygacja: `irygacja.total` (liczba heksów z `ulepszenie === "irygacja"`) = 30–66 w T40 (Normalna, cztery ziarna), ale pole `wlasciciel` jest `null` dla wszystkich heksów, więc **podział irygacji na AI/gracza NIE ZMIERZONO** (ograniczenie pola w grze, nie harnessu).
3. **Brak rozbicia „trudność vs reszta” dla Hard — PRZYJMUJĘ, policzone.** Przy tym samym rozmiarze miasta różnica AI−gracz:

   | pop | Normalna | Trudna (kontrola) | przyrost przez Trudną |
   |---|---|---|---|
   | 1 | +2,41 pp | +3,39 pp | +0,98 pp |
   | 2 | +4,93 pp | +6,73 pp | +1,80 pp |
   | 3 | +6,14 pp | +7,76 pp | +1,62 pp |

   Składnik trudności w Trudnej ≈ 1–2 pp z 3,4–7,8 pp różnicy (ok. 20–30 %); wynika z tego, że gracz ma mnożnik progu ×2 (wolniej), AI ×0,5 (dla AI wzrost przy tym samym rozmiarze w Trudnej nie różni się od Normalnej o więcej niż 0–1,8 pp; patrz tabela pełna w `tabela-r3.md`). W Normalnej składnik trudności = 0 z definicji kodu.
4. **Nieujawnione zakłócenie w Trudnej (26 AI miast vs 13, miasta-państwa 29 vs 42) — PRZYJMUJĘ i WYJAŚNIONO (nie artefakt klasyfikacji).** Przyczyna w kodzie: `gra/data/ai-params.json` → `trudnosc_poziom3_startowe_miasta` = 1 („Dodatkowe miasto startowe AI na poziomie Trudnym (+1 miasto)”), stosowane w `gra/src/game/ai-difficulty-bonus.ts:112` (`cityCount = startoweMiasta`, `pickBonusCityHex`). Dowód liczbowy: T1 seed 7 — suma miast w obu wariantach równa **56** (Normalna 1+13+42; Trudna 1+26+29), czyli bonusowe miasto AI zabiera wolne miejsca miastom-państwom, a nie dodaje miast. Mechanizm przesunięcia CS→AI w kodzie nie został prześledzony (NIE ZMIERZONO), ale fakt sumy jest zmierzony.
5. **Data utraty jedynego miasta w Trudnej — PRZYJMUJĘ, poprawiono.** Zmierzone: seed 7 → T21, seed 123 → T22, seed 4242 → T22, seed 42 → brak utraty (miasto utrzymane do T40). Raport r2 (T25) był błędny. Przyczyna utraty: NIE ZMIERZONO (harness nie rejestruje bitew/atakującego). Obserwacje po utracie są wyłączone z porównania (`pooled()` w `analyze-r3.py`).
6. **Rozkład przyczyn z procentami — PRZYJMUJĘ, dodano.** Patrz wniosek i tabelę poniżej (składnik rozmiaru / ten sam rozmiar / tempo / liczba miast).
7. **Odstępstwo: koszt jednostek „niski” i Trudna jako maksimum — PRZYJMUJĘ jako ograniczenie, nie odrzucam.** Trudna jest najwyższym poziomem trudności w ustawieniach kreatora i została zmierzona w pełnej macierzy (4 ziarna × 40 tur), więc jest maksimum trudności. GOAL wprost wskazuje Normalną jako poziom bazowy, więc Normalna jest wynikiem głównym, a Trudna kontrolą. Koszt jednostek „wysoki” zatrzymuje turę przez skarbiec (bramka z r1, `PATCH-DODATKOWY.txt`); wpływu kosztu jednostek na wzrost **NIE ZMIERZONO** (brak porównania wysoki/niski).
8. **Ścieżki zaszyte w skryptach r2 — PRZYJMUJĘ.** Nowa `pomiary/matrix-r3.sh` wymaga zmiennej `S` (bez zaszytego scratchpada). Skrypty r2 (`matrix-r2.sh`, `rerun-r2.sh`) zostają jako historia; analiza `analyze-r3.py` przyjmuje ścieżki jako argumenty. Krok `bundle-wiki-for-game` (kod 1) z r2 nie dotyczy tej rundy: kopia r3 zbudowana bez tego kroku (`vite build`, rc=0).

## Metoda (r3)

- Kopia harnessu poza repo (`scratchpad/r2/gra`, `node_modules` z r2), patch dump po `PATCH-R3.txt`: `player.praca`, `owners[*]` (praca, naukaPool, zbadane), `irygacja`. Build `dist-r3`, rc=0.
- Macierz: `pomiary/matrix-r3.sh` (S=katalog roboczy), 4 ziarna (42, 7, 123, 4242) × 40 tur, tempo Normalny (×1), Normalna i Trudna; civ Egipt; ustawienia: racja 6, pula Pracy 100 %, barbarzyńcy/kultura Trudny, civTypes 14, koszt jednostek „niski” (patrz pkt 7). Wszystkie 8 przebiegów `done=true`, 40 snapshotów.
- Analiza: `pomiary/analyze-r3.py <normal> <hard> <wyjście.md>` → `tabela-r3.md`; kandydaci przyczyn: `pomiary/cause-r3.py <normal> <hard>`.
- Surowe dane: `pomiary/out-r3-normal/*.json.gz`, `pomiary/out-r3-hard/*.json.gz`, log `pomiary/out-r3-run.log`.

## Tabela gracz vs AI (Normalna, tempo ×1, T≥5, bez obserwacji po utracie miasta)

| rozmiar | gracz: n | gracz wzr% | AI: n | AI wzr% | różnica (pp) |
|---|---|---|---|---|---|
| 1 | 23 | 10,78 | 2584 | 13,19 | +2,41 |
| 2 | 29 | 7,05 | 1102 | 11,98 | +4,93 |
| 3 | 34 | 5,04 | 708 | 11,18 | +6,14 |
| 4 | 36 | 3,39 | 693 | 10,04 | +6,65 |
| 5 | 19 | 2,11 | 618 | 9,16 | +7,06 |

Pełna tabela per ziarno i turę (ludność, miasta, wzr %, ułamek, Praca gracza, nauka gracza, AI zbadane, AI admin, irygacja) — `tabela-r3.md`.

Gracz, ziarno (T40 wartości z tabeli): ziarno 42 pop 5 i 2 % na turę; ziarno 7 pop 6, 1 %; ziarno 123 pop 5, 2 %; ziarno 4242 pop 5, 2 % (r2 i r3 zgodne w zakresie danych wspólnych).

## Rozkład przyczyn (liczby)

| przyczyna | różnica (Normalna) | udział |
|---|---|---|
| tempo wzrostu (×1 vs ×1) | 0 pp | 0 % |
| trudność (Normalna = mnożnik 1 po obu stronach) | 0 pp | 0 % |
| liczba miast (wzr% per miasto) | 0 pp z konstrukcji | 0 % |
| rozmiar miast (inny rozkład pop AI vs gracza) | −0,17 pp | −3 % |
| **ten sam rozmiar miasta, reszta** | **+5,56 pp** | **+103 %** |

Składnik „ten sam rozmiar” NIE WYJAŚNIONY przyczynowo. Trudna (kontrola): gracz −1…−2 pp przy tym samym rozmiarze (pop 1: 9,62 vs 10,78; pop 2: 5,10 vs 7,05), AI bez zmiany przy pop 1–2 (13,01 vs 13,19; 11,83 vs 11,98) i wyższy przy pop 3+ (12,30 vs 11,18 przy pop 3) — zgodne z mnożnikiem ×0,5 dla AI.

## Przyczyny i kandydaci BŁĘDU GRY (dowód)

Brak potwierdzonego błędu gry (nie znaleziono przyczyny przyczynowej). Kandydaci, zmierzone tylko korelacyjnie:

1. **Administrator a wzrost (AI)** — AI z działającym administratorem przy tym samym rozmiarze mają niższy wzr%: pop 3 — 9,3 % (z adm, n=404) vs 13,7 % (bez, n=304); pop 2 — 9,5 % vs 12,9 %. **Mylone z turą** (administrator pojawia się później, w T20–T40, kiedy AI mają wyższe miasta); przyczynowość NIE ZMIERZONO. Dowód w kodzie: `administratorProdukcjaMult` działa na Pracę i podatki (`economy.ts:632–637`), nie na próg wzrostu; grep `population-growth*.ts` / `empire-food.ts` nie wykazał odwołań do administratora.
2. **Poziom racji** — gracz 1,1–2,5 (auto), AI 2,8–3,3; przy tym samym rozmiarze AI nakarmione: pop 1 — 12,8 %; wpływ racji na wzrost NIE ZMIERZONO w izolacji.
3. **Irygacja** — łącznie 30–66 heksów w T40 (Normalna), podział na właściciela NIE ZMIERZONO (`wlasciciel` = null); brak wniosku.
4. **Praca AI** — NIE ZMIERZONA (slot 0 dla AI).

## Pytania do właściciela — propozycje w języku gry (bez redagowania pełnych pytań)

- Czy miasto gracza ma rosnąć w tym samym tempie procentowym co miasto AI tej samej wielkości przy ustawieniu Normalnym? Dziś: przy wielkości 1 — o ok. 2,4 pkt procentowe wolniej, przy wielkości 3 — o ok. 6 pkt.
- Czy poziom racji i administrator miasta mają wpływać na tempo wzrostu, czy tylko na żywność i Pracę?
- Czy na Trudnym bonusowe miasto AI ma zabierać miejsca miastom-państwom (dziś: 56 miast na starcie w obu wariantach)?

## Uwagi, ograniczenia i zgodność z dispatch

- NIE ZMIERZONO: Praca AI, irygacja per właściciel, przyczyna utraty miasta w Trudnej, wpływ kosztu jednostek „wysoki” vs „niski” na wzrost, wpływ administratora bez zmiennej tury.
- `pomiary/analyze-r2.py` / `tabela-r2.md` pozostają z r2; tabela r3 jest w `tabela-r3.md`.
- Porównanie gracz/Trudna po utracie miasta: obserwacje wyłączone (selekcja); średnie ogólne Trudnej (gracz 7,06 %) są zawyżone przez wczesne tury i nie służą do wniosku — wniosek opiera się na porównaniu przy tym samym rozmiarze.
- Wpływ mnożnika tempa (×0,5/×1/×2) z r1 nie był powtarzany.

## Kryterium binarne (GOAL)

- Tabela gracz vs AI per ziarno i tura: TAK (ludność, miasta, wzr%, ułamek, Praca i nauka gracza; zbadane AI; Praca AI i irygacja per właściciel: NIE ZMIERZONO z powodem).
- Rozkład przyczyn z liczbami: TAK (tempo 0 %, trudność 0 % w Normalnej, miasta 0 % z konstrukcji, rozmiar −3 %, reszta +103 %).
- Wniosek: **„tempo nie tłumaczy; trudność (Normalna) nie tłumaczy; różnica przy tym samym rozmiarze nie wyjaśniona przyczynowo”** (częściowo: 0 % wyjaśnione).
- Kandydaci BŁĘDU GRY z dowodem: brak potwierdzonego; kandydaci powyżej (administrator, racja, irygacja, Praca AI).

RUNDY: 2/5 (obrona r2)
NASTĘPNY KROK: Evaluator (Sonnet) — sprawdzić `tabela-r3.md` i `pomiary/cause-r3.py` względem `out-r3-*`; ewentualne pytania do właściciela wg turnieju C-018 (tu tylko propozycje w języku gry).
DEPLOY/PUSH: NIE WYKONANO
