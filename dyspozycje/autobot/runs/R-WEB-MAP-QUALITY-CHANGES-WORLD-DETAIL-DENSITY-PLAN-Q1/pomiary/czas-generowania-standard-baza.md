# Pomiar czasu generowania — baza 362210d60 (= origin/main 032cc1cc5 + wyłącznie plik raportu)

Zastępuje wcześniejszy pomiar (runda 1), którego liczb nie dało się odtworzyć: brak skryptu, brak surowego logu, nieznane genOpts i poziom maksimum (Evaluator, zarzut 2). Stare liczby (57 985 / 30 934 / 50 454 ms) są WYCOFANE.

## Warunki (odtwarzalne)

- Wywołanie: `generujSwiat(seed, 'standardowy', 'kontynenty', genOpts)`, Standardowy = 20160 heksów.
- genOpts = poziom MAKSYMALNY dla gęstości świata: `worldDensity: { relief: 'high', rivers: 'high', forest: 'high', desert: 'high' }` (zasada testowania właściciela 2026-11-26: maksimum, nie domyślne).
- Ziarna 1, 2, 3. Każdy wariant na każdym ziarnie w jednym przebiegu sekwencyjnym (`run.sh`), jeden proces naraz.
- Kod: kopia `gra/src` + `gra/data` z worktree na 362210d60, poza repo (scratchpad). Bez zmian w kodzie repo.
- Bundel: esbuild 0.28.2, `build.cjs` (generuje warianty kopii i entry).
- Maszyna: 4 rdzenie. Load average (1 min) w trakcie przebiegu: 7,5–9,4. Pomiar POD OBCIĄŻENIEM — czasy orientacyjne, rozrzut jednego wariantu między ziarnami sięga ±30%.

## Warianty

- `base` — kod bazowy (coastWidth = 2, jak w kodzie).
- `k1w3` — K1 „wysoka”: `thickenCoastAndSmoothInlets(..., 3)` zamiast 2 (generator.ts:432).
- `k1w1` — K1 „niska”: `thickenCoastAndSmoothInlets(..., 1)`.
- `k2b` — granica dolna K2: `removeInlandWaterPools` zwraca 0 (wyłączone usuwanie wód śródlądowych). To NIE jest projekt K2 (K2 nie ma progu; patrz raport 30-obrona-claude.md). Pomiar pokazuje tylko, ile zmienia sam krok, gdy go wyłączyć.

## Wyniki (surowe: `wyniki-json.jsonl`, pełne linie z fazami: `wyniki.jsonl`)

| wariant | ziarno 1 ms | ziarno 2 ms | ziarno 3 ms | średnia ms | vs base |
|---|---|---|---|---|---|
| base | 50 741 | 38 946 | 56 735 | 48 807 | — |
| k1w3 | 73 777 | 60 441 | 69 479 | 67 899 | +39% |
| k1w1 | 45 957 | 42 395 | 48 766 | 45 706 | −6% |
| k2b | 54 464 | 42 915 | 48 490 | 48 623 | −0,4% |

Fazy (średnia z 3 ziaren, ms):

| wariant | coast | riversMain | riversFill | relief |
|---|---|---|---|---|
| base | 420 | 9 198 | 24 974 | 3 744 |
| k1w3 | 591 | 9 794 | 43 447 | 3 577 |
| k1w1 | 413 | 9 460 | 22 244 | 4 013 |
| k2b | 396 | 9 890 | 24 955 | 3 488 |

Uwaga: faza `relief` nie powinna zależeć od szerokości wybrzeża, a waha się o ±15% między wariantami — to pokazuje rozrzut pomiaru pod obciążeniem.

Liczba heksów wodnych (średnia z 3 ziaren):

| wariant | Morze | Płytkie morze (Wybrzeże) | rzeki (riverPaths) |
|---|---|---|---|
| base | 4 799 | 9 314 | 715 |
| k1w3 | 3 772 (−21%) | 10 341 (+11%) | 718 |
| k1w1 | 6 323 (+32%) | 7 790 (−16%) | 683 |
| k2b | ~ jak base na ziarnie 2 (identyczna mapa); na ziarnach 1 i 3 zmienione | | 673 |

Liczba lądów (Łąka, Równina, Wzgórza, Góry, Pustynia, Polarny) praktycznie NIE zmienia się między wariantami K1 (różnice ≤ kilka heksów).

## Wnioski

1. Sam pas wybrzeża (faza `coast`) kosztuje ok. 0,2 s więcej przy 3 pierścieniach. Czas wzrostu (k1w3, średnio +19 s) siedzi w fazie `riversFill` (+18 s średnio): zmiana wybrzeża przesuwa ujścia i układ rzek, a rzeki są liczone później. To jest kaskada, nie koszt pierścienia.
2. Przy 1 pierścieniu czas jest w granicach szumu (−6%), ale generator wtedy łamie zapisany niezmiennik „min. 2 heksy wybrzeża” (gen-helpers.ts ok. l. 4981–4984).
3. Wynik K1 „wysoka” (+39% czasu) jest ponad szumem pomiaru tylko w kierunku wzrostu, ale przy n = 3 ziarnach i obciążeniu 8–9 nie podaje się go jako dokładnej wartości. Do decyzji o FALI potrzebny pomiar czysty (bez obciążenia) na ≥ 6 ziarnach z powtórkami.
4. K2 w obecnym kodzie nie ma regulatora: `removeInlandWaterPools` kasuje WSZYSTKIE zamknięte wody śródlądowe (gen-helpers.ts ok. l. 4287–4300). Na ziarnie 2 krok nie robi nic (mapa identyczna z bazą), na 1 i 3 zmienia mapę. Koszt czasu kroku jest pomijalny; konsekwencją jest zmiana mapy, nie czas.
5. K3 (drobne łąki/lasy/wzgórza) NIE jest mierzony: duplikuje istniejące suwaki `worldDensity.relief` i `worldDensity.forest` (generator.ts:344–346), które dispatch zakazuje dublować.

## NIE ZMIERZONO

- Czysty pomiar bez obciążenia (wymagany przed decyzją o FALI).
- Ziarna poza 1–3; typy pangea/ziemia/wyspy.
- Poziom K2 jako projekt (brak parametru do przełączenia).
- Wpływ na Worker (genWorker.ts) — czas w wątku Workera nie był mierzony osobno; `mapGenAsync.ts:95` i `genWorker.ts:34` wołają ten sam `generujSwiat`.

## Odtworzenie

1. Skopiować `gra/src`, `gra/data` z drzewa na 362210d60 do katalogu roboczego (`cp -r`).
2. `npm i esbuild@0.28.2` w katalogu roboczym.
3. `node build.cjs` (tworzy `bundles/` i kopie `var/`), potem `bash run.sh`.
4. Wyniki: linie `{...}` w `wyniki.jsonl`; fazy: linie `mapGen ms` w tym samym pliku.
