# Final Control r1 — R-WEB-GRAFIKA-BRAZ-20261230-INT1046

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-INT1046
GOAL: po scaleniu G4 + G8 + G9 wszystkie jednostki budują swoje najnowsze modele; żadna zmiana grupy nie ginie, brak martwych importów i haków, FALA 1045 bez regresji.
ZMIANY/COMMIT: oceniony stan `0799a683fcd0eb1ef123d2e65e0cb082c4cd4239` (gałąź `claude-wip/braz-int1046`). Final Control nie zmieniał kodu i nie commitował; dodał tylko ten raport (niezacommitowany).
TESTY: tabela niżej.
BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO.

## Zarzuty

Na wejściu nie było zarzutów ani odpowiedzi, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: nie dotyczy). Weryfikacja własna nie dała ustaleń wymagających poprawki przed integracją.

## Kryteria końca (pomiar na 0799a683f, świeży worktree)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| Scalone G4, G8, G9 | `git merge-base --is-ancestor` dla bc690481e, 61d1e90ac, c2d443811, 07f8a40c5: wszystkie przodkami HEAD; `refs/keep/*-fc` = te same SHA; merge-base HEAD z origin/main = 07f8a40c5 (= origin/main); trzy merge commity `--no-ff` | spełnione |
| Allowlista | `git diff --name-only 07f8a40c5 HEAD`: poza `dyspozycje/`, `gra/src/render/`, `gra/tools/` tylko `gra/src/battle/battleScene.ts`, identyczny z czubkiem G4 (wchodzi merge commitem). Ręczne rozwiązania (`git merge-tree` kontra commit): tylko `units.ts` i `jednostki-p57-wlocznie-machiny.ts`, oba w konflikcie. Commit 5cb3d41a9 zmienia jeden test, na polecenie dispatchu | spełnione |
| Żadna zmiana grupy nie ginie | Wszystkie pliki G4/G8/G9 bajtowo identyczne z czubkami grup, poza `units.ts`, p57 (scalane) i testem celtów (próg). Linie dodane w `units.ts`: G4 66, G8 22, G9 7, brakujących 0; dodatki G5–G7 z main: brakujących 0 | spełnione |
| Brak markerów konfliktu, `diff --check` | `git grep` markerów w `gra/src`, `gra/tools`: brak; `git diff --check 07f8a40c5 HEAD -- gra`: rc 0 | spełnione |
| Brak martwych importów i haków | `tsc --noUnusedLocals`, `src/render` scalone kontra baza, G4, G8, G9: nie ma ostrzeżenia, którego nie miałby któryś rodzic (`COLOR_GOLD` w units.ts i `LINEN_DK` pochodzą z G4). Wszystkie 4 wywołania w battleScene przekazują `'bitwa'` | spełnione |
| `tsc --noEmit` exit 0 | `npx tsc --noEmit` w `gra/`: exit 0 | spełnione |
| Testy z gra/tools nie gorsze niż na rodzicach | sekcja „Testy” | spełnione |
| Routing: model = model grupy, która go zmieniła, reszta = baza | własny harness, sekcja „Routing” | spełnione |
| Zrzut zestawienia w `zrzuty/` | obejrzane `zestawienie-scalone.png` (12 modeli G4/G8/G9) i `bitwa-orientacja.png` (konnica i rydwany w bitwie) | spełnione |
| Przywrócenie progu dKapM w H19 | diff: `dKapM >= PROG_PARA` (0.558) jak przed G4; H19 PASS na scalonym | spełnione |
| Bez push/deploy, bez buildu w repo | zdalna `rust-port-wip/claude-braz-int1046-wip` stoi na 814ded69b (dispatch); origin/main = 07f8a40c5; w diffie brak artefaktów buildu i `WERSJE.md` | spełnione |

Nie da się zmierzyć ze stanu repo: czy w trakcie pracy nie użyto `git add -A` ani `npm run build/dev` w `gra/`. W diffie nie ma śladów takich plików.

## Routing

