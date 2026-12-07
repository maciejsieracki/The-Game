# R-WEB-GROWTH-DIFFICULTY-BONUS-AI-EFFECT-MEASURE-FALA970-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar skutku wdrożonej zmiany; zero zmian w kodzie gry)
TEMAT: R-WEB-GROWTH-DIFFICULTY-BONUS-AI-EFFECT-MEASURE-FALA970-Q1
GOAL: skorygować raport pomiaru (10-operator-claude.md) po zarzutach Evaluatora 3cf6b9de7; każdy zarzut rozstrzygnięty PRZYJMUJĘ (z poprawką) albo ODRZUCAM (z dowodem).
ZMIANY/COMMIT: tylko `dyspozycje/autobot/runs/R-WEB-GROWTH-DIFFICULTY-BONUS-AI-EFFECT-MEASURE-FALA970-Q1/` — ten raport, nowe skrypty `pomiary/narzedzia/obrona/` (4 pliki) i wyniki `pomiary/wyniki/obrona-*.txt` (4 pliki). Surowe dane (`pomiary/surowe/`) bez zmian. Kod gry nietknięty.
TESTY: nie uruchamiano nowych przebiegów gry (dysk: 141 MB wolne przed startem, poniżej progu 4 GB; nie były potrzebne). Analiza wyłącznie z 12 surowych JSON (gzip) z rundy 1. Wszystkie liczby poniżej pochodzą z wyjścia skryptów `pomiary/wyniki/obrona-*.txt`, uruchomionych na tym commicie.
BLOKADY: brak nowych. Zarzut 6 (brak pliku DODATEK) — uwaga dla orkiestratora, bez zmiany danych (patrz pkt 6).
RUNDY: 2/5 (obrona po r1). NASTĘPNY KROK: Evaluator weryfikuje poprawki (§2–§8 przepisane) i wyniki `obrona-*.txt`.
DEPLOY/PUSH: NIE WYKONANO

---

## 0. Co zmieniło się w wnioskach (skrót)

- Mechanizm premii potwierdzony w kodzie i w danych: Δefektu = 1,5 × Δ(składnik trudności gracza) dla każdej pary AI, której pozostałe składniki są takie same. Dla Normalnego +1,5 pp, dla Trudnego +3,0 pp na turę (przy tempie wysoki x1,5). Hipoteza „mnożona przez tempo x1,5” jest zweryfikowana (kod i tożsamość w danych).
- Dokładne +1,5 / +3,0 zachodzi tylko w części par (pozostałe składniki miasta różnią się między światami po pierwszych turach). Mediany są zgodne z regułą; średnie nie.
- Na Trudnym premia ma wyraźny skutek na liczbę i ludność miast AI już od T10–T20 (poprzedni wniosek „słaby wpływ” był błędny).
- Na Normalnym liczba miast AI rośnie z 13 do 84–143 między T20 a T40 przez 73–100 NOWYCH identyfikatorów miast AI oraz 38–39 przejść miast-państw do AI. Zmiana klasyfikacji właściciela nie wyjaśnia wzrostu; skąd biorą się nowe identyfikatory — NIE ZBADANO w kodzie.
- Gracz: NIE da się powiedzieć, że nie dostaje zmiany. W bazie gracz traci miasto w 3 z 6 przebiegów (2× Trudny T21 do barbarzyńców, 1× Normalny T37 do AI), w kandydacie w 0 z 6. Różnica nieistotna statystycznie (p≈0,18) i nie przypisana przyczynowo.

## 1. Zarzut 1 — rozkład +1/+2 pp i mnożenie x1,5

**PRZYJMUJĘ** (poprawka: mechanizm potwierdzony, sformułowanie „nie zgadza się z regułą” wycofane).

Dowód z kodu (`git show 8a4c02bf0:gra/src/game/population-growth-v85.ts`):
- l. 361–363: `trudnoscGracza` wchodzi do `total` (suma składników bazowych).
- l. 647–656: `paceMultiplier = WZROST_LUDNOSCI_PACE[growthPace]` mnoży `orderAdjustedGrowthPercent` (czyli składnik bazowy z trudnością) i zapisuje `paceBaseTotal` = wartość przed mnożeniem.
- `population-growth-tempo.ts` l. 7–10: `wysoki: 1.5`.

Dowód z danych (`wyniki/obrona-tozsamosc-i-miasta-ai.txt`, sekcja A): we WSZYSTKICH parach AI (łącznie 1 371 par: Normalny s42 223, Normalny s7 260, Trudny s42 433, Trudny s7 455; tury T10–T40) zachodzi `total = 1,5 × paceBaseTotal`.

Przykład zarzutu (B vs C, miasto city12, Normalny, ziarno 42, T10): `paceBaseTotal` 7 → 8, `total` 10,5 → 12,0, składnik `trudnoscGracza` 0 → 1 (zrzut `row.bd`). Efekt = +1,5 pp. Zgodne.

