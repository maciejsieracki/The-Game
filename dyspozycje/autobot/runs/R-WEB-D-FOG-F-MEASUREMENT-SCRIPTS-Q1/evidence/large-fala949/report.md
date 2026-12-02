# Wąski pomiar: Duży + klawisz F

**Status:** pomiar ukończony, `DONE=ok`, runner exit 0. Tylko 5 tur obserwacji (stan początkowy t.1 i 4 zakończone tury do t.5); to nie jest pełny 100-tur test pamięci/wydajności.

## Konfiguracja

- Źródło: wydane `origin/main` SHA `a063997827f7bed2082529a408fa369f571c8442`; wyeksportowano tylko `gra/` do `/dev/shm`, symlink do istniejącego `gra/node_modules`. Wstrzyknięto wyłącznie istniejący harness pomiarowy do kopii roboczej; bez zmian w repo/gry lub istniejących danych.
- Skrypt: istniejący `gra/tools/longrun-100-turns-leak-q1-measure.cjs`; build z kopii źródeł na `/dev/shm`; Chromium `/usr/bin/chromium` przez runner.
- Uruchomienie: `--seed 4242 --turns 5 --typ kontynenty --size 'Duży' --cpuprof ''`. Rozmiar Duży = 240×168 = 40 320 heksów; w zapisie pomiaru 30 458 lądu. Domyślna obsada mapy, bez ograniczania liczby cywilizacji/miast-państw.
- Opcja `fogRevealKeyFEnabled` dotarła jako `true` (wbudowana asercja runnera przeszła); runner wykonał F po starcie, by zgasić mgłę. Ten tryb nie zapisuje osobnego odczytu stanu fog po tym klawiszu; osobna historyczna preflight asercja F pochodzi z mapy Mały.

## Wyniki

- Vite build: PASS, 1090 modułów, 28,25 s; sidecar 106 427 490 B.
- Świat gotowy po ok. 8 min 19 s od zdarzenia `start`; cały pomiar trwał 8 min 53 s (wlicza start przeglądarki i 4 zakończone tury). `fast-mode` w runnerze: on.
- Stan t.1: 72 miasta, 81 jednostek; heap 304,2 MB / po GC 226,1 MB.
- Stan t.5: 72 miasta, 102 jednostki; heap 347,6 MB / po GC 239,6 MB.
- Zmierzone czasy końca tur t.2–t.5: 4,127 / 5,761 / 4,455 / 3,575 s (średnio 4,480 s). AI: 212 / 289 / 493 / 461 ms; dyplomacja: 47 / 41 / 41 / 33 ms.
- Próbka RSS renderer procesu Chromium przy 7:57: 547 588 KiB RSS, `VmHWM` 553 844 KiB. Minimum `/proc/meminfo MemAvailable` w trakcie: 3 216 296 KiB (~3,07 GiB); wolne `/dev/shm` stabilne ok. 967 MB. Aplikacyjny heap po GC wzrósł 13,5 MB między t.1 i t.5; krótka próbka nie pozwala wnioskować o trendzie długookresowym.

## Ograniczenia / BLOCK

Brak blokady dla tego przebiegu. Pełne 100 tur i migawki sterty nie były celem ani nie zostały uruchomione. JSONL nie rejestruje post-F stanu fog oddzielnie; potwierdza włączenie opcji, a skrypt wysłał F zgodnie z kontraktem. Całkowity RSS Chromium nie był monitorowany do maksimum przez cały proces; podany RSS/HWM to zachowana próbka z końcówki generowania świata, nie deklaracja końcowego szczytu procesu.

## Dowody

`seed4242.jsonl`, `seed4242.DONE`, `monitor.log`, `run.log`, `summary.json` w tym katalogu. Kopia źródeł i build tymczasowe w `/dev/shm/d-fog-large-a063`; repo niezmienione, bez push.
