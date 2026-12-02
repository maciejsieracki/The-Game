# #424 A · Evaluator r1/5

## Werdykt

Lista zarzutów: 2. Nie stwierdzam jeszcze różnicy produktu; stwierdzam braki w dowodzie operatora. Niezależny check gotowej binarki przeszedł (`rc=0`), a log powtórki ma SHA-256 `cfaed4ed022f6fdc4ba9e86f3d3746fa7644c60ac49e6cea3cabde0e2c997236`, identyczny z `424-a-operator/prod-probe.log`.

## 1. WEB nie jest przypadkiem porównywalnym z Rust

Operator nazywa `web-probe.json` „rzeczywistą formułą”, ale `web_probe.mjs` uruchamia izolowane stuby z ręcznym `r01=0.99/0.10`, `hitPct=70`, HP `20` i obrażeniem `58` (`424-a-operator/01-operator-r1.md:11-20`). Rust mierzy natomiast produkcyjną scenę `rt_mur_machiny_wylom`, w której wybrane przypadki mają odpowiednio `(Defender[1], Attacker[2], hitPct=39, roll=16.185780870728195)` oraz `(Attacker[5], Defender[1], hitPct=40, roll=61.068209051154554)` (`01-operator-r1.md:24-36`). To są nierównoważne sceny i izolowana zgodność nie dowodzi parytetu wymaganego przez dispatch.

### Korekta i dowód

Uruchomiłem przypięty generator WEB bez Cargo:

```text
WIRING_A_TRACE=rt_mur_machiny_wylom \
TYPESCRIPT_JS=/workspace/scratch/9487178d8043/taurus-422-r2-check/node_modules/typescript/lib/typescript.js \
node rust-port/engine/tests/p6_k5loop_wiring_a_gen.mjs
```

Ślad `424-a-evaluator/web-scene-key-events.log` pokazuje dla tej samej sceny i strumienia RNG:

- `T 139248 ... BLOW d1...->a2... ranged=true dmg=2` oraz `DMG a2 2`;
- `T 149328 ... BLOW a5...->d1... ranged=true dmg=0`, bez `DMG`.

Odpowiada to Rustowi: `SHOT t0=138864 ... land_at=139248` + `DAMAGE t0=139248 ... dmg=2`, oraz `SHOT t0=148944 ... land_at=149328` bez `DAMAGE` (`424-a-operator/prod-probe.log:34-45`). Niezależny ślad zamyka brak porównywalności, lecz operator powinien dołączyć ten samoscenariuszowy WEB trace i jawnie porównać parę, czas, wynik i HP; bez tej korekty jego `PASS` był przedwczesny.

## 2. `BlowRecord` przypisano do pocisku wyłącznie po parze jednostek

`associate.mjs` robi `findIndex` po samym `(attacker,target)` i numerze użycia (`associate.mjs:6-11`); nie ma czasu rozstrzygnięcia ani identyfikatora pocisku. Ta para powtarza się w sesji: `Attacker[5] -> Defender[1]` występuje jako co najmniej trzy rekordy z różnymi rzutami (`prod-probe.log:10,13,15`), a pociski tej pary występują przy `landAt=149328,155712,162800` (`prod-probe.log:45,49,51`). Ponadto `BlowRecord` w produkcie nie ma pola czasu (`rust-port/engine/src/domain/siege_tactics_loop.rs:1793-1807`), a sonda wypisuje wszystkie rekordy, a dopiero potem akcje; z samego `prod-association.json` nie wynika więc, że rekord `index=8` zakończył właśnie pocisk `landAt=149328`.

### Korekta

Dowód powinien być interleaved w jednym przebiegu producenta: przy emisji `Shot` nadać numer lotu, przy `complete_shot` zapisać ten sam numer, `call_now/landAt`, strzelca, cel, `hitPct`, `roll`, `dmg`, HP i ewentualny `Damage`; następnie asercja `decision_time == landAt` oraz brak `Damage` dla miss. Alternatywnie trzeba przynajmniej zachować porządek wykonania i indeks `BlowRecord` przy każdym `Shot`, zamiast `findIndex` po parze. Obecny log potwierdza wybrane wartości i czasy, ale nie dostarcza takiego bezpośredniego wiązania.

## BattleAction / DTO

Nie kwalifikuję osobnego zarzutu za nazwanie DTO: sonda używa `BattleAction` producenta, a nie twierdzi, że to już DTO. Mapper istnieje osobno (`siege_tactics_actions.rs:606-614`), lecz nie był potrzebny do samego dowodu producenta.

