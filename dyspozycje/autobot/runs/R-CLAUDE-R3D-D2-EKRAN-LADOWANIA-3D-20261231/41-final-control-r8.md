STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231
GOAL: od otwarcia okna 3D do pierwszej klatki gracz widzi to, co w web widzi podczas ładowania.
RUNDY: 8/10

ZMIANY/COMMIT: stan końcowy b3d343eef92f69dbe28165689585f248c5aa4019 (claude-wip/d2-ladowanie). Final Control nie zmieniał kodu i nie commitował. Merge-base z bazą zakresu: 0b7ffe755f8a45d4764771370e66576fc09bcab4 (równy bazie). Scalenie r6 (6d91bd9568) i r7 (0b7ffe755f) są przodkami HEAD. Zakres względem bazy: src-tauri/frontend-v2/src/**, src-tauri/src/gpu3d/{board_order,mod,runtime}.rs, runs/<ID>/**. Wszystko mieści się w allowliście; lib.rs, rust-port/, gra/ i .github/ nie są zmienione.

Zmiana rundy 8 (względem scalenia 70c2628dd9): plansza przy wczytaniu slotu pokazuje `meta.label || slot` (web main.ts@07d2fbd72, `saved.meta?.label || slotId`), testy jsdom zamykają okno, poprawione dwa komentarze o ładunku pierwszej klatki.

## Zarzuty
Brak zarzutów do rozstrzygnięcia.

## Kryteria końca (pomiar na b3d343eef9, świeży worktree)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: tabela.md (element web plik:linia → port przed i po → status) | Odczyt tabela.md: wiersze 1-12 i 5a plus tabela rundy 5, z plik:linia weba, stanem przed i po oraz statusem; pozycje web sprawdzone przez `git show 07d2fbd72` (mapLoadingOverlay.ts; main.ts 44826, 44946, ok. 46060) | spełnione |
| K2: test przez prawdziwą pętlę okna albo prawdziwy main.ts, czerwienieje po cofnięciu | `node --test main.map3dBoard.test.mjs main.saveKeys.test.mjs`: 36/0. Mutacje main.ts (kopia pliku, przywrócona, cmp OK): bez `saveLabel` 35/1; bez planszy przy wczytaniu 33/3; bez planszy przy nowej grze 28/8; bez zdjęcia po pierwszej klatce 28/8; bez `reportMap3dBoard(true)` 34/2 | spełnione |
| K3a: istniejące testy nie usunięte ani nie osłabione | `git diff --numstat 0b7ffe755f HEAD -- '*.test.mjs'`: same dodania, 0 usuniętych linii | spełnione |
| K3b: cargo test --features gpu3d --lib | toolchain 1.100.1: 455 passed, 0 failed, 14 ignored | spełnione |
| K3c: clippy z cechą i bez | `--features gpu3d --all-targets`, `--lib --features gpu3d`, `--lib`, wszystkie `-D warnings`: rc=0 | spełnione |
| K3d: cargo fmt --check, git diff --check | rc=0, rc=0 | spełnione |
| K3e: tsc, npm run check, harnessy i18n | typecheck, check, harness:i18n, typecheck:harness, harness:i18n:mutate: rc=0 | spełnione |
| K3f: node --test na wszystkich *.test.mjs frontend-v2 | 989 testów: 981 pass, 7 skipped, 1 fail (`perf-report-pl-en.test.mjs`, «PL: header, pl-PL date and build stamp») | spełnione dla zakresu tematu; czerwień pochodzi z bazy (uwaga 1) |
| K3g: node tools/bramki-przed-push.mjs | rc=0; szybkie bramki zielone; długie i tylko-CI nie uruchomione | spełnione (szybkie) |
| K3h: KOD-EN | check-new-code-en --base 0b7ffe755f --head HEAD: 0 trafień | spełnione |
| bridge_contract | lib.rs bez zmian względem bazy, bramka nie jest wymagana | nie dotyczy |
| r2: rozwiązanie widoczne, test czerwienieje po usunięciu wywołania | Wariant V1 (patrz r5); mutacje z K2 i mutacja Rust niżej | spełnione w kodzie; widoczność natywna NIE_ZMIERZONO |
| r3: plansza w main do pierwszej klatki, martwa nakładka usunięta, sygnał z zabezpieczeniami, Fluent PL i EN | grep `civ-map-load` w public/map3d: 0; klucze mlo-create-title, mlo-load-title, mlo-preparing, mlo-loading w PL i EN; testy main.map3dBoard (2D, awaria, limit 90 s) zielone | spełnione |
| r3: próbne scalenie z claude-d2-gen-ekran | `git merge-tree` z 1b3f2f2985: konflikt w src-tauri/frontend-v2/src/main.ts | zmierzone (uwaga 2) |
| r5: main nad oknem 3D do pierwszej klatki, potem 3D z fokusem; limit, 2D, awaria; test czerwienieje po cofnięciu | board_order.rs i wywołania w mod.rs; mutacja FC (odwrócona kolejność przy planszy i usunięte `Event::FirstFrame`): 8 passed, 5 failed; pliki przywrócone, drzewo czyste | spełnione w kodzie; natywne z-order i fokus NIE_ZMIERZONO |
| r6, r7: scalenia --no-ff, obie strony, pełne bramki | merge-base --is-ancestor: tak dla obu; testy obu stron w przebiegach K3 | spełnione |

### Kryteria niemierzalne w tym środowisku
- Natywny z-order, fokus i widoczność planszy na Windows i Linux oraz minimalizacja okna: wymagają uruchomienia Tauri (zakaz). NIE_ZMIERZONO.
- Wykonanie prawdziwej pętli renderu: wymaga GPU i okna. Wywołanie `after_present` w pętli oraz wywołania `board_order::apply` są pilnowane kontraktami tekstowymi (include_str!), nie wykonaniem.

## Uwagi (nie wymagają poprawki przed integracją)
1. `src/i18n/perf-report-pl-en.test.mjs` wymaga daty `\d{2}\.\d{2}\.\d{4}`, a pl-PL daje `1.01.2027`. Plik i moduły ui/i18n nie różnią się od bazy 0b7ffe755f, więc to wada bazy zależna od daty (dni 1-9 miesiąca). Potrzebny osobny temat (D5), bo CI może być na tym czerwone.
2. Próbne scalenie z D2-33 ma konflikt w main.ts; orkiestrator rozwiązuje go przy integracji tej z tych dwóch gałęzi, która wejdzie druga. Próbnego scalenia z aktualnym czubkiem wip nie wykonałem: nie mam jego lokalnego refa.
3. tabela.md ma nieaktualne numery linii portu (np. main.ts:198 i :606) oraz historyczną sekcję rundy 4 o blokadzie, którą rozstrzyga sekcja rundy 5. To tylko czytelność.
4. Znane i zapisane różnice wobec web: brak typu mapy w linii meta, pasek zawsze 0 %, brak stanu błędu (poz. 18/86). Przycisk wczytania ostatniego zapisu (bez slotu) pokazuje rozmiar mapy.

## Werdykt
PASS-WITH-NOTES, defenseNeeded=false.

TESTY: jak w tabeli; logi fc8-*.log w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/. Katalog .target i worktree FC usunięte po bramkach.
BLOKADY: brak.
NASTĘPNY KROK: push na rust-port-wip/claude-d2-ladowanie-fc i integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
