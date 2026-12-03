# Odczyt FALI 950 przed etapem 9 — 3 grudnia 2026

**Zakres:** tylko koordynacja Rust/Tauri. Odczyt bez uruchamiania Cargo, bez ponownego dispatchu W9 B lub #422, bez integracji i bez publikacji.

## Potwierdzone refs

| Ref | SHA |
|---|---|
| `main` | `0cdf93d0f0d5e9495ad39152ad150ab79c100ff4` |
| `codex/rust-port-queue` | `6f7e324fe296912d71951442c7c5ea5cf9a4ba1a` |
| `codex/civ-goal-11-autobot` | `28decbfa8166675511eb22f95835e70548b99e18` |
| `rust-port/parity-v2` | `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70` |
| `codex/taurus-ci-gates-preflight-20261202` przed tym zapisem | `c2e480772141902c1bae7a80f4f3d6c66c0ad96d` |

Filtry Actions `queued`, `in_progress`, `requested`, `waiting` i `pending` zwróciły po 0 wykonań. W aktywnej sesji nie było innego żywego wykonawcy. Nie znaleziono zdalnego commita `5e13622a`, gałęzi W9 B ani świeższego wyniku W9 B. Zdalnie zachowane są dispatch `6e5f7cd6`, kontrakt/czerwony Start `cb786c97` oraz wpis kolejki `6f7e324f` o częściowym wyniku 16/16; klient, rollback, restore i pełne bramki pozostają otwarte. Jedyny slot 3D nadal należy do W9 B.

## Delta `main`

Porównanie `a063997827f7bed2082529a408fa369f571c8442...0cdf93d0f0d5e9495ad39152ad150ab79c100ff4`:

- 14 commitów do przodu, 0 do tyłu, 29 zmienionych ścieżek;
- 0 zmian w `rust-port/**`;
- 0 zmian w `src-tauri/**`;
- zmiana runtime WEB dotyczy progu wojny wymuszonej Kamienia 40→60 i jej opisu/wpięcia w:
  - `gra/data/war-rules-params.json`,
  - `gra/src/game/forced-war-stone.ts`,
  - `gra/src/main.ts`;
- pozostała delta to testy WEB, raporty i publikacja ROBOCZA FALA 950.

## Wpływ na cztery zakresy Taurus

| Zakres | Werdykt po FALI 950 |
|---|---|
| #417A r2 `ab7071b61` | Historyczna bramka 8/11 pozostaje ważna na swoim SHA. Pin `07d2fbd72` nie został zmieniony. Brak awansu; etap 9 nadal wymaga złożonego drzewa i pełnej regresji na aktualnej podstawie. |
| #417A r3/r4 `c77fe18d` | Historyczna bramka 8/11 pozostaje ważna na swoim SHA. Brak bezpośredniego nakładania ścieżek z FALĄ 950. Brak awansu. |
| #422 frozen `045f50af` | Natywne Z1 pozostaje PASS wyłącznie dla zamrożonego kandydata: run [46946936220](https://github.com/maciejsieracki/The-Game/actions/runs/46946936220), Windows/WebView2, realny `engine_command`. FALA 950 nie zmienia frontendu Tauri ani engine. Po W9 B nadal obowiązkowe są pełne bramki i ponowne natywne Z1 na złożonym headzie. |
| DYSTANS-PĘTLA `a4087f332` | Historyczna bramka 8/11 PASS-WITH-NOTES pozostaje ważna na swoim SHA/pinie. `war-rules-params.json` występuje tranzytywnie w grafie WEB, ale generator DYSTANS wywołuje bezpośrednio `resolveCombat` i `fieldPower`, bez kroku tury lub deklaracji wojny. Nie wykazano wpływu progu 40→60 na wynik. Regeneracja F950 byłaby osobnym dowodem dla nowego headu, nie automatycznym unieważnieniem starej bramki. |

## Kontrola końcowa

Niezależna kontrola: **PASS dla zapisu stanu, BLOCK dla awansu**.

