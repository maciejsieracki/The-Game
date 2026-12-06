# 30-obrona-claude.md — odpowiedź Operatora na zarzuty Evaluatora (c9542342)

Baza: `e08f1d5e4` (kod gra/ = 0d3b4cdf0). Raport: `10-operator-claude.md` (tabele (a)–(e)).

## Zarzut 1 — brak raportu 10-operator-claude.md (kryteria a, c, d, e)
**PRZYJMUJĘ, poprawione.** Raport jest w `runs/<ID>/10-operator-claude.md`: (a) tabela 34 reguł z plik:linia i skutkiem (§2), (c) luki z przyczynami i dowodami (§5), (d) 3 warianty z rozdziałem gra/inżynieria (§8), (e) jawna lista NIE ZMIERZONO (§7).

## Zarzut 2 — brak tabeli (b) per klasa × poziom × typ × ziarno; brak summary.md
**PRZYJMUJĘ, poprawione.** `summarize.cjs` uruchomiony i zacommitowany jako `pomiary/summary.md` (Tabela A/B/C, średnie po ziarnach). Dodatkowo `summary-by-seed.md` (255 wierszy: klasa × poziom × typ × rozmiar × ziarno, kandydat i main obok siebie) — to jest dokładnie kryterium (b).

## Zarzut 3 — niepełne pokrycie (brak Ziemi, większego rozmiaru, main tylko 4 mapy)
**PRZYJMUJĘ, poprawione częściowo.**
- Ziemia: dodana w Mały i Standardowy (3 poziomy × 3 ziarna) na obu wersjach.
- Duży: kontynenty i ziemia, ziarno 42, 3 poziomy na obu wersjach (12 map). Duży pangea/wyspy i ziarna 7/123 dla Dużo: **NIE ZMIERZONO** (czas i zakres; jawnie w §7).
- Main: 78 map (Mały 36, Standard 36, Duży 6) — nie 4.
- Pozostałe braki zapisane jako NIE ZMIERZONO (§7, pkt 1–3, 10).

## Zarzut 4 — surowe dane bez interpretacji; „Mały wyspy 42 Dużo: 53 masy, 20 bez rzeki”; „pangea 42 Dużo: 516 ścieżek, 52,1 s vs 63 ścieżki, 23,9 s”
**PRZYJMUJĘ, z korektą danych.**
- Interpretacja: §3–§5 raportu.
- Liczby: pangea 42 Dużo — **516 ścieżek potwierdzone** (kandydat), czas 54,9 s przy loadavg 2,28 (main: 63 ścieżki, 24,4 s przy 1,17).
- Wyspy 42 Dużo: **zarzut był częściowo artefaktem metody** — w r1 przypisanie po `p[0]` dawało 38 „sierot” i 20 mas bez rzeki. Z tymi samymi 472 ścieżkami przypisanie po pierwszym heksie lądu daje 0 sierot i **11** mas bez rzeki (dowód: `git show e08f1d5e4:…/out/Ma-y_wyspy_42_Du-o.json` — `orphanPaths: 38`, `noRiver: 20`; nowy plik `out/Ma-y_wyspy_42_Du-o.json` — `orphanPaths: 0`). Dlatego w raporcie gap ≤8 jest opisany na poziomie klasy, a nie pojedynczej mapy.
- Interpretacja luk z przyczynami (§5.1–5.5) jest w raporcie; mechanizmy wnioskowane z kodu oznaczone jako takie.

