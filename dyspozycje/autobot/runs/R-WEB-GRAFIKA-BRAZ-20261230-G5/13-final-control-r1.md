# Final Control r1 — R-WEB-GRAFIKA-BRAZ-20261230-G5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G5
GOAL: modele sześciu jednostek brązu (mykeński, Sherden, khopesh, Medżaj, tyrreński, szekelesz) w jakości co najmniej 5–6/10, w stylu klockowym jak jednostki kamienia z F1041.
ZMIANY/COMMIT: stan oceniany `a9d81e3c67adcf2fb9a27443f65711d4e6c2ae59` (claude-wip/braz-G5); baza dispatchu `80969a463` (przodek stanu). Final Control nie zmieniał kodu i nie commitował; jedyny nowy plik w worktree tematu to ten raport.
TESTY: `tsc --noEmit` EXIT 0; `braz-g5-modele-test.cjs` 74 pass / 0 fail; paczka 31 testów: 21 EXIT 0, 9 EXIT 1 (linie FAIL identyczne na bazie `80969a463`), 1 NIE_ZMIERZONO (hotseat-etap6e, przekroczone 600 s).
BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: integracja przez orkiestratora, potem ocena właściciela w grze.
DEPLOY/PUSH: NIE WYKONANO

Dispatch: treść w `c33bfd6ff` i `80969a463` jest identyczna, bez dopisków rund.

## Zarzuty

Wszystkie cztery były trafne na `3cb7a7c10` i na `a9d81e3c6` są usunięte. Werdykt ODDAL oznacza tu "zamknięty, na stanie końcowym nie ma czego naprawiać", nie "zarzut bezpodstawny".

| # | Zarzut | Werdykt | Własny pomiar (przed `3cb7a7c10` → po `a9d81e3c6`) |
|---|---|---|---|
| 1 | Złote krążki korony w powietrzu | ODDAL (naprawiony) | 22 krążki, odległość środka od trójkątów korony: 14 z 22 powyżej 0.012 (maks. 0.0263) → 0 z 22 (maks. 0.0000); żaden nie jest w całości zasłonięty. Zbliżenia z 6 kamer: leżą na bryle. |
| 2 | Pas skóry między opaską a koroną | ODDAL (naprawiony) | 281 856 promieni (8 elewacji × 24 azymuty) w punkty głowy powyżej y 0.17: pierwsze trafienie w skórę głowy 12 343 → 0. Zbliżenia: brak pasa skóry z przodu, 3/4, boków i tyłu. |
| 3 | Włosy z tyłu przebijają głowę | ODDAL (naprawiony) | `rbox(0.57,0.3,0.26)` usunięty; nowy czepiec 0.586×0.383×0.238 ma ten sam rdzeń co bryła głowy i promień większy o 0.008. Widoki z 7 azymutów (z < -0.06, y -0.10..0.12): przed: obok włosów trafienia w skórę (yaw 180: 357 w skórę, 954 we włosy); po: same włosy. Render: równa czapka włosów, bez "okularów". |
| 4 | Koniec ramienia przebija rękaw | ODDAL (naprawiony) | Widoczna skóra ramienia w strefie rękawa (7 elewacji × 24 azymuty, lewa/prawa): mykeński 0.17 / 0.14 % → 0; Sherden 6.1 / 9.2 % → 0; tyrreński 7.0 / 27.9 % → 0; szekelesz 1.4 / 0.35 % → 0. To wszystkie cztery jednostki z `sleeve:`; khopesh i Medżaj rękawa nie mają. |

