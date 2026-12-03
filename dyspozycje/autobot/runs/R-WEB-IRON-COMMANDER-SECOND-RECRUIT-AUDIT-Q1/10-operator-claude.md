# 10-operator-claude — R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1 (runda 1/5, Operator)

STATUS: PASS-WITH-NOTES (diagnostyka na żywej grze wykonana; przypadek właściciela: NIE_ODTWORZONO)
DOMAIN: GAME (diagnostyka, bez zmian kodu gry)
TEMAT: R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1
GOAL: odtworzyć w żywej grze zgłoszenie „w epoce Żelaza nie da się zwerbować drugiego generała (limit 3)” i rozstrzygnąć: błąd gry czy NIE_ODTWORZONO.
BAZA: d6752ee5c (origin/main, FALA 950). Kod gry nietknięty (allowlista: tylko gra/tools/iron-commander-second-recruit-live-audit.cjs i runs/…/).

## Wynik (binarnie)

Przypadek właściciela: **NIE_ODTWORZONO**. Żaden zmierzony wariant nie blokuje drugiego ani trzeciego generała przy limicie 3. Bramki działają zgodnie z kodem: limit liczy żywych + kolejkę, przycisk blokuje dopiero przy 3/3. Dowód: `runs/…/live-results.json` (surowy JSON z Chromium), zrzut `V1-karta-generala-stolica.png` (obejrzany).

## Tabela wariantów (żywa gra, vite build → Chromium, `?playtest=mapa&civTest=1`)

Ścieżka zakupu we wszystkich wariantach: REALNY klik „Rekrutuj” na karcie generała w stolicy (sekcja `[data-general-recruitment-card]` w panelu Armia). Wynik = zmiana długości kolejki stolicy i skarbca.

| Wariant | Oferta / przycisk | Komunikat | Wynik zakupu |
|---|---|---|---|
| V1 zakup #2: żywi 1, kolejka 0 | „Wódz: 1 / 3 · w kolejce 0”, aktywny | brak (toast = stały tekst playtestu) | PRZYJĘTY (kolejka 0→1, skarb −176) |
| V1 zakup #3: żywi 1, kolejka 1 | „Wódz: 1 / 3 · w kolejce 1”, aktywny | brak | PRZYJĘTY (kolejka 1→2) |
| V1 zakup #4: żywi 1, kolejka 2 | „Wódz: 1 / 3 · w kolejce 2”, WYŁĄCZONY | brak tekstu bramki w toaście | ODRZUCONY (zgodnie z limitem 1+2=3) |
| V1 po 2 turach: żywi 2, kolejka 1 | „Wódz: 2 / 3 · w kolejce 1”, WYŁĄCZONY | — | ODRZUCONY (2+1=3, zgodnie z limitem) |
| V2 przed zapisem: żywi 1, kolejka 0 | aktywny | — | PRZYJĘTY |
| V2 zapis → wczytanie | po wczytaniu: żywi 1, kolejka 1 (stan zachowany) | toast „Wczytano …” | PRZYJĘTY (kolejka 1→2) |
| V3 stolica oblężona: żywi 1, kolejka 0 | „Wódz: 1 / 3 · w kolejce 0”, aktywny | „Miasto jest oblężone — rekrutacja zablokowana” | ODRZUCONY przez bramkę oblężenia (skarb bez zmian) |
| V4 pełny stos: 30 jednostek na heksie stolicy, żywi 1, kolejka 0 | aktywny | brak | PRZYJĘTY (kolejka 0→1) — stos NIE blokuje |
| V5 brak Koszar w stolicy | brak karty; tekst „Dowódca jest rekrutowany w stolicy, gdy dostępna jest jednostka do werbunku.” | panel: „Brak dostępnych jednostek wojskowych.” | brak przycisku (oferta = brak jednostki; zgodne z kodem) |
| V6 po zabiciu generała: żywi 0, kolejka 0 | „Wódz: 0 / 3”, aktywny | toast „Generał rekrutujący zginął — wybierz nowego w panelu Rekrutacja.” (stary komunikat z zabicia) | PRZYJĘTY ×2 (kolejka 0→1→2) |
| V7 generał w kolejce innego miasta | NIE_ZMIERZONO | — | brak hooka do zamówienia generała poza stolicą |

Obserwacje zgodne z kodem: w V1 przy 3/3 przycisk jest wyłączony (`canPurchase` = false), a tekst „Limit generałów epoki osiągnięty (N/L)” to `disabledReason` w `gra/src/main.ts` (≈8410–8423), którego w zrzucie nie widać, bo przycisk jest wyłączony bez opisu. To nie jest zarzut merytoryczny, tylko uwaga UI.

## Poziomy ustawień (zasada testowania: maksimum)

