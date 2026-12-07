# R-WEB-GROWTH-PACE-PLAYER-VS-AI-DEVELOPMENT-MEASURE-Q1 — Final Control (Claude, Sonnet)

STATUS: FAIL
DOMAIN: GAME (pomiar; zero zmian w kodzie gry)
TEMAT: R-WEB-GROWTH-PACE-PLAYER-VS-AI-DEVELOPMENT-MEASURE-Q1
GOAL: ustalić pomiarem, czy samo tempo wzrostu ludności (Normalny) tłumaczy wolniejszy rozwój gracza względem AI.
ZMIERZONO/WERYFIKACJA: kandydat 973664889b3be5d53e3e89ca4a09b9aa8ce35f92; baza 032cc1cc5084c91d902ad5e943fb74f57e6dbb18 jest jego przodkiem (merge-base --is-ancestor: tak). Diff względem bazy = 19 plików, WSZYSTKIE pod runs/<ID>/** (allowlista OK; zero zmian gra/src, gra/data, testów, WERSJE.md, rust-port). Kod identyczny z bazą, więc tsc i 5 bramek referencyjnych nie mają czego wykryć — NIE URUCHAMIANO (uzasadnienie: diff docs-only).
Weryfikacja tabeli: wszystkie 12 JSON (gunzip z out/) przepuszczone przez analyze.py z podmienioną ścieżką; wynik odtwarza tabela.md wiersz po wierszu dla sekcji per-ziarno (zgodne). Różnice formalne: analyze.py ma na sztywno ścieżkę scratchpada Operatora i zapisuje tabelę poza repo (nieodtwarzalne bez podmiany ścieżki) — uwaga nieblokująca. Przebiegi: 11 DONE po 40 tur, 1 przerwany T21 (wolny/4242), jawnie oznaczony.

## Ocena zarzutów Evaluatora (bez etykiet ról)
1. Brak tabeli per ziarno/tura — ODDALONY (naprawione: tabela.md zgodna z danymi). Ale tabela NIE zawiera Pracy ani badań (kolumny wymagane przez kryterium binarne) — to wraca jako zarzut 2.
2. Rozkład przyczyn z liczbami — UZNANY w większości: zmierzono tylko miasta/ludność/wzrost%/ułamek/nakarmienie; Praca, badania, irygacja NIE ZMIERZONO. Kryterium binarne wymaga metryk Praca/badania w tabeli lub jawnego NIE ZMIERZONO per ziarno — jest tylko ogólne NIE ZMIERZONO; sam wniosek „nie tłumaczy” jest wniosek trywialny (kod: mnożnik tempa identyczny dla wszystkich, population-growth-tempo.ts) i pomiar go tylko potwierdza.
3. BLOCK zamiast pracy — ODDALONY jako naprawiony w r2.
4. Niewykorzystane poprzednie pomiary — UZNANY, nieblokujący.
5. Kandydat latentny z kodu — UZNANY, nieblokujący.

## Przyczyny FAIL (NAPRAW)
A. Odchylenie od zadania, istotne dla wniosku: pomiar wykonano przy trudności `hard` (run.cjs:54, :80), podczas gdy GOAL mówi o trudności Normalnej. W `getPopulationGrowthDifficultyMultiplier` (gra/src/game/difficulty-cost.ts:107-113) przy Hard gracz ma próg wzrostu x2, a AI x0,5 (4-krotna asymetria). Operator sam cytuje ten kod, ale nie łączy go z zmierzoną różnicą „wzrost % gracza spada szybciej niż AI po T5”. Ta różnica jest więc w dużej mierze skutkiem trudności Hard, nie tempa i nie „nieznanej przyczyny”; pomiar NIE odpowiada na pytanie przy Normalnym, o które zapytano (przy Normalnym mnożnik trudności = 1 po obu stronach). Wniosek „0% udziału tempa” jest prawdziwy, ale niepełny i wprowadza w błąd co do reszty różnicy. Interpretacja „maksimum wg ZASADY” jest niejednoznaczna dla trudności (pytanie dotyczyło Normalnego) — wymaga pomiaru Normalny (zgodnie z GOAL) obok Hard.
B. Porównanie „1 miasto gracza vs średnia 54–150 miast AI” zmieszało wszystkich właścicieli ≠0 (miasta-państwa, barbarzyńcy, cywilizacje AI); bez rozbicia na typ właściciela liczba miast nie mówi nic o „rozwoju AI vs gracza”. Brak rozbicia AI-cywilizacje vs miasta-państwa.
C. Brak Pracy/produkcji, badań, irygacji, Administratora (przyznane przez Obronę) — kryterium binarne niespełnione; NIE ZMIERZONO bez próby rozszerzenia zrzutu (np. pola miasta w __growthAudit.dump) w kopii harnessu.
D. 5 z 11 przebiegów kończy się utratą jedynego miasta gracza T25–T35 (dane po tej turze bezwartościowe jako porównanie gracz vs AI); przyczyna niezmierzona.

## Co jest OK
Allowlista, zgodność tabeli z danymi, uczciwe oznaczenia NIE ZMIERZONO, mnożnik tempa skaluje gracza i AI tak samo (T1: 6,0/12,0/18,0 vs 6,3/12,6/18,8) — to jest rzetelnie zmierzone i wystarcza do odpowiedzi na wąskie pytanie „czy samo tempo (mnożnik) tworzy różnicę”: NIE. Ten wynik może być zachowany do raportu.

## BLOKADY / NAPRAW w kolejnej rundzie (ten sam ID)
1. Powtórzyć macierz przy trudności Normalnej (GOAL), 4 ziarna x 40 tur, tempo Normalny (oraz Hard jako kontrola), zebrać gracza vs AI-cywilizacje (bez miast-państw/barbarzyńców).
2. Dodać do zrzutu pola Praca/badania/irygacja (kopia harnessu, bez zmian gra/src).
3. Rozstrzygnąć, ile różnicy „wzrost %” pochodzi z trudności (mnożnik 2 vs 0,5 przy Hard), a ile z reszty.
4. Zapis analyze.py z parametrem ścieżki.

## UWAGI-DLA-ORKIESTRATORA
- Sprawdzić powiązanie z GROWTHAI (Q95): asymetria trudności wzrostu gracz/AI przy Hard jest tym samym mechanizmem.
- Kandydat BŁĘDU GRY (blokada końca tury przez skarbiec T17–T21 przy niskim koszcie jednostek w harnessie) — artefakt harnessu (nie rozwiązuje jednostek) do potwierdzenia.

RUNDY: 2/5 (FC po Evaluatorze i obronie).
NASTĘPNY KROK: Operator r3 (Haiku) wg NAPRAW 1–4, potem Evaluator, FC.
DEPLOY/PUSH: NIE WYKONANO