- Preflight międzyplatformowy pozostaje zamknięty PASS na runie 821 i kandydacie `e324ea45`; dokumentacyjne zamknięcie to `c2e48077`.
- FALA 950 nie otwiera ponownie defektu infrastruktury CI, ale nie jest objęta bramką złożonego kandydata etapów 9–11.
- Nie wykonano porównania pięciu nakładających się ścieżek W9 B z #422, ponieważ zdalny kandydat W9 B nie został potwierdzony.
- W tej rozmowie oraz w sprawdzonych Goalach/PRZEBIEGU nie ma ECHO dla `R-RUSTPORT-P7-410-TAURI-Z1-INFRA-Q1`. Natywne Z1 #422 nie jest ECHO dla pytania #410. Pytanie nie blokuje niniejszego odczytu ani innych odblokowanych prac.
- Brak zgody na integrację, publikację, produkcyjne wydanie lub pakowanie P11.


## Dodatkowy odczyt `main d6752ee5` — 3 grudnia 2026

Po powyższym raporcie `main` przesunął się z `0cdf93d0f0d5e9495ad39152ad150ab79c100ff4` do `d6752ee5cb59b3f9742c5d161e695f50378ca169` jednym commitem: [Integrate verified #241 manual save evidence](https://github.com/maciejsieracki/The-Game/commit/d6752ee5cb59b3f9742c5d161e695f50378ca169).

Niezależna kontrola: **PASS, bez zmiany werdyktu Taurus**.

- 16 ścieżek, wszystkie w `dyspozycje/**`;
- 0 zmian w `rust-port/**`, `src-tauri/**` i `gra/**`;
- zmiana obejmuje wyłącznie rejestr oraz raporty, obrazy, JSON i odtwarzacz dowodu ręcznego odzyskania zapisu #241;
- blob readbacku FALI 950 jest identyczny przed i po tym commicie (`ff988decccf05815b0504ed14ca330c1680d071b`);
- bramki #417A r2/r3-r4, #422 i DYSTANS zachowują poprzedni status na swoich SHA; żadna nie awansuje;
- stan W9 B bez zmiany: brak zdalnego `5e13622a`, klient/rollback/restore/pełne bramki otwarte, slot 3D nadal zarezerwowany.


## Odczyt FALI 951–952 na `main 10824634` — 3 grudnia 2026

Po `d6752ee5` opublikowano dwa kolejne przyrosty WEB:

1. `d6752ee5..554a62e4` — 9 commitów, 29 ścieżek. Runtime dodaje per fotel człowieka opcję Auto-Żywienia „Korzystaj z zapasów” w:
   - `gra/src/game/empire-food.ts`,
   - `gra/src/main.ts`,
   - `gra/src/ui/empireDetailPanel.ts`.
   Zmiana jest domyślnie wyłączona, zapisywana w metadanych i może wpływać na przepływ racje → głód armii → statystyki wejściowe walki.
2. `554a62e4..108246343613a9e4519b89226d21f4dd3304b286` — 9 commitów, 20 ścieżek. Runtime zmienia wyłącznie CSS WEB:
   - przewijanie karty eliminacji w `gra/src/ui/civElimNotice.ts`,
   - menu pauzy nad oknem przedbitewnym w `gra/src/ui/gamePauseMenu.ts`.

W obu przyrostach:

- 0 zmian w `rust-port/**`, `src-tauri/**` i `gra/data/**`;
- #417A r2 `ab7071b61`, #417A r3/r4 `c77fe18d`, #422 frozen `045f50af` i DYSTANS `a4087f332` zachowują historyczne wyniki wyłącznie na swoich SHA;
- nie ma podstaw do awansu ponad 8/11;
- etap 9 nadal wymaga pełnej regresji złożonego headu;
- #422 nadal wymaga porównania pięciu wspólnych ścieżek po potwierdzonym W9 B, pełnych bramek i nowego natywnego Z1;
- W9 B nadal ma jedyny slot 3D; brak zdalnego `5e13622a`, klient/rollback/restore/pełne bramki otwarte.

Dla DYSTANS izolowany generator wywołuje bezpośrednio `resolveCombat` i `fieldPower`, podstawiając własne statystyki i RNG. Jego źródła, generator, dane i wektory nie zmieniły się. FALA 951 tworzy jednak nową zależność pośrednią pełnej rozgrywki przez racje i głód armii; świeża kwalifikacja wymaga regeneracji/porównania wektorów oraz pełnej regresji złożonego drzewa.

### Niespójność integralności ROBOCZA

`dyspozycje/WERSJE.md` rejestruje:

- FALĘ 951: `2c1a7b7a`,
- FALĘ 952: `7df04f0c`.

Na `main 10824634` pliki `START.html`, `sourceSnapshot` oraz pola `bundle*` odpowiadają najnowszemu bundlowi, ale top-level `gra-robocza/ROBOCZA-MANIFEST.json` nadal zachowuje dane FALI 950:

- `wave` i `releaseState`,
- `source` oraz `publishPlan.sourceCommit` = `0e7b6400...`,
- `releaseScope` i `buildStamp`,
- `sizeBytes` i `sha256`, sprzeczne z nowymi `bundleBytes` i `bundleSha256`.

Niezależna kontrola: **PASS dla statycznego odczytu, BLOCK dla awansu Taurus i BLOCK dla potwierdzenia integralności publikacji FALI 952**. Niespójność manifestu nie unieważnia historycznych bramek Taurus i nie dowodzi awarii bundla, ale uniemożliwia użycie manifestu jako jednoznacznego dowodu pochodzenia aktualnej publikacji. Nie poprawiano manifestu — zakres WEB i publikacja wymagają odrębnej autoryzacji.

Odczyt bez testów, Cargo, integracji, ponownego dispatchu i publikacji.


## Odczyt FALI 953 na `main 4aadd3f0` — 3 grudnia 2026

Przyrost `10824634..4aadd3f019be81610f315391e6a8477006969167` obejmuje 9 commitów i 14 ścieżek. Runtime WEB zmienia wyłącznie:

- `gra/src/ui/victoryScreen.ts` — przycisk „Wróć na mapę” na ekranie porażki;
- `gra/src/main.ts` — callback zamykający ekran porażki bez zdejmowania `gameOver` oraz jaśniejszy komunikat po próbie zakończenia tury.

Mapa i menu stają się dostępne po porażce, ale blokada kolejnych tur pozostaje aktywna. Brak zmian w `rust-port/**`, `src-tauri/**` i `gra/data/**`.

Niezależny Evaluator i Final Control: **PASS dla statycznego odczytu, BLOCK dla awansu Taurus**.

- #417A r2/r3-r4, #422 frozen i DYSTANS zachowują historyczne wyniki na swoich SHA;
- delta FALI 953 nie dodaje nowej zależności mechanicznej dla czterech zakresów;
- pozostaje zależność pośrednia DYSTANS wprowadzona w FALI 951 przez racje, głód armii i statystyki walki;
- etap 9 nadal wymaga pełnej regresji złożonego headu;
- #422 nadal wymaga pełnych bramek i nowego natywnego Z1 po W9 B.

`dyspozycje/WERSJE.md` rejestruje FALĘ 953 `32c69d5f`. Niespójność `ROBOCZA-MANIFEST.json` utrzymuje się już przez trzecią publikację: `sourceSnapshot` i `bundle*` są nowe, ale `wave`, `releaseState`, `source`, `publishPlan`, `releaseScope`, `buildStamp`, `sizeBytes` i `sha256` nadal wskazują FALĘ 950. Potwierdzenie integralności FALI 953 pozostaje **BLOCK** do uzgodnienia metadanych i odczytu zwrotnego artefaktu.

Odczyt bez testów, Cargo, integracji, ponownego dispatchu i publikacji.


## Odczyt FALI 954 na `main 269a985d` — 3 grudnia 2026

Przyrost `4aadd3f0..269a985da36e88231d90d223afe563d06bd4cc0c` obejmuje 5 commitów i 9 ścieżek. Jedyna zmiana produkcyjna to 7 dodanych i 2 usunięte linie w `gra/src/main.ts`:

- `ownerDeclareWarOn` sprawdza teraz limit wojen naturalnych AI również przy `force=true`;
- gdy limit blokuje wymuszoną deklarację po zdobyciu chronionego zbuntowanego miasta, zdobycie pozostaje skuteczne, wojna nie wybucha, a `peaceUntilTurn` nie jest czyszczone;
- gracz oraz deklaracja dopuszczona przez limit zachowują dotychczasowe zachowanie.

Brak zmian w `rust-port/**`, `src-tauri/**` i `gra/data/**`.

Niezależny Evaluator i Final Control: **PASS dla statycznego odczytu, BLOCK dla awansu Taurus**.

- #417A r2/r3-r4, #422 frozen i DYSTANS zachowują historyczne wyniki na swoich SHA;
- generatory, przypięte źródła, formuły i wektory są poza deltą;
- pełna regresja etapu 9 musi uwzględnić przejęcie chronionego miasta z limitem i bez limitu, zachowanie karencji, udział gracza oraz niezmierzone w FC scenariusze wojny epoki i pełnej ochrony rebelii;
- #422 nadal wymaga pełnych bramek i nowego natywnego Z1 po W9 B.

`dyspozycje/WERSJE.md` rejestruje FALĘ 954 `67c9d856`. Niespójność `ROBOCZA-MANIFEST.json` utrzymuje się już przez czwartą publikację: `sourceSnapshot` i `bundle*` są aktualne, lecz top-level `wave`, `releaseState`, `source`, `publishPlan`, `releaseScope`, `buildStamp`, `sizeBytes` i `sha256` nadal wskazują FALĘ 950. Potwierdzenie integralności FALI 954 pozostaje **BLOCK** do uzgodnienia metadanych i odczytu zwrotnego artefaktu.

Odczyt bez testów, Cargo, integracji, ponownego dispatchu i publikacji.


## Odczyt FALI 955–957 na `main 997c3d64` — 3 grudnia 2026

Przyrost `269a985d..997c3d643d5af44d75e1057dfd94e9a150154774` obejmuje 14 commitów i 36 ścieżek. Pięć zmienionych plików produkcyjnych to:

- `gra/src/main.ts`,
- `gra/src/ui/preBattle.ts`,
- `gra/src/game/population-growth-v85.ts`,
- `gra/src/game/generals.ts`,
- `gra/src/ui/cityPanel.ts`.

Brak zmian w `rust-port/**`, `src-tauri/**` i `gra/data/**`.

### Zakres fal

- **FALA 955 `a07d531e`** — zapis jest blokowany, gdy atak AI oczekuje w oknie przedbitewnym: przycisk, menu, Ctrl+S i autozapis. Po rozstrzygnięciu bitwy zapis wraca. Format zapisu bez zmian.
- **FALA 956 `9692c9a3`** — miasta-państwa o kluczu cywilizacji zgodnym z fotelem gracza liczą wzrost i limit populacji jak cywilizacja neutralna, bez premii gracza. Podglądy ekonomii i prognoza AI pozostają rozbieżne i są osobnym długiem.
- **FALA 957 `0733c8b9`** — komunikaty i stan przycisku rekrutacji generała przy pełnym stosie; reguły zakupu, spawnu i kryterium ręcznego sterowania w przedbitwie bez zmian.

Niezależny Evaluator i Final Control: **PASS dla statycznego odczytu, BLOCK dla awansu Taurus**.

- #417A i #422 wymagają w regresji: atak AI, własną przedbitwę i oblężenie, blokadę zapisu podczas oczekiwania, wznowienie tury, zapis/odczyt po bitwie oraz przypadki bez generała, z generałem i z generałem czekającym na miejsce;
- DYSTANS zachowuje izolowane formuły i wektory, lecz pełna regresja musi porównać rzeczywiste tury po zmianie wzrostu miast-państw, bilansu żywności, głodu armii i statystyk wejściowych walki;
- #417A r2/r3-r4, #422 frozen i DYSTANS zachowują historyczne wyniki wyłącznie na swoich SHA;
- etap 9 nadal wymaga pełnej regresji złożonego headu;
- #422 nadal wymaga pełnych bramek i nowego natywnego Z1 po W9 B.

`ROBOCZA-MANIFEST.json` pozostaje niespójny już przez fale 951–957. Dla FALI 957 `sourceSnapshot` i `bundle*` są aktualne, lecz top-level `wave`, `releaseState`, `source`, `publishPlan`, `releaseScope`, `buildStamp`, `sizeBytes` i `sha256` nadal wskazują FALĘ 950. Potwierdzenie integralności FALI 957 pozostaje **BLOCK** do uzgodnienia metadanych i odczytu zwrotnego artefaktu.

Odczyt bez testów, Cargo, integracji, ponownego dispatchu i publikacji.