- Era: 3 (Żelazo) — potwierdzona przez etykietę limitu „/ 3” na karcie (`meEra` nie jest wystawione w `window.__civTest`).
- Praca na ulepszenia: `setPraca(100)` (maksimum przyjęte z dispatchu; NIE zweryfikowano wizualnie wartości maksymalnej suwaka).
- Zasoby: `setResources(1 000 000, 1 000 000)` + zapas 100 000 każdego surowca.
- Trudność „Trudny”, koszty jednostek „Wysoki x4”, barbarzyńcy „Trudny”, kultura/dyplomacja „trudne”, rzeki 9, cywilizacje 14: **NIE_ZMIERZONO**. Tryb `?playtest=mapa` startuje na domyślnym poziomie Normalnym; w kodzie nie znaleziono hooka zmieniającego to w biegu (ustawiane w kreatorze nowej gry).

## Ograniczenia pomiaru (uczciwie)

1. Playtest mapa po 2. turze pokazuje bitwę „Wróg atakuje” (Grecy, łąka przy Atenach), która blokuje `endTurn` („Zakończ ekran bitwy, potem zakończ turę”). Dlatego trzecie zrodzenie generała w V1 NIE zostało zmierzone po stronie spawnu. Ograniczenie artefaktu playtestu, nie gry.
2. Po 2. turze pojawia się ekran „ZWYCIĘSTWO przez dominację” (93% siły świata). Harness usuwa go ręcznie (`#__victory_screen__`), tak jak istniejące harnessy.
3. Harness sam w sobie: w pierwszej wersji szablon klonów stosu dziedziczył `isGeneral` (V4 pokazało „31 / 3”). Poprawione przez kolejność przygotowania (stos przed oznaczeniem generała). Wynik V4 po poprawce: 1 żywy, zakup przyjęty.
4. Zrzut ekranu: karta generała w stolicy widoczna w panelu Armia (`Wódz: 2 / 3 · w kolejce 1`, przycisk wyszarzony). Obejrzany.
5. Codex (gałąź `origin/codex/civ-iron-commander`, FC 30) zrobił tylko kontrolę syntetyczną helpera. Ta runda potwierdza ją na żywo dla wariantów V1–V6.

## Wniosek i warunek wznowienia

- Nie ma błędu gry w zmierzonych wariantach. Limit 3 działa: drugi i trzeci generał przyjęte, czwarty odrzucony przy 3/3, po zabiciu i po wczytaniu limit liczony poprawnie.
- Przypadek właściciela może zależeć od stanu, którego nie odtworzono: inne miasto z kolejką generała (V7), konkretne zasoby/ludność (nie wszystkie ustawione), lub inna kolejność (np. zakup w chwili bitwy/zapisu z konkretnym stanem).
- Wznowienie: zapis gry z chwili tuż przed nieudanym zakupem albo pełny zrzut stanu (era, miasta, stolica, Koszary/ulepszenia, żywi `isGeneral` i kolejka generałów we wszystkich miastach, skarb/ludność/zapas, oblężenie i stos w stolicy) plus dokładny tekst i stan przycisku. Wtedy ten sam stan odtworzyć w `live-audit`.

## Zmiany i pliki

- NOWE: `gra/tools/iron-commander-second-recruit-live-audit.cjs` (harness; allowlista ok).
- NOWE: `dyspozycje/autobot/runs/R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1/live-results.json` (surowe wyniki).
- NOWE: `dyspozycje/autobot/runs/R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1/V1-karta-generala-stolica.png` (zrzut, obejrzany).
- NOWE: ten raport.
- Brak zmian w `gra/src`, `gra/data`, `WERSJE.md`, `gra-robocza/`, `rust-port/`.
- Build: wyłącznie `node ./node_modules/vite/bin/vite.js build --outDir /tmp/iron-cmd-live-<pid>` (bez `npm run build/dev`). `npm ci` w `gra/` (bez skryptów build).

## Bramki

- Harness: 6 wariantów, zero `pageerror` (pole `errs` = [] we wszystkich).
- `git diff --check`: wykonać przed commitem (poniżej w commicie).

DEPLOY/PUSH: NIE WYKONANO

## UWAGI-DLA-ORKIESTRATORA

- Playtest mapa: bitwa „Wróg atakuje” po 2. turze blokuje `endTurn`. Każdy przyszły test „zrodzenie w turze” w `?playtest=mapa` potrzebuje obejścia albo innej mapy. Warto zgłosić jako dług harnessu (nie jest to błąd gry).
- Brak hooka do zamówienia generała poza stolicą (V7) i do ustawienia trudności/kosztów w biegu. Jeśli właściciel chce pomiaru V7 albo poziomów maksymalnych, potrzebny jest osobny temat „hak testowy” (zmiana kodu gry, więc poza tą rundą).
- Kandydat na uwagę UI (nie błąd): w stanie 3/3 przycisk jest wyłączony bez tekstu przyczyny w karcie (tekst jest tylko w `disabledReason`). Do rozważenia jako R-WEB-* w przyszłości; NIE naprawiane tutaj.
- Stare komunikaty: po zabiciu generała toast „Generał rekrutujący zginął…” pokazuje się przy kolejnym zakupie (V6). Sprawdzić, czy to zamierzone; obserwacja, nie zarzut.
- Ta runda nie daje podstaw do FAIL gry. Właściciel musi dostarczyć zapis lub pełny stan (patrz wyżej).
