# PLAN-I18N (źródło: R-CLAUDE-I18N-ROZPOZNANIE-20261221, FC PASS-WITH-NOTES, baza 4f7975c41; ECHO E1–E4)


```markdown
# PLAN-I18N — kod po angielsku i lokalizacja (Fluent), 2026-12-21

Źródło: R-CLAUDE-I18N-ROZPOZNANIE-20261221 (raport operatora, pomiary w nim). ECHO E właściciela z 2026-12-21.

## Zasady
1. Nowy kod: identyfikatory, komentarze, komunikaty logów i nazwy plików po angielsku. Nazwy z weba zachowujemy TYLKO jako `// web: <polska nazwa> (<plik:linia pinu>)` w komentarzu.
2. Teksty dla gracza tylko przez klucze Fluent (`locales/<lang>/*.ftl`); PL = dosłownie z weba; EN = szkic + akceptacja właściciela (`en` z flagą `# TODO-EN-REVIEW` do akceptacji).
3. Stare moduły na EN etapami, moduł po module, bajt w bajt (zachowanie, sejw, wektory, hashe niezmienione); każda zmiana nazwy pola serde dodaje `#[serde(rename = "<stare>")]`.
4. Język NIE wpływa na silnik ani na sejw. Sortowanie deterministyczne silnika zostaje niezależne od języka.
5. Klucze tożsamości w danych/sejwie (nazwy PL jednostek, technologii, cywilizacji) NIE są zmieniane; tłumaczone jest tylko wyświetlanie przez klucz `unit-<slug>`, `tech-<slug>`, `civ-<slug>` (slug = `stripDiacritics`).
6. Lint CI (KOD-EN-REGULA): na dodanych liniach w diff względem bazy PR odrzuca (a) ogonki w kodzie/komentarzach/literałach poza `locales/`, `tests/**/vectors`, `data/` i allowlistą, (b) identyfikatory zawierające polskie rdzenie ze słownika `tools/i18n/pl-stems.txt`, (c) nowe literały UI w TS poza `t()`; początkowo ostrzeżenie, po KOD-EN-REGULA-B twardy błąd.

## Kolejność tematów (A/B; jedna część naraz, B po integracji A)
| # | Temat | Część A | Część B | Zależności / kolizje |
|---|---|---|---|---|
| 1 | I18N-SLOWNIK | słownik PL↔EN dla ~450 nazw (jednostki, budynki, technologie, cywilizacje, cuda, surowce, tereny, epoki, ustroje, UI-rdzeń) + zasady stylu (tabela do akceptacji) | akceptacja właściciela (ABC) i zamrożenie słownika | brak; blokuje 6–8 |
| 2 | KOD-EN-REGULA | tools/i18n/pl-stems.txt, skrypt lint (tryb ostrzeżeń, diff-based), reguła w README/dispatchach | podpięcie do CI (rust-engine/frontend-v2) w trybie twardym dla nowych linii | brak kolizji; robić jako pierwszy kod |
| 3 | I18N-INFRA | A: crate `civ-i18n` (fluent-bundle 0.16, unic-langid, langneg, include_str!), `locales/pl+en`, testy parytetu kluczy | B: front `@fluent/bundle 0.19.1`, helper `t()`, odświeżanie widoków, `tools/check-ftl.mjs`, `npm run check` | niezależne od mapgen/AI (nowe pliki) |
| 4 | I18N-WYBOR-JEZYKA | A: model ustawień (plik w katalogu konfiguracji Tauri; komendy get/set), język systemu, fallback EN | B: ekran startowy + sekcja Ustawień, przerysowanie, test harness | po 3; front newGameFlow/mainMenu (kolizja z USTAW-*) |
| 5 | I18N-TEKSTY-UI | podział na paczki wg katalogów ui/ (cityPanel, diplomacy, hud/empire, newGame/menu, reszta) — codemod `tools/i18n-codemod.mjs` + nowa warstwa manifestu (p. R1) | kolejne paczki; liczebniki → selektory | po 1,3; kolizje z równoległymi zmianami tych samych plików frontu |
| 6 | I18N-TEKSTY-SILNIK | A: `reason`/błędy mostu → kod + argumenty (addytywne pole, CONTRACT_VERSION bez zmian), front tłumaczy | B: nazwy z danych → klucze `unit-/tech-/civ-/building-…`, treści długie do `content-*.ftl` | po 1,3,5; dotyka diplomacy.rs, bridge.rs, view-model (kolizja z TILE-YIELD-DTO, PM-DISPLAYNAME) |
| 7 | KOD-EN-MODULY | kolejne paczki wg p. „Kolejność przemianowania” | … | patrz niżej |
| 8 | I18N-TEST-PL-EN | harness newgame w PL i EN, brak ⟦kluczy⟧, snapshot PL == przed | CI | po 4,5,6 |

