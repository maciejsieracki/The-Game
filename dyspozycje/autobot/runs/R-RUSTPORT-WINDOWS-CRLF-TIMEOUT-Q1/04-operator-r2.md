# Operator r2 — R-RUSTPORT-WINDOWS-CRLF-TIMEOUT-Q1

STATUS: PASS
DOMAIN: INFRA/RUST
RUNDY: 2/5
DEPLOY/PUSH: NIE WYKONANO

## Poprawka po Final Control r1

Krok `Checkout` jobu Windows otrzymuje przez środowisko Git:

- `GIT_CONFIG_COUNT=1`,
- `GIT_CONFIG_KEY_0=core.autocrlf`,
- `GIT_CONFIG_VALUE_0=false`.

Konfiguracja obowiązuje podczas actions/checkout, więc pliki assetów i
manifest pozostają bajtowo zgodne z blobami Git używanymi przez walidator
rozmiaru i SHA. Job Linux pozostaje bez tej konfiguracji.

Nowy kandydat zostanie zbudowany od zdalnego `e383b8da...` i nie obejmie
raportów 09–11 poprzedniego tematu. Zakres refa będzie równy literalnej
allowliście dispatchu.

Parser toleruje oba rodzaje końców linii, regresja sprawdza ostatnią kolumnę,
a oba timeouty pozostają równe 45 minut. Polecenia, runnery, toolchain,
manifest, assety i logika gry są niezmienione.

BLOKADY: brak dla Evaluatora r2
NASTĘPNY KROK: zbudować czysty commit-object, Evaluator r2, Final Control r2
