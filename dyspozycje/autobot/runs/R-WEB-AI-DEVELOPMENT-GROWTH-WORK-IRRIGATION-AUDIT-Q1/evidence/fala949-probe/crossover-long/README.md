# FALA949 crossover, przedłużenie do t25

## Cel i werdykt

Pierwsze istniejące próby control/swapped kończyły się na t5, kiedy wszystkie badane miasta nadal miały populację 1. Nie powtórzono ich. Wykonano po jednym nowym przebiegu do t25, zachowując seed, city IDs i pozostałe ustawienia. Dłuższa próba wykryła różnice wzrostu po alokacji ownera: w t25 `city0` miało populację 1 przy owner 0 oraz 9 przy owner 10; `city12` miało 7 przy owner 10 oraz 1 przy owner 0. W obu miastach AI owner rośnie szybciej w tych pojedynczych crossoverach.

Próba **nie odblokowała irygacji**: hook raportował `irrigation=[]` przez cały t2–t25. `Gospodarka wodna` była dostępna na starcie, bez nowego ukończenia. Eksperyment też nie odtwarza pierwotnej sesji gracza: obie strony są testowane autopilotem AI (`player-ai=1`), jest tylko jedna para miast, a oba runy dostały wspólny grant 200 Gold / 200 Food na t23 (`bypassApplied=1`). Werdykt przyczynowy pierwotnej obserwacji pozostaje **BLOCK**. Dalsze wydłużanie tego samego fixture nie rozstrzygnie irygacji ani zachowania ręcznego gracza.

## Odtwarzanie

Lokalny test-build opiera się na źródle FALA949 `c43bb3b279115395fd41adaa9c7f0f7174e213a2` w `/dev/shm/growth-audit-test`, z wyłącznie lokalnym diagnostycznym patchem `../local-diagnostic.patch` i crossover-patchem `local-crossover-diagnostic.patch` z sąsiedniego `crossover/README.md`. Bundle: `/dev/shm/growth-audit-test/dist-growth-audit`; SHA-256 `index.html`: `7354434d26d8f0356ab248d11f35c3c7e1bb3bebb01a6b2ec074f6b80810d585`. Serwer statyczny loopback: `python3 -m http.server 8765 --bind 127.0.0.1 --directory /dev/shm/growth-audit-test/dist-growth-audit`.

Uruchomiono z katalogu `/dev/shm/growth-audit-test/gra` (profil i output osobne dla każdego ramienia):

```sh
GROWTH_AUDIT_BASE_URL=http://127.0.0.1:8765/index.html node tools/ai-economy-measure-run.cjs --build 0 --dist /dev/shm/growth-audit-test/dist-growth-audit --profile /dev/shm/growth-audit-profile-control-long --out /dev/shm/growth-audit-results-control-long --seed 4242 --start newgame --player-ai 1 --crossover 1 --fixture-civ rzymianie --turns 25 --stop-at 25 --every 5
```

```sh
GROWTH_AUDIT_BASE_URL=http://127.0.0.1:8765/index.html node tools/ai-economy-measure-run.cjs --build 0 --dist /dev/shm/growth-audit-test/dist-growth-audit --profile /dev/shm/growth-audit-profile-swapped-long --out /dev/shm/growth-audit-results-swapped-long --seed 4242 --start newgame --player-ai 1 --crossover 1 --fixture-civ rzymianie --swap-crossover 1 --turns 25 --stop-at 25 --every 5
```

Polecenia `python3 summarize.py > comparison.json` ponownie wyciąga podsumowanie wybranych tur z archiwów. Pełny JSONL każdej tury przechowano jako gzip; dodatkowy `growth-events.jsonl.gz` zachowuje surowe komunikaty o badaniach, zakupach i budowach. `baseline.json` to snapshot fixture t1, `summary.json` zawiera liczniki runu, a `events.log` log nawigacji/przeglądarki. Próby działają na świeżym profilu testowym i nie dotykają save użytkownika. W repo głównej gry ani w wydanym FALA949 bundle nie wprowadzono zmian.

## SHA-256 dowodów

### Control

- `baseline.json`: `ab4b364281426c87a743902c5d3dd0d0e1f47f544fe305937a8757baec6307c8`
- `events.log`: `abeee547d499da751d4e5ecfea60e930be95579b6963ec057730cd1ed7af3888`
- `growth-events.jsonl.gz`: `6ea6b157d58f69f859304dad4886cfc8952bb4d680af0d7e927fa5d73babf10d`
- `summary.json`: `65c6c68ee983e5e755f086c4a6d2500496194f7b3a9a2955fdc297acff553a45`
- `turns.jsonl.gz`: `42ae1c9bd87fa2834dd404ed41b73e3f7a8e363e0906251dc3d4c70a861c409b`

### Swapped

- `baseline.json`: `76fac0a6b36b418f61297bf2a3b75f9c9d7b43d47008e2bfd480861234674676`
- `events.log`: `983a5fe3bf316c55ec7afb5fe0451fc25c36c8d5ed02a7692539e347c80b09ca`
- `growth-events.jsonl.gz`: `5b45b2326d672fadc4e024dcc0284ca31b3f3abbcefc779bc36ffb65bae57fbf`
- `summary.json`: `c8c72db38ac6b83b4a3da87327db3cc4f3f207ddc9293a14487e1f992ac6211b`
- `turns.jsonl.gz`: `3e72c90d9619d7db066f48db1c92841b0ab17b71ab25996e064a9c74773a05b5`

Comparison generator SHA-256: `summarize.py` `85ffbe33df58e52123e374694dfd164b9f525358f53600590518e5d183cf29d4`; generated `comparison.json` `0b9d82cab32c92ac0dcba674db76bc24ab9e835206e35663ce78821bc3a4099e`.
