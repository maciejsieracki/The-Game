# R-WEB-GROWTH-PACE-PLAYER-VS-AI-DEVELOPMENT-MEASURE-Q1 — Operator (Claude, Haiku 5.5), runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na żywo; zero zmian w gra/src, gra/data, testach, WERSJE.md, rust-port)
TEMAT: R-WEB-GROWTH-PACE-PLAYER-VS-AI-DEVELOPMENT-MEASURE-Q1
GOAL: ustalić pomiarem, czy samo tempo wzrostu ludności (Normalny) tłumaczy wolniejszy rozwój gracza względem AI przy tym samym ustawieniu Normalnym.
BAZA/KANDYDAT: 973664889b3be5d53e3e89ca4a09b9aa8ce35f92 (origin/main, detached); gra/src bez zmian w repo.
ZMIANY/COMMIT: wyłącznie `runs/R-WEB-GROWTH-PACE-PLAYER-VS-AI-DEVELOPMENT-MEASURE-Q1/**` (allowlista). Commit: patrz sekcja DEPLOY/PUSH.

## Wniosek (binarny)

**Tempo wzrostu NIE tłumaczy różnicy (0 %).** Mnożnik tempa działa identycznie po obu stronach (×1 przy Normalnym; r1 potwierdzony). Przy trudności Normalnej mnożnik trudności wzrostu wynosi 1 po obu stronach, więc sama trudność również nie tworzy różnicy. **Różnica wzrostu % na tym samym rozmiarze miasta istnieje (gracz ok. 1/2 AI przy pop 2–4 w T20 i ok. 1/4 AI przy pop 5+ w T40), ale jej przyczyny NIE ZMIERZONO przyczynowo** (kandydaci w sekcji Przyczyny). Wniosek kierunkowy: „tempo nie tłumaczy; reszta różnicy — nie zidentyfikowana”.

## Ustawienia pomiaru (r2)

- Trudność gry i cywilizacji miast-państw: **Normalna** (kryterium GOAL); kontrola: **Trudna** (ten sam harness).
- Wzrost ludności: **Normalny** (×1), jedna wartość (wpływ mnożnika ×0,5/×1/×2 zmierzony w r1).
- Ziarna: 42, 7, 123, 4242; 40 tur; civ gracza Egipt.
- Maksimum (ZASADA TESTOWANIA): suwak Żywności 6 i pula Pracy 100 % dla każdego właściciela; barbarzyńcy/kultura Trudny; civTypes 14.
- **Odstępstwo od maksimum:** koszt jednostek = „niski” (PATCH-DODATKOWY.txt: „wysoki” powodował zatrzymanie tury przez skarbiec). Zapisane w kopii harnessu, nie w repo.
- Maksimum trudności wzrostu/kosztu nie dotyczy: NIE ZMIERZONO (kontrola Hard jest zmierzona jako porównanie, nie jako maksimum).
- Zrzut (kopia harnessu, poza repo): dodano `ownerKind` (gracz / ai / cs / barb), `administrator` (miasto ma działającego administratora) i `player` (nauka, era, liczba zbadanych).
- Harness: parametr `--diff normal|hard`; po zatrzymaniu przez propozycję dyplomatyczną AI (`Rozpatrz` → `Odrzuć`) — zapis w `res.actions`. Jedyne takie zdarzenie: normal ziarno 7, T12 (2 akcje, zapisane w JSON).

## Tabela gracz vs AI (Normalny, pace ×1) — T40 i T20

| ziarno | gracz miasta / pop | gracz wzr%/turę | AI-cyw. miasta | AI pop/miasto | AI wzr%/turę | miasta-państwa |
|---|---|---|---|---|---|---|
| 42 | 1 / 5 | 2,0 | 122 | 4,43 | 11,52 | 5 |
| 7 | 1 / 6 | 1,0 | 131 | 4,92 | 10,53 | 3 |
| 123 | 1 / 5 | 2,0 | 115 | 4,96 | 10,30 | 6 |
| 4242 | 1 / 5 | 2,0 | 131 | 4,89 | 11,15 | 3 |

Gracz nie stracił miasta w żadnym przebiegu Normalnym. Pełna tabela per tura (ludność, wzrost %, ułamek, nauka gracza, era, AI admin, miasta-państwa, barbarzyńcy): `pomiary/tabela-r2.md`.

