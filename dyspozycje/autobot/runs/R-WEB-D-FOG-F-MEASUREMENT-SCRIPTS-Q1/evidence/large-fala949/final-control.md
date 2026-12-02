# Final Control D-FOG-F — wąski pomiar na mapie Duży

**Werdykt: PASS WITH NOTES dla dostarczonego pomiaru 5 tur.** Można zamknąć jako wąski wynik wydajnościowy dla jednej mapy Duży; nie zamyka to walidacji stanu mgły po F na tej mapie ani pełnego badania 100 tur.

## Rewizje i dowody

- Odczytana kolejka `codex/auto-infra-roads-frontier-intake`: `536056f6b45bfbf4a96cb40ff8053dd145a08e41`.
- Rodzic zawierający dodanie pakietu dowodów: `4cf704e8ea29bb2e810938db5b16ec40d7ff6caf`.
- Bazowy build pomiaru: `a063997827f7bed2082529a408fa369f571c8442`.
- Ścieżka: `dyspozycje/autobot/runs/R-WEB-D-FOG-F-MEASUREMENT-SCRIPTS-Q1/evidence/large-fala949/`.
- Porównano siedem lokalnych plików dowodowych z blobami w kolejce; Git blob SHA-1 zgadzają się dla każdego: `build.log`, `monitor.log`, `report.md`, `run.log`, `seed4242.DONE`, `seed4242.jsonl`, `summary.json`.

## Zakres potwierdzony

Seed 4242, `kontynenty`, Duży 240×168 (40 320 heksów, 30 458 lądu), start t.1 i 4 zakończone tury do t.5. Runner zakończył się `DONE=ok`, `EXIT=0` po 533 s. Build PASS: 1 090 modułów / 28,25 s. Czasy tur t.2–t.5: 4,127 / 5,761 / 4,455 / 3,575 s (średnio 4,480 s). Heap po GC t.1→t.5: 226,1→239,6 MB (+13,5 MB). Potwierdzone są ustawienie opcji `fogRevealKeyFEnabled: true` i wysłanie F przez runner.

## Granice zamknięcia

- **Stan po F na Dużej mapie: NIE ZMIERZONO.** JSONL głównego przebiegu nie odczytuje ani nie asercjuje `fogOff` po klawiszu. Oddzielny preflight potwierdza toggle F na mapie Mały, ale nie przenosi tego dowodu na Duży. Zatem opcja i wysłanie klawisza są wykazane, faktyczna zmiana stanu mgły w tym przebiegu — nie.
- **Pełne 100 tur / długoterminowa pamięć: NIE ZMIERZONO.** Cztery zmierzone tury i +13,5 MB po GC nie dowodzą trendu ani braku wycieku; brak długiej próbki i heap snapshotów. Nie powtarzano wielominutowego przebiegu.
- RSS/HWM to końcowa próbka renderera, a monitor mierzy szczyt Node; nie jest to szczyt całego Chromium przez cały przebieg.

Kontrola była read-only: odczyt kolejki, sprawdzenie blob SHA-1 i przegląd raportu, JSONL, DONE, build oraz monitora. Testów ani Chromium nie uruchamiano ponownie; bez zmian źródeł i bez push.