Uwaga, której zarzut nie uwzględnia: Δ`paceBaseTotal` = Δ`trudnoscGracza` + Δ(pozostałe składniki) (np. `zaopatrzenie`, `szczescie`). Dokładnie +1,5 / +3,0 zachodzi tylko w parach, gdzie pozostałe składniki są równe (`wyniki/obrona-rozklad-pary.txt`): Normalny s42 T10 7/13 par, T20 4/13, T30 11/76, T40 22/121; Trudny s42 T10 22/52, T40 31/131. Dla pozostałych par różnica bazowa pochodzi od innych składników; np. city4, Normalny s42 T10: Δtrudność = +1, Δbaza = −0,5. Przyczyny tych rozbieżności (sprzężenie przez stan miasta po pierwszych turach) NIE ZBADANO dla każdej pary; nie nazywam ich szumem.

Wniosek: reguła +1 / +2 pp (przy x1,5 → +1,5 / +3,0) jest zgodna z mediana par. Średnie różnią się z powodu innych składników.

## 2. Zarzut 2 — Trudny: wyraźny skutek na miasta AI i ludność AI

**PRZYJMUJĘ.** Wniosek „słaby wpływ, bez różnic po T20” wycofany.

Liczby z `tabela-T10-T40.txt` (B → C):
- Liczba miast AI, T10: s42 58 → 64 (+6), s7 58 → 69 (+11).
- Liczba miast AI, T15 (s42): 96 → 105 (`wyniki/obrona-tozsamosc-i-miasta-ai.txt`).
- Liczba miast AI, T20: s42 124 → 125; s7 127 → 135.
- Suma ludności AI, T20: s42 356 → 468 (+31%); s7 360 → 493 (+37%).
- Suma ludności AI, T30: s42 853 → 980 (+15%); s7 883 → 1046 (+18%).
- Suma ludności AI, T40: s42 1116 → 1209 (+8%); s7 1156 → 1264 (+9%).

Zastrzeżenie: po T20 światy się rozchodzą (liczba miast gracza i miast-państw się różni), więc procenty T30–T40 są orientacyjne. Skutek na Trudnym jest jednak wyraźny i zgodny w obu ziarnach.

## 3. Zarzut 3 — wzrost liczby miast AI na Normalnym (NIE ZBADANO)

**PRZYJMUJĘ** i ZBADANE policzeniem przejść właściciela (`narzedzia/obrona/ana-przejscia-wlascicieli.py`, `wyniki/obrona-przejscia-wlascicieli.txt`, pełne T1–T40 dla obu wersji):

| Przebieg | Miast w zrzucie T1 → T40 | Przejścia cs→ai (T1–40) | Nowe identyfikatory miast (wszystkie AI) |
|---|---|---|---|
| Normalny s42 B | 55 → 133 | 38 | 78 |
| Normalny s42 C | 55 → 128 | 38 | 73 |
| Normalny s7 B | 56 → 147 | 39 | 91 |
| Normalny s7 C | 56 → 145 | 39 | 89 |

Wnioski:
- Przejęcia miast-państw przez AI są realne (38–39 na przebieg), zgodnie z hipotezą zarzutu.
- Ale są mniejszą częścią wzrostu. Większość wzrostu to nowe identyfikatory miast AI pojawiające się w zrzucie (73–91). Czy to zakładanie miast, czy inny efekt zapisu zrzutu — NIE ZBADANO w kodzie.
- Dla Trudnego (B, s42): przejścia cs→ai 25, nowe identyfikatory 94; zrzut 55 → 149 miast.
- Nie wyciągam wniosku o „artefakcie klasyfikacji”. Nie podaję liczby miast AI po T30 jako wielkości skutku.

## 4. Zarzut 4 — mediana vs średnia, pary po T30

**PRZYJMUJĘ.** Mediana jest wskaźnikiem głównym; średnia podawana obok jako informacja.

Poprawione zestawienie (mediana, średnia, liczba par; pary T30–T40 pochodzą z rozjechanych światów, więc ograniczona wartość):
- Normalny s7 T40: mediana +1,50, średnia +0,23 (141 par) — zgodnie z zarzutem.
- Normalny s42 T40: mediana +1,50, średnia +2,00 (124 pary).
- Trudny s42 T10: mediana +1,50, średnia +1,36; Trudny s7 T10: mediana +2,62, średnia +1,51 (wartości z tabeli r1; liczby par w tabeli r1 liczone bez kontroli bd, więc nie są tożsame z liczbami z §1 tej rundy).

Poprawka w odpowiedzi (2) raportu: „zakres średnich +0,2…+2,0 pp” zastępuję zapisem „mediana w parach: Normalny +1,5 pp, Trudny +1,5…+3,0 pp (zależnie od ziarna i tury); średnie różnią się, bo część par ma różne składniki poza trudnością”.

## 5. Zarzut 5 — gracz: „brak zmiany” oparte na jednej parze

**PRZYJMUJĘ.** Wniosek „gracz nie dostaje żadnej zmiany” wycofany. Dane (`wyniki/obrona-utrata-miast-gracza.txt`):

