STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-DYSK-20270101
GOAL: Poz. 199: pomiar zużycia dysku przez bramki przed pushem i automatyczne sprzątanie wyłącznie własnych plików (K1-K3 z 00-dispatch.md).
ZMIANY/COMMIT: Brak zmian przez Final Control. Ocenany stan: 341215ae225398568478e9fe3d023e1406028e5e (gałąź claude-wip/d5-bdsk), merge-base z bazą 8169b5f0f6262c7afaf6280d424fcf587de79fec. Zakres zmian: 14 plików, tylko tools/** i katalog runu (allowlista zachowana, `git diff --name-only` bez naruszeń). gra/: 0 zmienionych plików.
TESTY: (szczegóły w tabeli poniżej; pomiary na świeżym worktree w scratchpad, usunięty po oddaniu)

## Tabela kryteriów końca (K1-K3 z dispatchu oraz warunki z dopisków rund)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 pomiar: które bramki tworzą jakie katalogi, rozmiar, sprzątanie (przed/po w bajtach) | Pomiar własny nie obejmuje pełnej mapy. Zmierzone przez Operatora (runda 2, nie odtworzone przeze mnie z powodu miejsca na dysku): bridge-contract-engine 0 → 340 140 634 B → 0. Zweryfikowane przeze mnie: gpu3d-filtr main (test „main: the temporary cargo target…”) i bramki SIGTERM z fałszywym cargo oba 0 → 0 po biegu. Statyczny przegląd kodu (grep mkdtemp/tmpdir/node_modules w tools/, bez testów): fixtures-generatory.mjs:377 i :393 (mkdtemp + rm w finally), fixtures-repro.mjs:706 i :749 (to samo), web-compare-lokalnie.mjs używa ~/.cache, check-new-code-en.mjs:887-891 i :1610 (tracker), bramki-przed-push.mjs i gpu3d-filtr.mjs przez sprzatanie-biegu.mjs. Stan dysku przy oddaniu: `df -h /tmp` → 6.8G wolnego (poniżej progu 8 GB z dispatchu), więc pełny zimny build gpu3d (~6 min) nie jest dopuszczalny. | NIEDOSPEŁNIONE CZĘŚCIOWO (patrz zarzut 3 i findings) |
| K2 narzędzie usuwa tylko własne ścieżki; test z kontrolą negatywną; cofnięcie sprzątania czerwieni test | `node --test tools/gpu3d-filtr.test.mjs` → 24 pass / 0 fail / 0 skipped. Mutacja: usunięto `tracker.cleanup();` z gpu3d-filtr.mjs (w wierszu 394), `node --test tools/gpu3d-filtr.test.mjs` → 23 pass / 1 fail (not ok 24). Plik przywrócony z kopii, cmp identyczny. `node --test --test-name-pattern=SIGTERM tools/bramki-przed-push.test.mjs` → pass 1 / fail 0 (15,3 s). Mutacja: linia 711 zastąpiona przez `const uninstallAbort = () => {};` → not ok 1. Plik przywrócony, cmp identyczny. Dodatkowo `node --test tools/sprzatanie-biegu.test.mjs` → pass 8 / fail 0; mutacja (pominięcie rmSync w cleanup) → pass 3 / fail 5, przywrócone. | SPEŁNIONE |
| K3a `node --test tools/*.test.mjs` zielone | `node --test tools/*.test.mjs` → tests 812, pass 812, fail 0, skipped 0, todo 0 (35 s real). | SPEŁNIONE |
| K3b `git diff --check` czysto | `git diff --check 8169b5f0… HEAD` → rc 0 (bez wyjścia); `git diff --check HEAD~1 HEAD` → rc 0. | SPEŁNIONE |
| K3c bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --mode error --base 8169b5f0… --head HEAD` → "new-code-en: 0 hit(s); 0 warning(s); 440 in-scope added line(s) in 9 file(s) checked … mode=error", rc 0. | SPEŁNIONE |
| Testy i18n (dispatch, zarzut 4) | `node --test tools/i18n/*.test.mjs` → tests 127, pass 127, fail 0. | SPEŁNIONE |
| Bez zmiany progów i wyników bramek (dispatch) | Diff narzędzi innych niż testy (bramki-przed-push.mjs, gpu3d-filtr.mjs, bramki-dlugie.mjs, check-new-code-en.mjs) w wyświetlonym zakresie zawiera wyłącznie zmiany sprzątania, importów i tracker. Brak zmian progów, komend bramek i statusów. | SPEŁNIONE (przegląd diffu) |
| Cargo: prywatny CARGO_TARGET_DIR usuwany po bramkach (dispatch) | Ta ocena nie uruchamiała cargo. Brak pozostałości `bramki-cargo-*` i `gpu3d-filtr-cargo-*` w /tmp po testach (testy używają sandboxu TMPDIR). | SPEŁNIONE (nie dotyczy bezpośrednio) |
| Mutacje cofane przez kopię, nie git checkout (dispatch) | Trzy mutacje cofnięte przez cp z kopii, cmp identyczny, `git status --short` czysty po każdej. | SPEŁNIONE |

### Kryteria, których nie da się zmierzyć w tej ocenie, z powodem
- Zimny build gpu3d (~6 min) i pełny pomiar bytowy wszystkich bramek cargo: dispatch zabrania pełnych długich buildów przy wolnym miejscu poniżej 8 GB; wolne miejsce przy oddaniu 6.8G.
- Bramka bridge-contract-engine (340 MB): liczby operatora nie odtworzono (ta sama przyczyna: miejsce na dysku). Przyjęte na podstawie raportu operatora, nie zweryfikowane przeze mnie.
- Pozostałe bramki cargo i npm (poza wyżej wymienionymi): nie zmierzone i w raporcie nie ma dla nich osobnego uzasadnienia (patrz zarzut 3).

## Ocena zarzutów

1. NAPRAW (zrobione w 341215ae22, sprawdzone). Nowy test main w tools/gpu3d-filtr.test.mjs ma kontrolę negatywną (obcy katalog foreign-keep/keep.txt przeżywa) i czerwieni się po usunięciu wywołania tracker.cleanup(). Zarzut rozstrzygnięty.

2. NAPRAW (zrobione, sprawdzone). Test SIGTERM w tools/bramki-przed-push.test.mjs:1512 przechodzi i czerwieni się po mutacji linii 711. Ustalenie, że SIGTERM w trakcie synchronicznego biegu cargo nie przerywa go od razu (handler działa dopiero po powrocie spawnSync), jest zachowaniem sprzed zmiany i nie blokuje K2: test sprawdza sprzątanie po zakończeniu przerwanego biegu. DO DECYZJI CZŁOWIEKA, czy zmieniać model przerwania (np. asynchroniczny spawn), czy zostawić jako znane ograniczenie.

3. DO DECYZJI CZŁOWIEKA (K1 zawężony). Zawężenie ma podstawę: próg 8 GB z dispatchu przy wolnym miejscu 6.8G wyklucza zimny build gpu3d, a wynik 0 → 0 dla gpu3d i bramek SIGTERM jest zweryfikowany testami. Luka: raport nie podaje osobnego uzasadnienia dla pozostałych bramek cargo i npm (ani tabeli bajtów dla bramek szybkich, np. fixtures-*, web-compare), a dispatch wymaga "które bramki tworzą jakie katalogi". Potrzebna jedna z dwóch decyzji: (a) przyjąć zawężenie K1 i wpisać do raportu uzasadnienie dla każdej niezmierzonej bramki, albo (b) zmierzyć bramki szybkie i dopisać tabelę. Ta ocena nie nadaje temu statusu FAIL, bo nie ma fałszywej tezy; wskazuje lukę w pomiarze.

4. ODDAL. Zarzut dotyczył zweryfikowania zielonych wyników; wszystkie liczby potwierdzone ponownie (812/812, 127/127, bramka języka 0 rc 0, git diff --check czysto). Brak zmian w kodzie wymaganych przez ten zarzut.

## Ustalenia do naprawy (przed ewentualnym READY)
1. K1: uzupełnić raport o uzasadnienie dla każdej niezmierzonej bramki cargo i npm albo zmierzyć bramki szybkie i dopisać tabelę bajtów przed/po (po decyzji właściciela z zarzutu 3).
2. Właściciel: rozstrzygnąć zachowanie SIGTERM w trakcie synchronicznego biegu (zarzut 2).

## Wniosek
Kod i testy K2-K3 są zgodne z dispatchem i zweryfikowane na 341215ae22; zmiany trzymają się allowlisty. Jedyna niespełniona część to pełny pomiar K1. Nie wykryto fałszywych tez. Werdykt PASS-WITH-NOTES z defenseNeeded=true wynika wyłącznie z luki w uzasadnieniu K1.

BLOKADY: dysk 6.8G wolnego (poniżej progu 8 GB); bridge-contract-engine i zimny build gpu3d nie odtworzone w tej ocenie.
RUNDY: 2/10
NASTĘPNY KROK: Operator runda 3 (uzupełnienie K1 albo uzasadnienie), decyzja właściciela w zarzutach 2 i 3; potem Evaluator i Final Control.
DEPLOY/PUSH: NIE WYKONANO