Zbudowane osobno: scalone, baza 07f8a40c5, czubki G4/G8/G9 i ich merge-base (e420cfe8 dla G4, a7150ee5 dla G8 i G9). Sygnatura: pozycje wierzchołków w świecie, indeksy, atrybuty, materiały, userData. Zakres: 75 jednostek z units.json, nazwy PL i EN, widoki `mapa` i `bitwa`, kategoria własna i wszystkie 15, do tego warianty ogólne i 232 rdzenie nazw z dispatchera. 11790 kluczy na drzewo, 0 wyjątków.

- scalone = baza: 9982; = G4: 928; = G8: 600; = G9: 278; kluczy zmienionych przez dwie grupy naraz: 0.
- Niezgodne 2 klucze: `Harappan Gate Guard` z kategorią `galera` (mapa i bitwa). Kombinacja sztuczna (jednostka ma Typ Spearman). Scalone = baza: dispatch G7 po nazwie ma pierwszeństwo nad bryłą kategorii, którą zmienia G9. W kategorii własnej zgodne. Nie jest to wada.
- Obrót korzenia: 300 budów (PL i EN, mapa i bitwa), 0 z `rotation.y != 0`.
- `buildBatteringRam` z p57 (poza dispatchem gry): identyczny z bazą (40 meshy, ten sam skrót).

## Testy

Scalone kontra baza i czubki grup (tam, gdzie test istnieje):

- rc=0 na scalonym: braz-g5/g8/g9-modele, braz-rydwan-reach, braz-rydwany-orientacja, memory-growth-merge-index, memory-static-material-pool-pixel, memory-static-model-pool-pixel, memory-unit-static-merge, small-part-lod, unit-info-card-contract, entity-card-contract, siege-tower-breach-everywhere, battle-siege-nearby-units-join.
- battle-siege-machines-walls i machines-walls-mutation: w biegu równoległym rc=1 (timeouty strony, scalone i baza), powtórzone pojedynczo rc=0 na obu.
- Testy z argumentami (dist zbudowany przez `vite build --outDir` poza repo, scalone i baza): memory-static-geometry-pool 18/0 na obu; memory-datauri-duplicates PASS (14) na obu; memory-datauri-menu-pixel 3/0; memory-growth-improvement-cpu-release 20/0 na obu; memory-growth-visual-parity 4/0.
- memory-static-ascii-bundle: nie nadaje się do porównania baza–scalone. Baza–baza daje 16 OK / 2 FAIL (S0, S1b), baza–scalone 15 OK / 3 FAIL; trzeci to S4, który wymaga identycznej treści obu buildów.
- battle-siege-archers-advance-when-infantry-frozen: rc=1 na scalonym i na bazie z tą samą asercją (preset seed=1: oczekiwany remis po 150 rundach, wygrywa atakujący). Ta sama asercja na G8 i G9; G4 padł na timeoucie. Liczby rund w seedach machinowych różnią się także między drzewami o tej samej logice walki (G8 i G9), więc nie są dowodem wpływu scalenia.
- G8 memory-unit-static-merge: timeout 900 s przy obciążonej maszynie (na scalonym przeszedł).
- Dotknięte testy real-render: celtowie 81/1 (0e), katapulta 20/2 (H13, M2), słowianie-zulusi 74/1 (0a); liczby i identyfikatory błędów jak na bazie.

Nie mierzone, bo to narzędzia pomiarowe bez werdyktu: heapsnap-summary, rootcause-q1-measure, unit-merge-prototype, unit-merge-upper-bound, game-frame, game-measure, merge-heap. Bez testów w przeglądarce całej gry i bez natywnej aplikacji Tauri.

## Uwagi (nie blokują integracji)

1. `battle-siege-archers-advance-when-infantry-frozen` jest czerwony już na main 07f8a40c5. Kandydat na osobny temat R-WEB.
2. Czerwone na bazie także: celtowie (0e), katapulta (H13), słowianie (0a). Do tego samego porządkowania.
3. `jednostki-p57-wlocznie-machiny.ts` po scaleniu importują już tylko skrypty podglądu w `gra/tools` (nagłówek pliku to opisuje).
4. Nieużywane stałe z G4 (`COLOR_GOLD`, `LINEN_DK`): kosmetyka.