Porównanie na tym samym rozmiarze (gracz vs AI-cywilizacje, wzrost % na turę):

| ziarno | tura | gracz (pop) | AI tej samej wielkości |
|---|---|---|---|
| 42 | T20 | 4,00 (pop 3) | pop 3: 7,92 · pop 4: 8,50 · pop 2: 8,67 |
| 7 | T20 | 4,00 (pop 4) | pop 4: 8,50 · pop 3: 7,42 |
| 123 | T20 | 4,00 (pop 3) | pop 3: 7,50 · pop 4: 8,67 |
| 42 | T40 | 2,00 (pop 5) | pop 5+: 7,89 · pop 3: 11,80 · pop 1: 15,79 |
| 7 | T40 | 1,00 (pop 6) | pop 5+: 8,04 · pop 1: 14,52 |
| 123 | T40 | 2,00 (pop 5) | pop 5+: 7,54 · pop 1: 14,47 |
| 4242 | T40 | 2,00 (pop 5) | pop 5+: 7,49 · pop 1: 15,54 |

Ułamek wzrostu (`wzrostUlamkowy`) przy pop 3–4 w T20: gracz 0,22–0,30; AI tego samego rozmiaru 0,23–0,84 (średnio ok. 0,33–0,55 zależnie od ziarna; w małych grupach n = 2–6). Gracz jest niższy w każdym z trzech ziaren z danymi T20, ale przy małej liczbie miast AI danego rozmiaru ten wynik jest słabszy niż tabela wzrostów %.

## Hard (kontrola)

- Gracz tracił **jedyne miasto** w T25 (ziarna 7, 123, 4242). Ziarno 42 utrzymało miasto do T40 (pop 3). Po utracie miasta dane gracza wyłączone z porównania (zgodnie z dispatch pkt 4).
- Przyczyna utraty miasta: **NIE ZMIERZONO** — zrzut nie zawiera informacji o atakującym ani o garnizonie; harness nie rejestruje bitew.
- Różnica trudności na starcie: gracz T1 wzrost 12,00 % (Hard) vs 13,00 % (Normal); AI T1 12,46 % w obu. Czyli Hard zabiera graczowi ok. 1 pp na starcie, AI nie.

## Rozkład przyczyn (liczby)

| przyczyna | wynik |
|---|---|
| tempo wzrostu (×1 vs ×1, identycznie) | 0 % różnicy (potwierdzone, także wcześniej w r1) |
| trudność (Normal = 1 po obu stronach; Hard: −1 pp na starcie gracza) | 0 % w Normalnym; w Hard ok. 1 pp z ok. 8 % różnicy na starcie |
| liczba miast | NIE ROZSTRZYGA: gracz 1 miasto, AI 13 → 131; AI rośnie przez zakładanie miast (pop 1 = 15–16 % wzrostu) |
| rozmiar miasta (pop) | część różnicy: przy tym samym rozmiarze gracz i tak ma wzrost ok. 1/2 AI (T20) i 1/4 AI (T40 pop 5+) |
| Praca / produkcja | **NIE ZMIERZONO** — zrzut miasta nie zawiera wartości Pracy ani produkcji (dostępne tylko ustawienie puli 100 %) |
| badania | gracz: nauka (zasób) 193–419 w T40, era 2; AI: **NIE ZMIERZONO** (brak zrzutu per AI) |
| irygacja | **NIE ZMIERZONO** — brak pola w zrzucie |
| Administrator | AI: w miastach pop 5+ 46–51 z 53–63 ma działającego administratora; w T20 prawie wszystkie miasta AI pop 2–4 go mają (np. ziarno 42: 3/3, 6/6, 4/4); gracz: **nigdy**. Korelacja, przyczynowość **NIE ZMIERZONO** (`administratorProdukcjaMult` działa na Pracę i podatki, nie na wzrost — wg `economy.ts:632–637`) |
| poziom racji (auto) | gracz w T20/T40: 1,5 (najniższy, auto); AI: 1,5–6. Wpływ na wzrost: **NIE ZMIERZONO** |

## Przyczyny i kandydaci BŁĘDU GRY (dowód)