## Kolejność przemianowania (KOD-EN-MODULY), od najmniej ryzykownych
1. renderer/models (braz→bronze, kamien→stone, zelazo→iron, drewno→wood, p3b.rs; 784 id, prawie bez serde): paczki po katalogach.
2. view-model (81 id) + src-tauri (18) + client (27) — razem z TS `viewmodel/*` po obu stronach kontraktu (jeden temat, atomowo).
3. engine/src/domain w kolejności od modułów o najmniejszej liczbie polskich identyfikatorów (tier 1–10, 103 pliki, ≈ 400 id), potem tier 11–50 (59 pl.), na końcu tier >50 (29 pl., ≈ 2 800 id) w paczkach ≤ 10 plików.
4. engine/src/data/*.rs (2 430 id): mechanicznie, z `#[serde(rename)]` na każdym polu (kontrola: serializacja bajtowo identyczna).
5. engine/tests (3 959 id w 374 plikach): na końcu, razem z modułem, który testują; nazwy plików testów z polskim członem (81) przemianować dopiero na końcu.
6. Pliki modułów z polską nazwą (okolica.rs, zapis_loader.rs, turn_economy_inputs_podzial.rs, ai_zakup_jednostki.rs): ostatnie (176 testów ma `#[path]`).
Wstrzymanie (kolizje, aż do integracji): mapgen/* (53 pl., 226 id; tematy MAPGEN-M07C…E2, M08, M13, M18), ai_*/turn_*/playable.rs/bridge.rs (TURA-AI-A/B, SESJA-AI, USTAW-*), city_view/DTO (TILE-YIELD-DTO, PM-DISPLAYNAME).

## Bramki każdej paczki przemianowania
`cargo fmt --check`, `cargo clippy -D warnings`, `cargo test` (cały pakiet crate), porównanie hashy wektorów (bez zmian w plikach `*vectors*`/`fixtures`), `git diff` = tylko tokeny identyfikatorów (skrypt `tools/i18n/rename-check.mjs`: po zastosowaniu mapy rename do starego pliku wynik == nowy plik), brak zmian w `gra/`, test round-trip serde.

## Ryzyka
R1 Pinowane kopie weba (pin-manifest 426 plików): wyciągnięcie tekstów łamie `verify-pin-copies`. Rozwiązanie: codemod deterministyczny `pin → port` + manifest drugiej warstwy (sha256 pin, sha256 po codemodzie); weryfikator sprawdza, że codemod(pin) == plik.
R2 Nazwy-klucze (jednostki/technologie/cywilizacje po polsku) — nie zmieniać kluczy, tylko wyświetlanie.
R3 Wektory/hashe — zakaz regeneracji; rename tylko z `serde(rename)`.
R4 Dwa źródła `.ftl` (crate vs front) — jedno źródło + skrypt kopiujący + test parytetu.
R5 Odświeżanie ~200 paneli po zmianie języka — wariant minimalny: zmiana języka = przeładowanie widoku/aplikacji.
R6 Treści długie (≈ 2 000 opisów) — EN może długo być szkicem; fallback PL jawnie oznaczony.
R7 Równoległe tematy dotykają tych samych plików — przemianowanie tylko po integracji kolidujących tematów; reguła „nowy kod EN” działa od razu.
```

