# R-WEB-GRAFIKA-KAMIEN-20261230-G3 — Final Control, runda 3

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G3
GOAL: Łucznik egipski, Łucznik sumeryjski i Rydwan (woły) w grze webowej mają grafikę o jakości wzorcowego wojownika (potem ROBOCZA i port Rust 1:1).
ZMIANY/COMMIT: brak (Final Control nie poprawia i nie commituje). Oceniany `8b24eacc04680dfd968b63f67ac2c01aaec87a10`, baza `0eca8e685` (= merge-base i origin/main po `git fetch origin main`).

## Werdykt
Kryteria końca sprawdzone na świeżym worktree i własnym harnessie są spełnione. Kluczowe tezy raportów Operatora,
Obrony i Evaluatora potwierdzone, fałszywej tezy nie znalazłem. Kolejna runda Obrony nie jest potrzebna.

## Zmierzone ponownie
- Zakres: 3 pliki (`braz-rydwan-woly-opus5.ts`, `kamien-lucznicy-opus5.ts`, nowy `kamien-ksztalty-g3.ts`) = allowlista G3.
  `git diff --check` czysto. Eksporty obu starych plików bez zmian. Worktree `gk-G3` czysty.
- Gra woła te buildery: pomiar szedł przez `buildUnitModel` z nazwami jednostek (`units.ts:1621`, `:2197`, `:2412`).
- Figurka, baza -> teraz:

  | Jednostka | meshe | trójkąty | draw calls (40 szt.) | klatka ms | budowa 40 szt. ms |
  |---|---|---|---|---|---|
  | Egipski | 86 -> 3 | 1032 -> 28964 | 3434 -> 120 | 91 -> 289 | 44 -> 281 |
  | Sumeryjski | 95 -> 3 | 1136 -> 24604 | 3796 -> 120 | 77 -> 227 | 18 -> 263 |
  | Rydwan | 108 -> 4 | 1496 -> 30042 | 4315 -> 160 | 77 -> 287 | 71 -> 269 |

  Chromium headless, SwiftShader, 600x600, mediana 10 klatek, ścieżka bez zewnętrznego scalania (jak w bitwie).
  `perTokenGeos` puste, geometrie wspólne między figurkami, tablice LOD 354 / 303 / 437 części, korzeń w skali 1,
  stopy i koła na y = 0, kolor gracza poprawny dla trzech kolorów.
- `tsc --noEmit -p` (kopia `gra/` poza repo, `npm ci`): rc=0. Z `--noUnused*` brak trafień w plikach G3.
- `memory-static-geometry-pool-test` 18/0, `memory-static-model-pool-pixel-test` 6/0,
  `memory-static-material-pool-pixel-test` 7/0, `small-part-lod-test` 24/0, `memory-unit-static-merge-test` 9/0,
  `rydwan-konnica-x2-test` PASS, `unit-renderer-overlay-sync-test` 17/0,
  `unit-deferred-reveal-dim-real-render-test` 19/0.
- Przenikania (własne próbkowanie powierzchni, test parzystości promienia):
  - lejce: tylko pięść woźnicy, kółko na jarzmie i boczne paski kantarów; łby, rogi, uszy, karki, jarzmo: 0;
  - ten sam detektor na `a4094fe45` wykrywa lejce w łbach i rogach, a na `8b24eacc0` już nie;
  - oszczep woźnicy: tylko pięść; łuki, cięciwy, strzały: tylko pięści;
  - kołczan rydwanu: tylko końce rzemieni mocujących w plecionce; woły, woźnica, koła, skrzynia: bez wzajemnych
    przenikań (poza zamierzonym chwytem);
  - kołczan egipski: tylko własny kościany guzik rzemienia; najmniejszy odstęp od głowy 0,025 j.a. (na `a4094fe45`
    wchodził w loki i opaskę).
- Zrzuty przed/po (przód, tył, boki, skos, widok 52°, zbliżenia): styl zgodny z `wojownik-fable-opus-sonnet.png`,
  broń w pięściach, tył dopracowany, kolor gracza czytelny.
  Komplet ze stanu końcowego: `16-final-control-r3-{egipt,sumer,rydwan}-przed-po.png` (góra baza, dół `8b24eacc0`;
  kolejno: przód, tył, lewa, prawa, skos, widok z góry 52°, skos z tyłu).

## Uwagi (nie blokują)
1. Koszt klatki w renderze programowym rośnie ok. 3-4 razy przy 40 figurkach, a budowa 40 figurek do ok. 0,26-0,28 s.
   Prawdziwe GPU: NIE_ZMIERZONO. Orkiestrator powinien to sprawdzić przed ROBOCZĄ łącznie dla G1-G3.
2. Kołczan sumeryjski lekko wchodzi w narzutę, pas, węzeł i frędzle na plecach (w tułów 0).
3. Cięciwa w widoku z przodu biegnie przed okiem i ustami obu łuczników (geometrii głowy nie przecina).
   Komentarz w nagłówku `kamien-lucznicy-opus5.ts` („twarz odsłonięta”) mówi więcej, niż widać w modelu.
4. Ogolona głowa Sumeryjczyka i woźnicy z góry czyta się jak czapka.
5. Rydwan ma 30042 trójkąty (budżet „ok. 30 tys.”).
6. Uruchomionej gry i Tauri nie sprawdzano (NIE_ZMIERZONO); dowód wizualny z harnessu, zgodnie z dopiskiem 1.
7. Commity są tylko lokalnie (`wip-gk-G3`); orkiestrator powinien zapisać `refs/keep` i gałąź przed sprzątaniem.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: integracja orkiestratora (G3), potem decyzja o ROBOCZEJ razem z G1-G2
DEPLOY/PUSH: NIE WYKONANO
