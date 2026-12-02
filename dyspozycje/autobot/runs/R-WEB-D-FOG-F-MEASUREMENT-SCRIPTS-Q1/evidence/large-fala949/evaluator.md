# D-FOG-F evaluator — `large-fala949`

## Werdykt

**PASS WITH NOTES** dla wąskiego przebiegu dużej mapy; brak blokady dla tego przebiegu. Dowody zdalne są wierną kopią lokalnych: siedem plików (`build.log`, `monitor.log`, `report.md`, `run.log`, `seed4242.DONE`, `seed4242.jsonl`, `summary.json`) ma identyczne Git blob SHA-1 lokalnie i w badanym commicie.

## Zdalna rewizja i pochodzenie

- `origin/codex/auto-infra-roads-frontier-intake` wskazuje na `4cf704e8ea29bb2e810938db5b16ec40d7ff6caf` (tytuł: `Preserve large-map F-key measurement evidence`). Commit dodaje dowody w `dyspozycje/autobot/runs/R-WEB-D-FOG-F-MEASUREMENT-SCRIPTS-Q1/evidence/large-fala949/` i odczyt kolejki.
- Pomiar oparty na `a063997827f7bed2082529a408fa369f571c8442` (`origin/main` wskazanym w raporcie).
- Bez zmian w kodzie gry, bez testów uruchamianych w tej ewaluacji i bez push.

## Zakres i wynik pomiaru

- `seed=4242`, `typ=kontynenty`, `Duży` = 240×168 = 40 320 heksów (30 458 lądu), domyślna populacja mapy. Stan początkowy t.1 plus 4 ukończone tury, do t.5; `DONE=ok`, kod runnera 0.
- Start `2026-12-02T14:58:58.631Z`, świat gotowy `15:07:17.913Z` (8:19 od startu), całe wykonanie 533 s (~8:53), w tym start przeglądarki. `fast-mode` włączony.
- Build PASS: 1090 modułów, 28,25 s; sidecar 106 427 490 B.
- T.1: 72 miasta, 81 jednostek, heap 304,2 MB / po GC 226,1 MB. T.5: 72 miasta, 102 jednostki, heap 347,6 MB / po GC 239,6 MB. Heap po GC zmienił się o +13,5 MB w tej krótkiej próbce.
- Czasy tur t.2–t.5: 4,127 / 5,761 / 4,455 / 3,575 s (średnia 4,480 s); AI 212 / 289 / 493 / 461 ms; dyplomacja 47 / 41 / 41 / 33 ms.
- `MemAvailable` minimum 3 216 296 KiB (~3,07 GiB), `/dev/shm` około 967 MB. Monitor RSS notuje `node_peak=194652 KiB` dla procesu monitorowanego, nie szczyt RSS całego Chromium. Oddzielna końcowa próbka renderer RSS 547 588 KiB, VmHWM 553 844 KiB.

## F: ustawienie vs rzeczywisty stan mgły

- Kod runnera w kopii pomiarowej dodaje `fogRevealKeyFEnabled: true` do parametrów realnego `doStartGame`, potem asercja sprawdza flagę opcji przed pomiarem. Przebieg nie używa `--preflight-only`; wysyła `page.keyboard.press('f')` po starcie i czeka 800 ms.
- To wystarcza do wykazania, że opcja była aktywna i klawisz F został wysłany. JSONL nie rejestruje ani nie asercjuje stanu mgły po F w głównym przebiegu. Zatem faktycznego `fogOff=true` w tym runie dowód nie potwierdza wprost. Osobny, wcześniejszy preflight na mapie Mały potwierdzał ON/OFF F w stanie gry, ale nie jest pomiarem na mapie Duży.

## Granice wniosku / blokady

- To nie jest pełne 100-tur badanie pamięci/wydajności; nie zebrano migawek sterty ani CPU profili. Nie wyciągać z +13,5 MB po GC trendu długiego wycieku.
- RSS/HWM nie jest maksimum całego procesu Chromium przez cały przebieg; wymienione wartości to próbka renderera oraz monitoring ograniczony do procesu Node.
- Brak blokady dla wykonanego zakresu 5 tur. Jeśli kryterium odbioru wymaga potwierdzenia stanu fog ON→OFF właśnie na Dużej mapie albo 100 tur / analizy długoterminowej pamięci, to pozostaje `NIE ZMIERZONO` / zakres poza tym dowodem; nie powtarzałem kosztownego generowania świata.
