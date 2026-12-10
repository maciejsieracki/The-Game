# R-WEB-DIAG-BATTLE-S4B-ENGAGE-INVARIANT-VIOLATIONS-Q1 — obrona Operatora r1 (odpowiedź na zarzuty 1–8)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza na kopii poza repo; zero zmian w gra/ i w testach repo)
TEMAT: R-WEB-DIAG-BATTLE-S4B-ENGAGE-INVARIANT-VIOLATIONS-Q1
GOAL: rozstrzygnąć, czy 3 naruszenia niezmiennika „cel nie jest pierwszym wiążącym” w S4b (ziarna 2, 4, 8) to (a) dozwolone przez USTALENIA (wyjątek rydwanów), (b) błąd gry, czy (c) przedistniejące na bazie.

## Wniosek w jednym zdaniu

(b) BŁĄD GRY. Naruszającą jednostką jest Wojownik tyrreński (piechota broniąca, nie rydwan). Cios idzie w zamrożony cel z planu auto-batch (`_resolveAutoBatchAttack`), który nie sprawdza pierwszeństwa wiążącego. Wyjątek „uderz i odskocz” (Z10) dotyczy ruchu rydwanu po ciosie i tego nie tłumaczy. Naruszenia są też w ziarnach 10, 11, 14 (ten sam mechanizm). Łącznie 6 z 16 walk.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ, wykonane. Ziarna 10, 11, 14 zbadane (typ, ścieżka, runda). Wszystkie trzy: naruszający to Wojownik tyrreński (piechota, `isChariot=false`), ścieżka stosu = `_doAttack > _resolveAutoBatchAttack > _resolveAutoBatchMovement` (ta sama co 2/4/8). Zob. tabelę poniżej.
2. PRZYJMUJĘ, wykonane. Tabela ziarno × (kto kogo, runda, kolejność wiążących, typ) dla wszystkich 6 naruszeń, poniżej.
3. PRZYJMUJĘ, wykonane. Rundy podane w tabeli. Odskok: rydwany atakujące mają `chariotHops = 0` we wszystkich 6 walkach (pomiar `stat.chariotHops`). Naruszający (piechota) jest zblokowany wg Z1, więc odskok nie ma zastosowania.
4. PRZYJMUJĘ. Pierwszeństwo wiążącego to Z7 (Q100=A: „bije tego, z którym zwarła się PIERWSZA”). Z6 (Q99=A) dotyczy bitwy ręcznej. Kod: `_engagedLockStep` (battleScene.ts ok. l. 9491–9504) wywołuje `_doAttack(ru, adjacent[0])`, czyli kolejność `engagedWith` = kolejność wstawienia (`_engageMelee`, ok. l. 9480–9481).
5. PRZYJMUJĘ. Tezę „nie zmienia wyniku” wycofuję w tej formie. Poprawkę (w kopii, nie w repo) zmierzono na ziarnach 1–16 (wynik poniżej). Zwycięzca bez zmian w 16/16; długość walki zmienia się w 4/16.
6. PRZYJMUJĘ jako uchybienie procesu. W r1 był jeden commit na końcu, nie po każdym kroku. W tej rundzie też jest jeden commit na końcu (pomiary były jedną sesją); nie nadrabiam tego i nie zmieniam historii.
7. PRZYJMUJĘ z dowodem. Komenda: `git grep -c -E "engagedWith|_engageMelee|_engagedLockStep|_liveEngagers" 1cadf007d -- gra/src` → brak trafień (exit 1). Baza nie ma mechanizmu zwarcia, więc licznik na bazie nie ma danych (`_liveEngagers` nie istnieje; zob. „Baza” niżej).
8. PRZYJMUJĘ. Zakres: wyłącznie S4b (rydwany atakujące, piechota Wojownik tyrreński broniąca), ziarna 1–16, poziom maksymalny (AUTO, prędkość idx 9, trudność ×1,05 symetrycznie, teren Równina, max=300000). NIE ZMIERZONO: S1–S4a, S3, konnica Z9, inne tereny, inne poziomy trudności, bitwy ręczne.

## Tabela naruszeń (kandydat ed46bfefe, kopia poza repo, S4b, poziom maksymalny)

Oznaczenia: „def N” = Wojownik tyrreński (broniący, piechota); „atk N” = Rydwan egipski (atakujący). „Pierwszy” = pierwszy wiążący W ZASIĘGU (Z7). „Wiążące” = `engagedWith` w kolejności wstawienia.

| ziarno | runda | kto bije (typ) | cel zadany | pierwszy wiążący (Z7) | wiążące (kolejność) | ścieżka |
|---|---|---|---|---|---|---|
| 2 | 3 | def0 (piechota) | atk0 (rydwan) | atk2 | atk2, atk0 | auto-batch |
| 4 | 4 | def9 (piechota) | atk2 (rydwan) | atk1 | atk3 (poza zasięgiem), atk1, atk2 | auto-batch |
| 8 | 5 | def4 (piechota) | atk0 (rydwan) | atk2 | atk2, atk0 | auto-batch |
| 10 | 3 | def10 (piechota) | atk1 (rydwan) | atk3 | atk3, atk1 | auto-batch |
| 11 | 3 | def10 (piechota) | atk1 (rydwan) | atk3 | atk3, atk1 | auto-batch |
| 14 | 3 | def0 (piechota) | atk0 (rydwan) | atk2 | atk2, atk0 | auto-batch |

Stos (ten sam dla wszystkich 6): `BattleScene._doAttack > BattleScene._resolveAutoBatchAttack > BattleScene._resolveAutoBatchMovement > step` (zmierzone, nie z raportu).

