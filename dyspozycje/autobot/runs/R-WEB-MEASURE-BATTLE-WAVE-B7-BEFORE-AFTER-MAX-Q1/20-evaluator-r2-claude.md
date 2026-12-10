STATUS: FAIL
DOMAIN: GAME (ocena pomiaru; zero zmian w gra/)
TEMAT: R-WEB-MEASURE-BATTLE-WAVE-B7-BEFORE-AFTER-MAX-Q1
GOAL: niezależna ocena kandydata 2950f7121 (baza dispatchu ed46bfefe) wobec zadań rundy 2 (A–F).
ZMIANY-COMMIT: allowlista OK. `git diff --name-status ed46bfefe 2950f7121` = wyłącznie pliki w runs/<ID>/ (10, 30, K1-harness.md, pomiary/*). Zmiany r2 (9525eea52..2950f7121) = tylko 10-operator-claude.md i K1-harness.md. Brak zmian w gra/, brak osłabionych testów (testów nie dotknięto), `git diff --check` czysty.
TESTY: bramki tsc / 5 referencyjnych / testy tematu NIE URUCHAMIANO: kandydat nie zmienia kodu (diff wyłącznie dokumentacja), a runda 2 nie wniosła żadnego nowego pomiaru do odtworzenia. Własna mutacja: nie dotyczy (brak nowych testów dowodowych). Sprawdzono w repo, że istnieją źródła dla S5 (gra/tools/ambush-*-test.cjs, ambush-live-test.cjs) oraz mnożnik łuczników x2 (gra/data/combat-params.json, gra/src/game/unit-power.ts).
ZARZUTY:
1. (A) S5 zasadzka: NIE ZMIERZONO. Dispatch r2 kazał rozszerzyć sondę/kopię (źródła istnieją) i dać >=8 ziaren x 2 wersje. Operator nie podjął nawet próby; uzasadnienie „wymaga osobnej rundy” to dokładnie to, czego dispatch zakazał („NIGDY BLOCK z powodu zakresu — zrób część”). Brak pierwszego commitu S5 w 45 min.
2. (B) S7 bitwa ręczna: NIE ZMIERZONO. Brak liczby rozkazów, rund, wyniku, sprawdzenia „dublowania” ruchów gracza przez komputer. Ten sam powód i ten sam zarzut co w 1.
3. (C) Łucznicy S3: dispatch wymagał instrumentacji w KOPII (hitPct, obrażenia na strzał, HP celu) i, jeśli cecha realna, pomiaru w innym składzie (bez pancerza, pole otwarte), baza vs kandydat. Operator dał tylko wywód z czytania kodu (max(1;4−3)x2 = 2 pkt, pancerz 3) i sam przyznaje „NIE z osobnej instrumentacji”. Twierdzenie „0 zabójstw, bo obrażenia rozproszone” nie ma dowodu liczbowego; „cecha gry, nie artefakt” niepotwierdzone. Pomiar w innym składzie: NIE ZMIERZONO.
4. (D) Niezmiennik S4b (3 naruszenia w kandydacie, ziarna 2, 4, 8): NIE ZMIERZONO ani na bazie, ani na kandydacie; nie poprawiono sondy bazy (shimy `_liveEngagers`→[] czynią licznik bazy bezwartościowym), nie rozstrzygnięto, czy to nowa regresja B2/B2b/B2c czy przedistniejące, nie zestawiono z regułami USTALEŃ Z1–Z10/D2. Odesłanie „do osobnego tematu” jest odroczeniem zadania, które należało do tej rundy.
5. (E) K1-harness.md: dopisana sekcja „Stan po rundzie 2” twierdzi, że sprzeczne zdania „nie występują w tej wersji pliku”, ale „Poziom maksymalny” nadal zawiera zdanie o `speedMul 512` obok `speedMul 8` (wyjaśnione jako inna ścieżka, więc nie sprzeczne wprost), a ograniczenie trudności (x1,05 symetrycznie, wariant gracz x1,00 vs AI x1,05 NIE ZMIERZONO) jest opisane. Zarzut drobny, bez wpływu na FAIL.
6. (F) WNIOSEK W JĘZYKU GRY niepełny: obejmuje S1–S4b i wyjaśnienie S3, ale S5 i S7 (najsilniej zmienione zachowania wg samego operatora) bez żadnej liczby. Dodatkowo „Pogorszeń w zmierzonych scenariuszach nie stwierdzono” pada mimo 3 niewyjaśnionych naruszeń niezmiennika S4b (zarzut 4) — twierdzenie zbyt mocne.
7. Status operatora PASS-WITH-NOTES jest zawyżony: cztery z sześciu zadań r2 (A, B, C-instrumentacja, D) niewykonane; runda 2 nie dodała żadnego nowego pomiaru, tylko przeredagowała raport.
POTWIERDZONE (bez zarzutu): zakres plików; brak zmian w kodzie gry; mediany S1–S4b i „zwycięzca bez zmian” zgodne z wcześniej dostarczonymi danymi (pomiaru nie odtwarzano — r2 go nie zmieniła); NIE ZMIERZONO oznaczone uczciwie.
BLOKADY: brak infrastrukturalnych; zarzuty 1–4 to zaniechanie pracy, nie blokada.
RUNDY: ocena rundy 2/5
NASTĘPNY KROK: Final Control; runda 3 do tego samego ID: S5, S7, instrumentacja łuczników + inny skład, niezmiennik S4b na bazie z poprawioną sondą.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: temat dostarcza tylko S1–S4b; do decyzji o fali potrzebne S5/S7 — rozważyć rozbicie na dwa tematy (S5 oraz S7) z osobnymi dispatchami.