## Zarzut 5 — niepowtarzalność: WT na sztywno (…-7be-1), brak SHA checkoutu; orphanPaths>0 bez wyjaśnienia metody
**PRZYJMUJĘ, poprawione; dodatkowo sprawdzone.**
- Ścieżka roboczej kopii: `git rev-parse --show-toplevel` (nie `…-7be-1`); `MEAS_ROOT` tylko dla rozpakowanego `main` (git archive 64c151a51).
- Każdy JSON zawiera `git` (SHA HEAD lub SHA main), `graTree`, `load` (nproc, loadAvg przed/po).
- Metoda przypisania sierot: masa = masa pierwszego heksu lądu wzdłuż ścieżki; sierota = ścieżka bez heksu lądu. Wyjaśnione w §1 i w kodzie. Wynik: 0 sierot w 156 plikach.
- Powtarzalność (dowód): ta sama mapa (Mały wyspy 42 Dużo) uruchomiona dwukrotnie: 472 ścieżki, 53 masy, 2395 heksów lądu — identycznie (`det-a`, `det-b`).
- Zastrzeżenie: wersja r1 nie była powtarzalna w sensie metody (p[0]), nie w sensie generatora.

## Zarzut 6 — brak zapisu obciążenia (load) przy pomiarach czasu
**PRZYJMUJĘ, poprawione; wniosek o czasie ostrożny.**
- `load.loadAvg1Before/After` i `nproc` zapisane w każdym JSON.
- Obciążenie różniło się między stronami: kandydat ~1,4–2,5; main ~1,0–1,2. Dlatego czasu nie porównuję rzetelnie — §6 raportu mówi wprost, że „kandydat 2–3× wolniejszy” dotyczy tylko pangei, a dla kontynentów i wysp wynik jest niejednoznaczny (main Standard kontynenty Dużo 143 s przy niższym loadzie vs kandydat 80 s).

## Dodatkowe zmiany wynikające z sesji r2 (nie w zarzutach)
- Wykryte: dowiązanie `gra/node_modules` do cudzego worktree (wf_faf1e6ea-da8-1) zniknęło w trakcie → 36 map main padło. Ponowione z esbuild 0.28.2 (wersja z `gra/package-lock.json`) zainstalowanym w katalogu roboczym poza repo; pomiary ponowione tym samym kodem.
- Symlink `gra/node_modules` w tym worktree (wiszący) usunięty po zakończeniu pomiarów; nie jest częścią commita.

## Sprawdzenie allowlisty
- `git diff --stat 0d3b4cdf0 HEAD -- gra tools`: pusto (żadnej zmiany kodu gry/narzędzi).
- Wszystkie zmiany commitowane tylko w `dyspozycje/autobot/runs/R-WEB-MAP-RIVER-MAX-PER-LEVEL-EVERY-LAND-RULES-REANALYSIS-Q1/**` (ścieżki podane wprost, nie `-A`).
- Nie uruchamiałem `npm run build/dev`, nie robiłem deployu, pusha ani zmian w WERSJE.md.
- Bramki kodu (tsc/5 bramek) nie dotyczą: brak zmian kodu (wymóg dispatchu).

## Rozliczenie zarzutów
| nr | decyzja | dowód |
|---|---|---|
| 1 | PRZYJĘTY, poprawiony | 10-operator-claude.md (§2, §5, §8, §7) |
| 2 | PRZYJĘTY, poprawiony | summary.md, summary-by-seed.md |
| 3 | PRZYJĘTY częściowo; braki jawnie NIE ZMIERZONO | out/ 78, out-main/ 78, §7 |
| 4 | PRZYJĘTY z korektą | §5.3 (sieroty v1), 516 ścieżek potwierdzone |
| 5 | PRZYJĘTY, poprawiony; powtarzalność sprawdzona | det-a/det-b = 472/472 |
| 6 | PRZYJĘTY, poprawiony; wniosek o czasie ostrożny | load w JSON, §6 |

RUNDY: 2/5.
NASTĘPNY KROK: Evaluator — re-review r2 (zakres: 10-operator-claude.md, 30-obrona-claude.md, summary*.md); orkiestrator — decyzja o zleceniu pomiaru kontrolnego (mutacja R07/R15) przed pytaniem ABC.
DEPLOY/PUSH: NIE WYKONANO
