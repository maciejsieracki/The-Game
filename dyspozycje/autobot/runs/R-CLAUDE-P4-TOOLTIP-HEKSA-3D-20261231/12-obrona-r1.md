# Obrona, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-P4-TOOLTIP-HEKSA-3D-20261231
GOAL: na mapie 3D gracz otwiera informacje o heksie tak jak w webie (pin `07d2fbd72`): treść, otwieranie, chowanie, mgła wojny.

**Otwarte po tej rundzie:** zarzut 4 jest naprawiony tylko częściowo. Pięć nazw surowców i podpowiedź o ukrytym złożu w EN zostają po polsku, bo potrzebują `locales/**`, którego nie ma na allowliście.

## Odpowiedzi na zarzuty

Ścieżki skrócone: `fe/` = `src-tauri/frontend-v2/src/`.

1. PRZYJMUJĘ — otwarcie listy z medalionu zamyka panel heksu: wojsko `fe/controller/cameraFocusPanels.ts:413`, dyplomacja `:439`, miasta `:467` (web `closeAllMapToolbarModes`, `gra/src/main.ts:8486-8502`). Komentarz w `main.ts` o `dismissToolbarSidePanels` był błędny i został usunięty razem z zamykaniem w `changed` list: ta funkcja weba (`:7146`) panelu heksu nie zamyka, a `changed` zamykał kartę także przy zwykłym przerysowaniu otwartej listy. Tabela w `10-operator-r1.md` poprawiona. Dowód: `fe/main.hexPanel.test.mjs:175` (trzy listy, plus przerysowanie listy zostawia panel); na kodzie z `f47a384fc` test pada.
2. PRZYJMUJĘ — nowy callback `closeHexPanel` z `createCameraFocusPanels`: wiersz listy wojska `cameraFocusPanels.ts:492`, następna armia (Spacja, po marszu) `:503`, wybór „jednostka” przy mieście `:587`, nowa jednostka po turze `:604` (web `selectPlayerUnit`, `main.ts:7250`), przycisk granic `:543` (web `:15621`). Jak w webie panel zostaje, gdy nie ma następnej armii (`clearPlayerUnitSelection`, `:7090`) i po przycisku tras handlowych (`:15411`). Dowód: testy `main.hexPanel.test.mjs:189, 201, 214, 225, 235` na prawdziwym `main.ts`. Ścieżka `:587` (`selectUnitIf`) nie ma osobnego testu. Przełączników kultury i religii, encyklopedii ani panelu imperium (web `:15653`, `:15661`, `:8573`, `:19971`) w `main.ts` i `controller/` portu nie znalazłem.
3. PRZYJMUJĘ — `hexContext.mapViewChanged` (`fe/controller/hexContext.ts:186`) zamyka panel przy każdym widoku innym niż `3d`; `main.ts:196-200, 321` podpina go do `onChange` przełącznika, więc działa dla przycisku i dla `map-view://changed`. Dowód: `main.hexPanel.test.mjs:247` (obie drogi; po powrocie do 3D karta nie wraca) i `controller/hexContext.test.mjs:198`.
4. PRZYJMUJĘ — zarzut trafny, **naprawiony częściowo**. Zrobione: `Owce` i `Lama` idą przez `tile-improvement-owce` / `-lama` (`fe/ui/hexContextText.ts:33-34`); w EN tłumaczony jest też niezgłoszony sufiks „miasto-państwo” i nazwy cywilizacji w etykietach miasta (`hexContextText.ts:43`, `hexContext.ts:141`). Test `hexContext.test.mjs:178`. Niezrobione: `Ruda miedzi`, `Las (drewno)`, `Trzoda (krowa/świnia)`, `Konie`, `Bydlo` i `X — ukryte (widoczne od epoki Y)`. Żaden istniejący klucz nie ma takiego tekstu, a `locales/**` jest poza allowlistą (dispatch: „src-tauri/**, rust-port/engine/** (tylko DTO kafla), rust-port/i18n/**, ten katalog”). Szczegóły i gotowe linie niżej.
5. PRZYJMUJĘ — opisane, kod bez zmian. Dwuklik nie podnosi okna głównego: `raise(app, …)` wołają tylko wybór „miasto czy jednostka”, atak i panel miasta (`src-tauri/src/gpu3d/city_pick.rs:170`, `mod.rs:575`) oraz koniec bitwy (`mod.rs:582`); `hex_context.rs` go nie woła. Jeżeli okno główne leży pod oknem `map3d`, karta powstaje, ale gracz jej nie widzi. W webie karta leży nad mapą. Natywnie: **NIE_ZMIERZONO**. Do wyboru dla orkiestratora: podnosić okno główne (prosto, ale zabiera fokus mapie) albo karta w oknie nakładki jak `panel_window.rs` (zgodne z webem, osobny temat). Rekomendacja: nakładka jako osobny temat.

## Zarzut 4: co trzeba, żeby domknąć

1. Orkiestrator dopisuje `locales/**` do allowlisty.
2. Do `locales/en/data.ftl` (PL nie ma `data.ftl`):

```
data-resource-ruda_miedzi = Copper ore
data-resource-las_drewno = Forest (wood)
data-resource-trzoda_krowa_swinia = Livestock (cow/pig)
data-resource-konie = Horses
data-resource-bydlo = Cattle
```

Te pięć nazw nie wymaga już zmian w kodzie. Sprawdziłem to na kopii `src` i `locales` poza repo: wszystkie pięć wyszło po angielsku, PL bez zmian, a `i18n-parity`, `i18n-engine-values` i `i18n.test` z tymi liniami dały 22/22 (plik potem przywrócony).

3. Podpowiedź o ukrytym złożu wymaga klucza **i** kodu w `dataLabelText`:

```
data-deposit-hidden = { $name } — hidden (visible from the { $era })
```

Kod: dopasować `^(.+) — ukryte \(widoczne od epoki (.+)\)$`, nazwę przetłumaczyć przez `dataLabelText`, epokę `Kamień`/`Brąz`/`Żelazo` przez `ng-epoch-kamien`/`-braz`/`-zelazo`. Na tej samej kopii dało to np. „Clay — hidden (visible from the Stone Age)”. Nie zostawiłem go w repo: bez klucza `harness:i18n` pada („klucz używany w src/ nieobecny w locales/en: data-deposit-hidden”), a chowanie klucza przed harnessem byłoby obejściem bramki.

## ZMIANY/COMMIT

BAZA rundy `f47a384fc`. Kod i testy: `a9422e7de`, `3982e9ce3`. Raport: commit po nich.

- `fe/controller/cameraFocusPanels.ts`, `fe/controller/hexContext.ts`, `fe/main.ts`, `fe/ui/hexContextText.ts`.
- `fe/main.hexPanel.test.mjs` (nowy, 8 testów), `fe/controller/hexContext.test.mjs` (+2).
- `10-operator-r1.md` (tabela zamknięć), `11-evaluator-r1.md` (dodany do repo bez zmian), ten raport.

Wszystko w allowliście. Bez zmian w `gra/`, `locales/`, Rust i przypiętych kopiach weba.

## TESTY

| Bramka | PRZED (`f47a384fc`) | PO (`3982e9ce3`) |
|---|---|---|
| frontend-v2 `node --test` (`src`, `tools`) | 896: 890 pass, 0 fail, 6 skip (Evaluator) | 906: 900 pass, 0 fail, 6 skip |
| `typecheck`, `typecheck:harness`, `npm run check`, `harness:i18n` | 0 (Evaluator) | 0, 0, 0, PASS |
| `node --test tools/*.test.mjs` | 593/593 (Evaluator) | 593/593 |
| KOD-EN (`--mode error --base a1175ba4c`) | 0 trafień, 2 ostrzeżenia | 0 trafień, 3 ostrzeżenia |
| `git diff --check` | nie mierzone | czysto |

- Nowe testy na źródłach z `f47a384fc`: 17 w dwóch plikach, 9 pass, 8 fail. Po poprawce 17/17.
- Trzecie ostrzeżenie KOD-EN to nazwa klucza `mhd-zasieg-panstwa-klik` w teście.
- `cargo test`, `fmt`, `clippy`: nie uruchamiane w tej rundzie, bo nie zmieniałem Rust. Ostatnie wyniki w `11-evaluator-r1.md`.
- Widok na prawdziwym Windows/GPU: **NIE_ZMIERZONO**. Natywnej aplikacji nie uruchamiałem.

BLOKADY: dokończenie zarzutu 4 wymaga `locales/**` na allowliście.
RUNDY: 1/10.
NASTĘPNY KROK: orkiestrator rozszerza allowlistę o `locales/**` (zarzut 4) i decyduje o widoczności karty (zarzut 5); potem Final Control albo runda 2.
DEPLOY/PUSH: NIE WYKONANO.