Rydwany atakujące: `chariotStrikes` 0–4, `chariotHops` 0 we wszystkich 6 walkach. Wiążące nie są piechotą ani konnicą zwarciową, więc `romanHops` i `cavStrikes` = 0.

## Pomiar ziaren 1–16 (kandydat, bez poprawki)

Liczba naruszeń (`wrongTarget`) i wynik: ziarna 2, 4, 8, 10, 11, 14 po 1; pozostałe 0. Rydwany wygrywają 16/16 (żywi atakujący 4, obrońcy 0). Rundy 15–19. `chariotBound` = 0 we wszystkich 16 walkach.

Uwaga do licznika: licznik `wrongTarget` jest w `_doMeleeAttack` i pomija planowanie auto-batch (`_autoBatchPlanning`). Naruszenia wpadają w wykonanie ciosu, więc są liczone (potwierdzone stosem). Dla wszystkich 16 ziaren licznik działa na kandydacie.

## Baza

NIE ZMIERZONO na bazie. Powód: baza 1cadf007d nie ma `engagedWith`, `_engageMelee`, `_engagedLockStep` ani `_liveEngagers` (grep wyżej, 0 trafień), więc probe nie może się na niej uruchomić. Przedistniejące naruszenie wykluczam grepem, nie pomiarem. Dispatch podaje w nagłówku 1cadf007d, w DODATKU origin/main 1a571aee1 — obie bazy bez zwarcia, wynik nie zależy od wyboru.

## Pomiar poprawki (w kopii, nie w repo)

Poprawka testowana tylko w kopii poza repo, jako propozycja do decyzji orkiestratora:

```
// _resolveAutoBatchAttack, przed _doAttack:
const lockFirst = this._liveEngagers(attacker).find(e => this._canStrikeTargetFrom(attacker, attacker.q, attacker.r, e));
this._doAttack(attacker, lockFirst ?? target, done);
```

Wyniki (ziarna 1–16, bez poprawki → z poprawką):

| ziarno | rundy bez → z | naruszenia bez → z | zwycięzca |
|---|---|---|---|
| 2 | 15 → 14 | 1 → 0 | rydwany 4/4 w obu |
| 4 | 16 → 14 | 1 → 0 | rydwany 4/4 w obu |
| 8 | 19 → 19 | 1 → 0 | rydwany 4/4 w obu |
| 10 | 16 → 16 | 1 → 0 | rydwany 4/4 w obu |
| 11 | 16 → 15 | 1 → 0 | rydwany 4/4 w obu |
| 14 | 17 → 18 | 1 → 0 | rydwany 4/4 w obu |
| pozostałe 10 ziaren | bez zmian | 0 → 0 | bez zmian |

Wniosek: poprawka usuwa naruszenia (0 w 16/16), nie zmienia zwycięzcy (16/16 jak wcześniej), zmienia długość walki w 4/16 ziaren (2, 4, 11, 14). NIE ZMIERZONO: skutek na zdrowie i na to, który konkretny wojownik ginie (zmierzone tylko liczby żywych), skutek w innych scenariuszach. Zastrzeżenie: licznik i poprawka celują w ten sam warunek, więc zero naruszeń po poprawce jest częściowo tautologiczne; wynik na rundach i zwycięzcy jest niezależnym odczytem.

## Wniosek w języku gry

- Czy dozwolone przez USTALENIA? NIE. Z7 (Q100=A): broniący Wojownik zwarty z dwoma rydwanami ma bić tego, z którym zwarł się pierwszy. Z10 dotyczy ruchu rydwanu po jego własnym ciosie i nie daje Wojownikowi prawa zmiany celu.
- Skutek dla gracza: w AUTO piechota czasem bije drugiego rydwanu zamiast pierwszego; w 4 z 16 bitew zmienia się długość walki. Zwycięzca bez zmian. To błąd reguły; wpływ na bilans nie został zmierzony w szerszym zakresie.

## Ryzyka i zastrzeżenia

- Zakres: tylko S4b, ziarna 1–16, poziom maksymalny. Pozostałe scenariusze i poziomy NIE ZMIERZONO.
- Baza: NIE ZMIERZONO (brak mechanizmu, zob. wyżej).
- Poprawka: tylko w kopii, zero zmian w repo, bez testów repo (zakaz).
- Proces: jeden commit na końcu rundy, nie po każdym kroku (zarzut 6, przyjęty).

## Uwagi dla orkiestratora (poza zakresem, do decyzji)

- Zwycięstwo rydwanów 16/16 w S4b (AUTO, maksimum) to pytanie o balans, nie o zwarcie. Nie zakładam tematu.
- Sprzeczność bazy w dispatchu (1cadf007d vs origin/main 1a571aee1) do ujednolicenia przy następnej rundzie.

## Pliki

- Kopia pomiarowa: /home/user/vb-s4b-r2 (poza repo), usuwana po zapisaniu tego raportu.
- Surowe wyniki JSON: /tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/ (katalog out z plikami s1–s16, d*, f*, k*).

RUNDY: 2/5 (obrona r1 po FC FAIL)
NASTĘPNY KROK: FC ponownie ocenia obronę; decyzja o poprawce `_resolveAutoBatchAttack` należy do orkiestratora (zgodność z Z7, bez pytania ABC).
TESTY: pomiar S4b ziarna 1–16 na kandydacie (6 naruszeń, zob. tabelę); poprawka w kopii (0 naruszeń, zwycięzca 16/16); baza NIE ZMIERZONO; testy repo NIE uruchamiano (zakaz).
BLOKADY: baza bez mechanizmu zwarcia (brak pomiaru bazy); zakres ograniczony do S4b.
DEPLOY/PUSH: NIE WYKONANO
