# R-WEB-GRAFIKA-BRAZ-20261230-G9 — raport Evaluatora, runda 3

STATUS: PASS-WITH-NOTES (Obrona niepotrzebna: nie znalazłem wad wymagających poprawki)

DOMAIN: GAME

TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G9

GOAL: modele „Galera” i „Wieża oblężnicza” w jakości co najmniej 5–6/10, klockowe jak F1041. Ocenę liczbową
wystawia właściciel.

Oceniany commit: `fa84b424b369d2eb984a359d81f2bde22335f4ca` (kod rundy 3 w `699e7d79e`), baza tematu
`a7150ee5e` (merge-base zgodny), baza rundy `e5b069e44`.

## ZMIANY/COMMIT

Niczego nie poprawiałem i nie commitowałem. Dodałem tylko ten plik (niecommitowany).

- Diff `a7150ee5e..fa84b424b` w `gra/`: trzy nowe `braz-g9-*.ts`, usunięty `galera-model.ts` (w `gra/src`
  i `gra/tools` nie ma do niego odwołań), `units.ts` (routing i komentarze), `jednostki-p57-wlocznie-machiny.ts`
  (usunięta stara wieża), nowy `braz-g9-modele-test.cjs`, zmieniony `zelazo-katapulta-real-render-test.cjs`.
  Poza tym tylko katalog runu. Zgodne z allowlistą. `gra/data` bez zmian. `git diff --check` czysty.
- Diff kodu rundy 3: skala wieży 0,93 → 0,91 z komentarzem oraz warunek H13 dla wieży. Nic więcej.

## Ustalenia Final Control r2 — zmierzone samodzielnie

1. H8 (wysokość wieży na ekranie): naprawione. Z kamery gry wieża 226 px, Katapulta 228 px, Taran okuty
   257 px, Taran 275 px. Na bazie wieża miała 217 px. Próg H8 bez zmian, H8 PASS. Wysokość modelu
   0,740·HEX_R, liczby w `opisy-jednostek.md` poprawione.
2. H13 (warunek dla wieży): naprawione. Po moim chwilowym skierowaniu `buildSiegeTower` do `buildCatapult`
   (cofniętym) wieża ma 48 meshy i `ok=false`. Na kodzie ocenianym wieża ma 4 meshe i `ok=true`.
   H13 nadal czerwony wyłącznie przez Tarana (13 meshy, próg > 40), tak samo jak na bazie.

## TESTY (własny świeży worktree na `fa84b424b`, `npm ci` poza repo, z `gra/`)

| Test | Wynik |
|---|---|
| `tsc --noEmit -p .` | exit 0 |
| `zelazo-katapulta-real-render` | po: 20/2 (H13, M2); baza: 20/2 (H13, M2) |
| `braz-g9-modele` | WSZYSTKO PASS |
| `memory-unit-static-merge`, `small-part-lod`, `unit-renderer-overlay-sync` | 9/0, 24/0, 17/0 |
| `material-pool`, `model-pool`, `geometry-pool --gra` | 7/0, 6/0, 18/0 |
| `commander-star-emblem`, `unit-info-card-contract`, `commander-unit-label` | 12/0, 23/0, 5/5 |
| `siege-tower-breach-everywhere`, `battle-siege-machines-walls` | 47/0, 13 scenariuszy OK |
| `siege-engines-built-during-siege`, `siege-storm-needs-machines` | 33/0, 18/0 |
| `battle-commander-star` (+ reset), `general-hex-ring-outline` | 17/0, 10/0, 28/0 |
| `unit-owner-emblem-ring-civ-color`, `battle-side-colors-3d`, `naval-water-access-gate` | 15/0, OK, 40/0 |
| `battle-attack-dir-per-selection`, `battle-cap-500`, `battle-initial-placement-runtime` | exit 0 |
| `unit-recruit-nazwa`, `unit-deferred-reveal-dim`, `map-lakes-no-ships` | 17/0, 19/0, 40/0 |
| `ambush-deploy-scene`, `battle-dead-unit-disappearance-browser` | 26/0, exit 0 |
| `zelazo-*-real-render`: falanga, mezopotamia, super-rzym-grecja | 50/0, 72/0, 92/0 |