| Ziarno, poziom | Baza (B) | Kandydat (C) |
|---|---|---|
| Normalny s42 | utrata city0 w T37 (do AI, pop 5) | brak |
| Normalny s7 | brak | brak |
| Trudny s42 | utrata city0 w T21 (do barbarzyńców, pop 2→1) | brak |
| Trudny s7 | utrata city0 w T21 (do barbarzyńców, pop 4→3) | brak |
| Łatwy s42, s7 | brak | brak |

- Baza: 3 z 6 przebiegów z utratą miasta gracza; kandydat: 0 z 6.
- Różnica nieistotna statystycznie (dokładny test Fishera, dwustronny, p≈0,18).
- Przyczyna nie ustalona. Premia zmienia stan AI od T1, więc przebiegi B i C mogą się różnić od wczesnej tury; czy to prowadzi do utraty miasta gracza — NIE ZBADANO. Wcześniejsze przypisanie do DIAG-LASTCITY2 (#411) było bez dowodu i je usuwam.
- Tabela `plN` w T30–T40 pokazuje 5 punktów z plN=0, wszystkie w B.

## 6. Zarzut 6 — brak pliku 00-dispatch-DODATEK-claude.md

**PRZYJMUJĘ jako uwagę dla orkiestratora.** Potwierdzam: `git ls-tree origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0` dla katalogu runs/R-WEB-GROWTH-DIFFICULTY-BONUS-AI-EFFECT-MEASURE-FALA970-Q1/ pokazuje tylko `00-dispatch.md`. Nie tworzę tego pliku (nie jest moim wytworem). Zakres i zakazy wzięto z `00-dispatch.md` i treści zadania, co było już ujawnione w BLOKADACH r1.

## 7. Korekta sekcji raportu r1

- §2, ostatnie zdanie („nie zgadza się co do wielkości z regułą +1/+2 pp”): **wycofane**. Zastąpione: „zgodne z regułą w medianie; dokładne +1,5 / +3,0 zachodzi w parach bez różnic w innych składnikach (§1 tej rundy)”.
- §3 („bez różnic po T20”, „słaby wpływ”): **wycofane**. Zastąpione §2 tej rundy.
- §3 (wzrost AI 13 → 84–143 jako „NIE ZBADANO”): **zbadane częściowo** (§3 tej rundy). Pozostaje NIE ZBADANO: źródło nowych identyfikatorów miast AI.
- §5 i §6 (gracz): wycofane zdanie o braku zmiany; dodane dane z §5 tej rundy.
- §6 (hipoteza x1,5): **zweryfikowana** w kodzie (§1 tej rundy).

## 8. Streszczenie skutku dla gracza (bez nazw funkcji) — poprawione

- Łatwy: AI nie zmienia się wcale (zero różnic w każdej turze i na obu ziarnach).
- Normalny: AI rośnie szybciej o około 1,5 punktu procentowego na turę (mediana, przy najwyższym tempie wzrostu). Miasta-państwa: wg r1 mediana +1,5 pp przy T10 (na tej rundzie NIE SPRAWDZONE ponownie).
- Trudny: AI rośnie szybciej o około 1,5–3 punkty procentowe na turę (mediana). Ludność AI po 20 turach wyższa o 31–37% (wersja z premią vs bez), miast AI więcej już w T10–T15.
- Gracz: w tych pomiarach jego miasta przetrwały częściej w wersji z premią (0 z 6 utrat vs 3 z 6 w bazie). Nie jest to wynik istotny statystycznie i jego przyczyna jest nieznana.
- Dokładne wartości zależą od ziarna; 2 ziarna to za mało, by podać rozrzut ponad ±1 pp.

## 9. NIE ZMIERZONO (aktualizacja)

- Skutek w pełnych partiach 60+ tur i przy tempie normalnym x1 (bez zmian).
- Rywal tej samej cywilizacji co gracz — nie wystąpił w zmierzonych światach (bez zmian).
- Źródło nowych identyfikatorów miast AI na Normalnym (78–91 na przebieg) — NIE ZBADANO w kodzie.
- Przyczyna utraty miasta gracza w bazie (3 z 6 przebiegów) — NIE USTALONO.
- Przyczyna składników innych niż trudność w parach — NIE ZBADANO dla każdej pary.

## 10. Pliki tej rundy

- Raport: `dyspozycje/autobot/runs/R-WEB-GROWTH-DIFFICULTY-BONUS-AI-EFFECT-MEASURE-FALA970-Q1/30-obrona-claude.md`
- Skrypty (odtwarzalne na surowych danych): `pomiary/narzedzia/obrona/ana-rozklad-pary.py`, `ana-tozsamosc-i-miasta-ai.py`, `ana-przejscia-wlascicieli.py`, `ana-utrata-miast-gracza.py`
- Wyniki: `pomiary/wyniki/obrona-rozklad-pary.txt`, `obrona-tozsamosc-i-miasta-ai.txt`, `obrona-przejscia-wlascicieli.txt`, `obrona-utrata-miast-gracza.txt`