Żądane po poprawkach odświeżenie: 9 PNG w `zrzuty/` wygenerowanych przeze mnie harnessem z `a9d81` jest bajt w bajt takich jak w repo; `stats.json`, `mapping.json`, `kolor-udzial.json`, `crowd.json` są równe poza polami czasowymi.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| Sześć jednostek ma nowe modele | `harness/run.mjs ... map`: nazwy PL i EN sześciu jednostek trafiają w nowe modele; test G5 74/0 | spełnione |
| Współdzielony model: własny wygląd bez zmiany pozostałych | `mapping.json`: sygnatura zmieniła się tylko dla 12 nazw PL/EN tych jednostek oraz "Iron Khopesh Warrior" (uwaga 1); Halabardnik Shang bez zmian | spełnione, z uwagą 1 |
| Bardzo szczegółowy opis każdej jednostki | `opisy-jednostek.md`: zasady wspólne i 6 opisów (sylwetka, strój, broń, tarcza, twarz) | spełnione |
| Zrzut przed/po każdej jednostki | `harness/build.mjs` + `run.mjs sheets`: 6 plików identycznych z repo | spełnione |
| Kolor gracza działa | `run.mjs colors`: 4 kolory widoczne na wszystkich 6; udział pikseli zmieniających się z kolorem z przodu 7.7–19.6 %, z kamery 52° 6.7–16.3 %, z tyłu 4.4–19.6 %; test G5 (osobny mesh gracza) PASS | spełnione |
| Draw calle i trójkąty przed/po, bez rażącego wzrostu | `run.mjs stats`: draw calle 8–16 → 3; trójkąty 396–580 → 24 288–32 414 z bliska, 8 340–10 337 z daleka; wzorzec F1041 28 870 / 9 948 | spełnione względem wzorca F1041 (uwaga 2) |
| tsc zielone | `npx tsc --noEmit` w `gra/`: EXIT 0 | spełnione |
| Testy modeli zielone | `node tools/braz-g5-modele-test.cjs`: 74/0; paczka 31 testów jak wyżej; 9 czerwonych to `wpiecie-dispatch-check` i 8 testów `zelazo-*`, te same na bazie | spełnione dla testów tego tematu; czerwone istniały przed zmianą |
| Allowlista G5 | `git diff --name-status 80969a463..a9d81e3c6`: katalog runu, 4 nowe `braz-g5-*.ts`, `jednostki-p4-melee.ts`, `units.ts`, `gra/tools/braz-g5-modele-test.cjs` | spełnione |
| Bez deployu i merge | `git branch -a --contains a9d81`: tylko `claude-wip/braz-G5`; zero zmian w `gra-robocza/` i `WERSJE.md` | spełnione |

Kryteria, których nie da się zmierzyć:

- Jakość co najmniej 5–6/10: ocena subiektywna, rozstrzyga właściciel. Moja opinia z `zestawienie.png`: poziom porównywalny ze wzorcem F1041.
- Opis napisany przed kodem: opis i pierwszy kod są w jednym commicie (`ca56fd8ba`), kolejności nie da się odtworzyć.
- Zakaz `npm run build`/`dev` i `git add -A`: z historii nie wynika, jakich poleceń użyto; w diffie nie ma artefaktów buildu ani plików spoza allowlisty.
- Model Sonnet high we wszystkich rolach: commity mają stopkę Sonnet 5.6, effortu repo nie zapisuje.

## Uwagi (nie wymagają poprawki przed integracją)

1. "Iron Khopesh Warrior" (nazwa EN Wojownika z żelaznym khopesh) pokazuje nowy brązowy model khopesh. To routing sprzed tematu (`units.ts:1584`, na bazie też `:1584`; opisany w komentarzu `units.ts:1731-1739`). Kandydat na osobny temat R-WEB. Test G5 sprawdza tylko nazwę PL.
2. Liczba trójkątów wzrosła kilkadziesiąt razy wobec starych modeli, na poziom F1041. Scena 200 żetonów pod SwiftShader: mediana klatki ok. 80–120 ms → ok. 490–500 ms. To renderer programowy, mierzony przy równoległym obciążeniu maszyny; czas na GPU: NIE_ZMIERZONO.
3. Z boku nowy czepiec włosów khopesh wygląda jak płaski czarny prostokąt z prostą krawędzią. Spełnia "pełny, równy czepiec"; do ewentualnej oceny właściciela.
4. `git diff --check 80969a463..a9d81e3c6` zgłasza spacje na końcu linii w `pomiary/testy-po.txt` (log w katalogu runu); w `gra/` czysto.
5. Gałąź wychodzi z linii F1041, a `origin/main` jest na F1043 (`cd6b72838`). `git merge-tree --write-tree origin/main a9d81e3c6`: bez konfliktów. Bramek na wyniku scalenia nie uruchamiałem.

## Sprzątanie

Usunięte własne worktree w `scr-braz-G5` (ocena, baza, pojedynczy test) oraz katalogi tymczasowe po moich biegach testu hotseat.
