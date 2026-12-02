# W7 Liquid Payment Adapter — Operator r2 częściowy

Data: 2026-12-02. Kandydat: `8bd4150ec6c8adac22d19ba0fa1422eba80293d2` (detached, czysty poza lokalnym katalogiem dowodów). Dispatch: `c16a33f41feed0bbee3b2c42264720a8424bcbb9`. Baza: `dc287e5411a1547a474e63bb9e00416fd304275d`.

## Wynik niezależny od Cargo

- Regeneracja `node rust-port/engine/tests/p6_w7_liquid_payment_assets_data/gen-liquid-payment.mjs /workspace/scratch/62ccd77a6698/The-Game` zakończyła się kodem 0; wyjście zapisane w `operator/web-regenerated.json`. Generator sprawdza SHA audytu `73df42e9a622aad1e07d98f24d490092536ada0bc79cc74513d6cd70ad74f26c` i pin WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. Regenerat jest byte-identyczny z zachowaną fixturą; SHA-256 obu `c025a87a691bb1a21e7dcef2ba5a2251175c03b2ef060e3909302ef693b602b6`.
- Read-only przegląd fixtury potwierdza cztery przypadki: suma przed krokiem, treasury bez wpisu, poniżej kroku oraz kolejność katalogu. Są wyraźnie wyodrębnione pieniężne `zloto` i ilościowe `zloto`; koszyk obcego właściciela jest pominięty. Test zapisuje wywołanie obu rzeczywistych planerów, ale nie został uruchomiony bez Cargo.
- Kandydat wobec bazy ma wyłącznie pięć pozycji: nowy adapter, jedną rejestrację w `domain/mod.rs`, odrębny test, generator i fixturę. Stare źródła dyplomacji/testów nie są zmienione (diff allowlisty potwierdza ten zakres).
- W9 i W7 `rust-port/engine/Cargo.toml` są byte-identyczne, SHA-256 `3879b589d0e3a90f37a5dc0fd1c9e765201f17727647eb309b9e3ec37cdc3539`; zachowany W9 lock ma SHA-256 `1f1ba9f71c20bc55ac7ebbfc76224251cc7ed7bf43df536f7171858fc5191564` i może być lokalnie odtworzony po wznowieniu slotu.

## Bramy wstrzymane

Po zmianie priorytetu orkiestratora nie uruchomiono Cargo. `pgrep` nie wykazał Cargo ani rustc; nie ma testu celowanego, fmt, Clippy, mutacji czerwonej ani pełnego engine. Nie deklaruję PASS ani kwalifikacji. Oczekuję jawnego wznowienia slotu po W9 A Evaluator i aktualnym odczycie kolejki 3D.

Dostępne miejsce: `11,180,453,888` B. Nie użyto targetu W9 ani nie zmieniono produktu, locka lub Git. Kandydat pozostał na SHA `8bd4150ec6c8adac22d19ba0fa1422eba80293d2`.

## Hash artefaktów źródłowych

- adapter: `3c70a38b5506ca84220a2e61395bef9dd2b1c87ad6d8d73cdbf20bb28d38a0be`
- `domain/mod.rs`: `160e9af23043c5e709edf53b885a7008a220f1616131b962790865b4826465b6`
- test: `714f33b99acde7acc769b70835909a0ab7139402355a0961129bfe16a5b27ece`
- generator: `833c0e6c62a4314e7ad65b7fc7783bf75bfd5295189e7f0ab7dad166007e5bed`
- fixture: `c025a87a691bb1a21e7dcef2ba5a2251175c03b2ef060e3909302ef693b602b6`