Nie znaleziono potwierdzonego błędu gry. Kandydaci do sprawdzenia (bez dowodu przyczynowego):

1. **Administrator a wzrost** — korelacja z tabeli wyżej; czy w kodzie wzrostu (`population-growth-v85.ts`, `empire-food.ts`) administrator wpływa na żywność/wzrost? Grep w `population-growth*.ts` i `empire-food.ts` nie wykazał odwołań do administratora (`src/game`), więc wpływ, jeśli istnieje, idzie pośrednio przez budynki/produkcję. Do sprawdzenia w r3 (kontrola: ten sam gracz z zatrudnionym administratorem, jeśli to dostępne).
2. **Auto-racja gracza** — miasto gracza schodzi do racji 1,5 przy `autoWyzywienie = true`; AI mają rozrzut 1,5–6. Czy to obniża nadwyżkę żywności i tempo? NIE ZMIERZONO.
3. **Wzrost gracza przy pop 2–4** — ułamek 0,22–0,30 vs 0,46–0,48 AI przy tej samej racji i nakarmieniu 100 %. Mechanizm NIE ZMIERZONO.

## Pytania do właściciela — propozycje w języku gry (bez redagowania pełnych pytań)

- Czy miasto gracza ma rosnąć w tym samym tempie procentowym co miasto AI tej samej wielkości przy ustawieniu Normalnym (dziś ok. połowa)?
- Czy administrator miasta (u AI przy pop 5+ prawie zawsze obecny) ma wpływać na tempo wzrostu, czy tylko na Pracę i podatki?
- Czy suwak racji ma sterować tempem wzrostu gracza, czy tylko zużyciem żywności?

## Uwagi, ograniczenia i zgodność z dispatch

- Build kopii: `vite build` z istniejącego źródła (patch r1 + hooki r2) w `scratchpad/r2/gra`, `node_modules` przez `npm ci --ignore-scripts`. Krok `bundle-wiki-for-game` zakończył się kodem 1 (wiki bundle nie odświeżony); build przeszedł. Brak wpływu na pomiar wzrostu (wiki), ale to NIE ZMIERZONO dla wiki.
- Macierz: 4 ziarna Normalny (7 powtórzone po poprawce harnessu), 4 ziarna Hard. Łącznie 8 przebiegów 40-turowych, wszystkie `done=true` po poprawce.
- Wcześniejszy błąd harnessu: `DIFF` poza kontekstem `page.evaluate` (naprawiony, przebiegi r2 po naprawie).
- Zatrzymanie w T12 (normal 7) przez propozycję dyplomatyczną AI — po poprawce selektora (`Rozpatrz`/`Odrzuć` jako elementy nie-button) przebieg przeszedł.
- Dane: `out-r2-normal/*.json.gz`, `out-r2-hard/*.json.gz`; skrypty: `run-r2.cjs`, `matrix-r2.sh`, `rerun-r2.sh`, `analyze-r2.py`, `buckets-r2.py`; tabela: `tabela-r2.md`.
- Poprzednie wyniki (r1: 3 tempa × Hard) nie są powtarzane poza potwierdzeniem mnożnika.

## Kryterium binarne (GOAL)

- Tabela gracz vs AI per ziarno i tura: TAK (ludność, miasta, wzrost %, ułamek, nauka gracza; Praca, irygacja: NIE ZMIERZONO).
- Rozkład przyczyn z liczbami: TAK, z częściowym NIE ZMIERZONO (Praca, irygacja, badania AI, przyczyna utraty miasta w Hard).
- Wniosek: **„tempo nie tłumaczy”**; różnica na tym samym rozmiarze miasta nieprzyczynowo wyjaśniona.
- Kandydaci BŁĘDU GRY z dowodem plik:linia: brak potwierdzonego; kandydaty z punktu wyżej.

RUNDY: 2/5
NASTĘPNY KROK: Evaluator (Sonnet) — sprawdzić tabelę vs `out-r2-*`, wnioski, kryterium; r3 tylko jeśli Evaluator zażąda pomiaru Praca/irygacji (wymaga rozszerzenia zrzutu miasta, NIE ZMIERZONO w tej rundzie).
DEPLOY/PUSH: NIE WYKONANO
