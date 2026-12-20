# TAURI-PISMO-ZDAWCZE — CIV1–CIV4

**Stan: 20 grudnia 2026, 07:47 czasu polskiego. Odbiór tylko do odczytu. Bez START.**

To przekazanie nie jest wydaniem, kodem do scalenia ani upoważnieniem do działania w Claude Code. Cztery tory pozostają osobne. Odbiorca sprawdza samą kompletność, rozmiary i SHA-256. Nie stosuje patchy, nie zmienia gałęzi roboczej, nie uruchamia testów, builda, CI, AutoBota, PR ani wdrożenia. Decyzja o dalszej pracy należy do właściciela po odbiorze.

## Materiały wejściowe

| Paczka | HANDOFF i zawartość | Stan |
|---|---|---|
| `CIV1-HANDOFF.zip` | `HANDOFF-CIV1.md`; `01-full-civ1.patch`, `02-civ2-session-generation.patch`, `03-civ1-client-envelope.patch`; `MANIFEST.txt` | Obowiązuje wariant trzech patchy, bez patcha łączonego. Commit bazowy `49078c976cfc27964b7eb9c1223baf1ff9ee4343`; kolejno drzewa `13672f45e9e4bb5f50673d5170432f0624c5420b`, `d74167354c1ef22ccc27175dda2b0594283ec7d6`, `fd8e8952ae9b263da55704eae4469debce815d1f`. Finalne drzewo odtworzone wcześniej statycznie; nie jest commitem ani dowodem native. |
| `CIV2-HANDOFF.zip` | `HANDOFF-CIV2.md`; `01-CIV2-backend-cumulative.patch`, `02-civ2-session-instance.incremental.patch`; `MANIFEST.txt` | Ta sama baza commit 49078c976…, najpierw backend, potem sessionGeneration. **BRAK** exact seed/map 1 682 B i potwierdzonych pełnych drzew po dwóch krokach w samodzielnym wariancie. Przyrost sesji jest już w finalnym CIV1; nie stosować ponownie. |
| `CIV3-HANDOFF.zip` | `HANDOFF-CIV3.md`; `01-CIV3-08-prerequisites-fd8e8952.patch`, `02-production-render-connector.patch`, `03-render-connector-defense.patch`; `mapa/visible-map-on-R4.patch`; `test-only/first-frame-content-102fb.patch` i oryginalny `test-only/CIV3-08-r2-manifest.txt`; `MANIFEST.txt` | Łącznik na bazie commit 49078c976… do tree `078e6c5f8b3d2777361b9d504c908a04427c3889`. Po samym kroku 02 brak potwierdzonego pełnego tree. Mapa tylko na oddzielnym tree R4 `a1535d809131fa5f01ca8b2cc096b5fae8464d67`, wynik `a0e8c1bf0f67769f216e5c86847f68c58cb01a11`. Zmienia tylko `src-tauri/frontend-v2/src/main.ts` i `src-tauri/frontend-v2/src/rendering/{visibleMap.ts,visibleMap.test.mjs}`. Alternatywa test-only: commit `102fb07d79b5a4244c827b181d61ee6bf58ad52e`, nie łączyć z mapą. |
| `CIV4-HANDOFF.zip` | `HANDOFF-CIV4.md`; recepta `windows/civ4-r1-windows-exact-entry.md`; `r4/civ4-p7.4-R4.patch`; `p513/01-a19e3e4.patch`, `p513/02-a740f393.patch`; `MANIFEST.txt` | R4 osobno: 49078c976… → `a1535d809131fa5f01ca8b2cc096b5fae8464d67`. P5.13 osobno: `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70` → `a19e3e4f697836860ff702f5ac448206e0cfa990` → `a740f39362baa36394b2fcf1b2089adf5088e6f0`. Recepta z 14 XII przeszła odbiór dokumentu, nie build ani test natywny. |

Dokładne bajty i pełne SHA-256 są w `MANIFEST.txt` każdego archiwum. W tabeli rozróżniamy commit od identyfikatora tree. Historyczna baza i oczekiwane tree nie są tym samym co potwierdzenie odbioru w Claude. F1005 `b8e312917fc6b22124ba370b34c3f37d22e50e26` może służyć wyłącznie jako odniesienie dokumentacyjne. GitHub wykazuje rozbieżną historię obu baz Tauri względem F1005.

## Zmiany po 14 XII, 01:11 PL

Punkt odniesienia: [REJESTR-RUST.md w commicie bff21b090b8ad565e8a5fe92ac14c16d9370b489](https://github.com/maciejsieracki/The-Game/blob/bff21b090b8ad565e8a5fe92ac14c16d9370b489/dyspozycje/rust-port/REJESTR-RUST.md), gałąź `docs/tauri-autobot-register-20261212`. Ostatni wpis zalicza dokument Windows, nie P5.13-P produktu. Nie przypisujemy po tej dacie powstania commitów i patchy, które już wtedy istniały.

- **CIV1 / CIV2:** 19 XII rozdzielono i ponownie zweryfikowano materiał odbiorczy: trzy przyrosty do finalnego CIV1 oraz samodzielny backend i identyfikację sesji CIV2. WORLD pozostał wcześniejszym, odrębnym checkpointem. Przekazanie nie dowodzi nowej kompilacji ani pomiaru native.
- **CIV3:** po wpisie z 14 XII zachowano odrębną poprawkę mapy i potwierdzono statycznie rekonstrukcję R4 → `a0e8c1bf0f67769f216e5c86847f68c58cb01a11`. Historyczny test-only 102fb nie został scalony z produktem. Linux zatrzymał się na kwalifikacji bibliotek GTK/WebKit, bez zaliczenia kompilacji/linkowania finalnego kandydata.
- **CIV4:** po wpisie zawężono i zabezpieczono wejście R4 oraz receptę dalszej izolowanej rekonstrukcji. W starszym przebiegu na innym etapie odnotowano debug build, ale nie dostępny artefakt EXE ani natywny test UI. Następna odrębna kwalifikacja wymaga runtime WebView2 faktycznie wybranego przez okno i zgodnego drivera; bez takiej zgody nie uruchamiać.
- **Wykonawcy:** ostatnie dostępne tury CIV1, CIV2, CIV3 i CIV4 zostały zakończone. Nie ma potwierdzonego aktywnego wykonawcy odczytanych torów ani rozpoczętej sesji Claude. To nie jest automatyczna zgoda na przejęcie: odbiór bez START i bez równoległej implementacji.

## Braki i granica odbioru

Nie odzyskano exact patcha seed/map (1 682 B, SHA-256 `30295ab60b8bf1c5ffec00f742624a6fcac011c459d149c0b4b7031be2bf6869`). Dla samodzielnych kroków CIV2 i pośredniego kroku 02 CIV3 tam, gdzie nie ma pełnego potwierdzonego drzewa, wprost wpisano BRAK. Nie odtwarzano braków ani nie zastępowano wersją podobną. Brak końcowego natywnego PASS P7/P8, zatwierdzonego buildu, mapy i pierwszej ramki potwierdzonych w tej samej sesji na finalnym kandydacie. 

Odbiór: odczytać pismo i cztery MANIFEST.txt, porównać bajty i SHA-256 oraz zapisać osobne **OK do odczytu / BRAK / NIEZGODNOŚĆ** dla każdego toru. Nie nakładać patchy w tym odbiorze.