Czerwone testy sprzed tematu (nie wynikają z diffu):

- `zelazo-*-real-render`: celtowie miecznik/rydwan 81/1, soldurii/gaesatae 41/1, germanie 79/1, jeździec
  z oszczepami 55/2, konnica asyryjska 30/1. To asercje danych z `units.json`; na bazie te same wyniki.
- `zelazo-slowianie-zulusi` 74/1 i `zelazo-srodziemnomorze` 82/1: też asercje danych `units.json` (0a, 0d:th).
  Na bazie ich nie uruchamiałem; `gra/data` jest bez zmian.
- `civpedia-jednostki-j1` 147/15 i `j2` 148/10: te same liczby na kodzie bazy.
- `unit-card-3d-preview-coverage`, `unit-info-card-entitycard-migration`: nie budują się (brak loadera
  `.webp` w teście), tak samo na bazie.

Harness Operatora (`sheets,lineup,colors,stats,changed,close,battle`), zbudowany i uruchomiony od nowa:

- 12 z 12 zrzutów w katalogu runu ma 0 pikseli różnych (próg 16) od moich; JSON-y różnią się tylko czasami;
- Galera: 4 draw calle, 32 760 trójkątów (było 12 i 740); wieża: 4 i 24 702 (było 7 i 656);
- wysokość 0,720 i 0,740·HEX_R;
- 75 jednostek: 73 bez zmian, zmienione tylko „Galera” i „Wieża oblężnicza”; kolor gracza jak w raporcie.

Obejrzałem arkusze przed/po obu jednostek i zestawienie: oba modele są wyraźnie bogatsze od starych, klockowe,
z załogą i czytelnym kolorem gracza.

## Uwagi (bez wymogu poprawki)

- `gra/tools/zelazo-katapulta-real-render-test.cjs:558`: komentarz przy H8 nadal podaje 217 px dla wieży,
  dziś jest 226 px.
- Zapas H8 to 2 px (226 wobec 228). Powiększenie wieży albo zmniejszenie Katapulty o więcej zaczerwieni H8.
- H13 jest czerwony przez Tarana, więc mutacja M13 nie dowodzi nietautologiczności H13. Stan sprzed tematu.
- `opisy-jednostek.md:16` podaje ok. 0,96·HEX_R długości i 0,55 z wiosłami; zmierzone 1,14 i 0,70.
- `braz-g9-wieza.ts`: komentarz mówi o strzelcu w prawym okienku, pętla tworzy dwóch.
- Trójkąty ok. 44× (Galera) i 38× (wieża). Przy 200 żetonach bez LOD jest 3,6–5,7 mln trójkątów, a czas klatki
  w SwiftShader rośnie z ok. 80 ms do 650–770 ms (renderer programowy, nie mówi o czasie na GPU). Draw calle
  spadają. Czy wzrost jest rażący, rozstrzyga właściciel.
- Łódź zaokrętowanych (`attachEmbarkBoat`) patrzy w -Z, Galera w +Z. Łódź nie należy do tematu.
- NIE_ZMIERZONO: prawdziwe GPU, urządzenie właściciela, natywna aplikacja Tauri;
  `hotseat-etap6e-render-noop` (uruchomiłem i przerwałem po ok. 20 min, dotyczy `main.ts`);
  `memory-static-ascii-bundle` i `map-models-scale-2x` (nie uruchamiałem w tej rundzie).

BLOKADY: brak.

RUNDY: 3/10.

NASTĘPNY KROK: Final Control, potem ocena właściciela. Port do Rust dopiero po akceptacji weba.

DEPLOY/PUSH: NIE WYKONANO
