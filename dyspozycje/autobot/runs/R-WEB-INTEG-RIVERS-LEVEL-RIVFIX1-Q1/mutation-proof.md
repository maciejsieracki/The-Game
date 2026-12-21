# mutation-proof — river-orphan-flags-test (RIVFIX1 r2)

Cel wg dispatchu: test MA być czerwony, gdy wyłączyć clearUnreachedRiverFlags (gen-helpers.ts).

Mutacja: sed wyłącza wszystkie 3 wywołania clearUnreachedRiverFlags (ensureRiverOutlets, finalizeRiverArraysInPlace,
enforceRiverTreeParentRatio). Źródło przywracane z kopii i sprawdzane `git diff --stat -- src/` (puste).

## Wynik: NIE OSIĄGNIĘTO (test NIE jest czerwony po mutacji)

Wyniki (surowe logi w /tmp/rivfix1/):
- mutation-orphan.log: stara definicja (zasięg od dowolnej trasy): 9/0 PASS po mutacji.
- mutation-orphan3.log: zasięg od ujść (buildOceanReachableRiverHexKeys), 8 map: 9/0 PASS po mutacji.
- mutation-orphan4.log: jw. + Wyspy 123 medium/high (przypadek sierot z 10-operator-claude.md r1): 11/0 PASS po mutacji.
- sweep-mut.log: 18 konfiguracji (Ziemia, Wyspy, Kontynenty, Pangea, 168×120 i 84×60, ziarna 7/42/123): sieroty=0 wszędzie po mutacji.

Wniosek: po wyłączeniu clearUnreachedRiverFlags stan końcowy mapy nie ma flagi rzeki poza trasą i poza zasięgiem od ujść
na żadnej z testowanych konfiguracji. Osobna funkcja clearStrayWaterRiverMarks (ta sama faza, czyści znaczniki wodne poza
trasami) zdejmuje te same wąsy. Instrumentacja (clr-count.log) pokazuje, że wywołania czyszczące usuwają setki znaczników
na mapach z Wyspami, ale ta liczba obejmuje też clearStrayWaterRiverMarks (instrumentacja nie rozdziela obu funkcji).
Efekt samego clearUnreachedRiverFlags na stan końcowy nie został wykazany.

Test pozostaje w repo jako strażnik niezmiennika stanu końcowego (zielony na kandydacie po scaleniu), ale NIE spełnia
kryterium „czerwony po mutacji”. Decyzja (test jako strażnik bez dowodu mutacji vs. szukanie konfiguracji, w której
clearUnreachedRiverFlags ma efekt) należy do orkiestratora.
