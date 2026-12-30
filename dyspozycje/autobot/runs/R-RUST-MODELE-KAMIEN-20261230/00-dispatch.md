# R-RUST-MODELE-KAMIEN-20261230 — dział D1 (renderer), PRIORYTET

Prośba właściciela (2026-12-30): „Przenieś te modele epoki kamienia do Rust 1:1”.

GOAL: modele jednostek epoki kamienia w `rust-port/renderer` wyglądają 1:1 jak nowe modele webowe z F1041.

Źródło (web, obowiązuje ta wersja zamiast pina 07d2fbd72 dla tych jednostek): commit `a3e12ef35` na `main`
(`git show a3e12ef35`), pliki `gra/src/render/`: kamien-bazowe-opus5.ts, kamien-lucznicy-opus5.ts, kamien-inka-opus5.ts,
kamien-zulu-taran-opus5.ts, kamien-roblox-g1.ts, kamien-avatar-g2.ts, kamien-ksztalty-g3.ts, braz-rydwan-woly-opus5.ts.
Opisy i zrzuty: katalog runu R-WEB-GRAFIKA-KAMIEN na main (opisy-jednostek.md, zrzuty/).

Allowlista: rust-port/renderer/** (bez src-tauri), tools/web_compare, ten katalog runu. `gra/**` tylko do odczytu.

Kryteria końca: wszystkie jednostki zmienione w a3e12ef35 (11 wg rejestru F1041) przeportowane; kolory gracza działają;
testy renderera i sceny web_compare jednostek zielone względem webu z a3e12ef35 (bez obniżania progów); zrzuty web/Rust
obok siebie dla każdej jednostki; raport AutoBot ze statusem.

Model: Sonnet 5.6, effort HIGH (wszystkie role), bardzo szczegółowe opisy i zrzuty referencyjne. Praca w częściach
A (bazowe: wojownik, łucznik, oszczepnik, zwiadowca) i B (reszta).
