# Lokalny crossover FALA949, seed 4242

Dwa świeże przebiegi lokalnego test-builda z tym samym seedem 4242, t1 snapshotem, `city0` i `city12`, civ obu badanych ownerów `rzymianie`, trudnością `normal` i wzrostem `wysoki`. Oba przebiegi włączają AI autopilot gracza; drugi przebieg zamienia ownerów tych samych dwóch miast. Runner używa rzeczywistych endTurn t2–t5. `?civTest=1`; bez użycia ani nadpisania save użytkownika. Runner wykonał quickSave t5 do izolowanego lokalnego profilu testowego; slot nie opuszczał `/dev/shm`.

Kontrolny command:

```sh
GROWTH_AUDIT_BASE_URL=http://127.0.0.1:8765/index.html node tools/ai-economy-measure-run.cjs --build 0 --dist /dev/shm/growth-audit-test/dist-growth-audit --profile /dev/shm/growth-audit-profile-control --out /dev/shm/growth-audit-results-control --seed 4242 --start newgame --player-ai 1 --crossover 1 --fixture-civ rzymianie --turns 5 --stop-at 5 --every 5
```

Wariant zamieniony: powyższe opcje plus `--profile /dev/shm/growth-audit-profile-swapped --out /dev/shm/growth-audit-results-swapped --swap-crossover 1`.

Baseline snapshoty t1 są równe w rekordach wszystkich ownerów; wszystkie 42 miasta zgodne poza oczekiwanym ownerem city0/city12. Pierścienie terrain/overlay/rivers obu badanych miast są równe między przebiegami. Porównanie per-tura znajduje się w `comparison.json`; linie JSONL są gzipowane. `local-crossover-diagnostic.patch` to lokalna zmiana tylko do test-builda (read-only odczyt owner/city, setup civ/owner przez istniejące testowe haki, runner crossover); nie trafiła do kodu produktu.

Hash lokalnego `index.html`: `7354434d26d8f0356ab248d11f35c3c7e1bb3bebb01a6b2ec074f6b80810d585`. Brak push/publikacji.
