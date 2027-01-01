# 10-operator-r1 — R-CLAUDE-D5-HARNESS-DOM-BAZA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-DOM-BAZA-20261231
GOAL: Poz. 172: 6 różnic harnessu DOM obecnych także na bazie (z FC D6 53+54): przyczyna i naprawa albo lista.
ZMIANY/COMMIT: commit w worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-dbaz`, gałąź `claude-wip/d5-dbaz` (SHA w sekcji końcowej). Allowlista: `src-tauri/frontend-v2/tools/dom-harness/run.mjs` (+13 linii) oraz katalog runu (`10-operator-r1.md`). Brak zmian w `gra/`, `.github/`, `tools/` w korzeniu, brak zmian w kodzie `src/`. Dodano tylko `git add` konkretnych plików.
TESTY: zob. sekcja „Pomiary” i „Bramki”.
BLOKADY: brak blokad technicznych. Jedna pozycja poza allowlistą (różnica portu minimapy, nazwana w tabeli, właściciel wskazany) — wymaga decyzji właściciela, czy zarejestrować ją jako odstępstwo albo odświeżyć pin harnessu.
RUNDY: 1/10
NASTĘPNY KROK: właściciel decyduje o minimapie (zob. K2-2). Orkiestrator może scalać po Final Control; bez zmian poza allowlistą.
DEPLOY/PUSH: NIE WYKONANO

## Źródło 6 różnic (FC D6 53+54)

Raporty FC D6 53+54 nie zostały znalezione pod tą nazwą. Zestaw 6 różnic (minimapHud 2, mapLoadingOverlay 2, saveLoadDialog 2) jest zapisany w `dyspozycje/autobot/runs/R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231/13-final-control-r1.md` (sekcja „Sześć różnic”, pomiar `run.mjs --pin-dir` dla pinu `edb8fb56`). Pomiar w tym temacie potwierdził ten sam zestaw.

## Pomiar PRZED (baza f0a3bb73e2 + dispatch)

- Pin: `git archive edb8fb56 gra/src gra/data | tar -x -C <scratch>/dbaz-pin`.
- Polecenie: `cd src-tauri/frontend-v2 && node tools/dom-harness/run.mjs --pin-dir <scratch>/dbaz-pin --json <scratch>/dbaz-pre.json`.
- Wynik: `dom-harness: pin=edb8fb56 modułów=15 przypadków=3861 różnic=6 kolizji_kategorii=0 jsdomErrors=0`, EXIT 1.
- Czas: real 6,61 s, user 4,82 s, sys 0,18 s (warunki: równoległe tematy na 4 rdzeniach).

## K1 — lista 6 różnic, polecenie odtworzenia, przyczyna plik:linia

Polecenie odtworzenia dla wszystkich: `node tools/dom-harness/run.mjs --pin-dir <pin>` (z `src-tauri/frontend-v2`).

| # | Moduł / scenariusz | Pin (web edb8fb56) | v2 | Przyczyna (plik:linia) | Klasa |
|---|---|---|---|---|---|
| 1 | minimapHud.ts `createMinimapHud(data)` | canvas rysowany bezpośrednio: `fillRect(0,0,200,120)`, `fillRect`/`moveTo`/`lineTo` per heks | `drawImage({},0,0)` z warstwy bazowej, potem `strokeRect` ramki widoku | `src/ui/minimapHud.ts:243-275` (`buildMinimapFrame`: warstwa bazowa, pomija heksy `hidden`), `:315` (`drawImage(frame.base,0,0)` w `drawMinimapFrame`) | port DOM (UI-3-D), różnica wywołań canvas |
| 2 | minimapHud.ts `createMinimapHud(data+layers)` | jw., 280×170 | jw. | jw. | jw. |
| 3 | mapLoadingOverlay.ts `formatCaughtError(null)` | `nieznany błąd (odrzucone null/undefined)` | `nieznany błąd (brak wartości błędu)` | `src/ui/mapLoadingOverlay.ts:140` → klucz `mlo-unknown-error`; zatwierdzone odstępstwo w `tools/i18n-web-divergence.json` (poz. 44 rejestru D5) | harness (fałszywy alarm) |
| 4 | mapLoadingOverlay.ts `formatCaughtError(undefined)` | jw. | jw. | jw. (`:140` tak samo, `err == null`) | harness |
| 5 | saveLoadDialog.ts `showLoadGameDialog(pusto)` | „⚠ IndexedDB niedostępne w tej karcie …” | „⚠ Główna pamięć zapisów w przeglądarce jest niedostępna …” | klucz `sld-idb-warning`; zatwierdzone odstępstwo w `tools/i18n-web-divergence.json` (poz. 44 rejestru D5) | harness (fałszywy alarm) |
| 6 | saveLoadDialog.ts `showLoadGameDialog(3 sloty)` | jw. | jw. | jw. | harness |

Uwaga do pozycji 3-6: `run.mjs` nie czytał rejestru `tools/i18n-web-divergence.json`. Zatwierdzone odstępstwo było więc liczone jako różnica. Dispatch wskazuje „k-odstepstwa.mjs”; taki plik w repo nie istnieje. Rejestrem zatwierdzonych odstępstw tekstu jest `tools/i18n-web-divergence.json` (używają go `i18n-overlay.mjs` i testy `dom-harness`).

Pozycje 1-2 nie są błędem harnessu. Różnica jest w kodzie portu: warstwa bazowa minimapy (partia REPIN-UI-3-D, `fe7c77348d`) i pominięcie heksów w mgle. Pin `edb8fb56` jest starszy niż ta partia. Partia jest opisana w `tools/repin-ui3-manifest.json`, sekcja `ui3d` (`portDom`, `src/ui/minimapHud.ts`: dwie jawne edycje względem weba 9b019a7d8, plus blok „NOWE”). Partię weryfikuje `tools/dom-harness/run-repin-ui3d.mjs` przeciw webowi 9b019a7d8 w Chromium, nie `run.mjs`.

## K2 — naprawa błędów harnessu w allowliście; różnice portu nazwane z właścicielem

### K2-1 Naprawa harnessu (pozycje 3-6)

- Plik: `src-tauri/frontend-v2/tools/dom-harness/run.mjs`.
- Dodano (przed `function record`, ok. linii 177-187): `APPROVED_TEXT` — wpisy `tools/i18n-web-divergence.json` z `lang === 'pl'`, `webValue !== value`, postać JSON (jak w kanonicznej serializacji). `isApprovedText(a, b)` zwraca prawdę, gdy po podmianie `webValue→value` obie strony są identyczne (żadna inna różnica nie jest zwolniona).
- `record()`: różnica zatwierdzona jest liczona jako `odstepstwa_tekstu_zatwierdzone` (nie jako `różnice`). Wynik w linii modułu: `odstepstwa_tekstu_zatwierdzone=2` dla mapLoadingOverlay i saveLoadDialog.
- Nie zmieniono żadnego pinu, żadnego pliku `src/`, ani samego rejestru.

### K2-2 Różnica portu poza allowlistą (pozycje 1-2)

- Nie zatwierdzono jej w tym temacie (dispatch: zatwierdzone odstępstwa tylko przez rejestr; decyzja nie należy do operatora).
- Właściciel: temat `R-RUSTPORT-REPIN-WEB-UI-3-D-Q1` (commit `fe7c77348d`, manifest `ui3d`, `src/ui/minimapHud.ts`).
- Decyzja do właściciela (dwie opcje): (a) wpis w rejestrze odstępstw i weryfikacja wyłącznie przez `run-repin-ui3d.mjs`, albo (b) odświeżenie pinu harnessu `run.mjs` do partii UI-3-D. Bez tego `npm run harness` zwraca EXIT 1 (2 różnice). `npm run harness` nie jest wywoływany przez `.github/workflows/frontend-v2.yml` (sprawdzone), więc CI tego nie blokuje.
- Pixel-równości minimapy nie zmierzono (jsdom bez canvas). Pozycja 1-2 to różnica sekwencji wywołań kontekstu 2D, nie rastrowania.

## K3 — bramki i mutacja

- `npm ci` w `src-tauri/frontend-v2` worktree: OK (60 pakietów).
- `npm run check`: EXIT 0 (wszystkie podbramki, w tym `verify-pin-copies`, `verify-repin-ui3-copies` 11/11, `verify-port-completeness`).
- `node --test tools/*.test.mjs`: 219 testów, 214 pass, 0 fail, 5 skipped, EXIT 0.
- `node tools/check-dom-harness-ci.mjs`: EXIT 0 (`harness files reached from CI: 40; run-*.mjs outside CI with an entry: 37`).
- Mutacja (czerwień): w kopii rejestru zmieniono `mlo-unknown-error.value` na „nieznany błąd (ZMUTOWANE)”. Wynik: `mapLoadingOverlay.ts różnice=2`, `dom-harness: ... różnic=4`, EXIT 1. Rejestr przywrócony z kopii, `cmp` OK.
- Po zmianie: `run.mjs` EXIT 1, `różnic=2` (tylko pozycje 1-2). Czas: real 6,26 s, user 4,72 s (PRZED: 6,61 s / 4,82 s).
- `git diff --check`: OK.
- Cargo: nie uruchomiono (brak zmian w Rust; nie utworzono `CARGO_TARGET_DIR`, więc nic do usunięcia). Natywnej aplikacji Tauri nie uruchomiono.

## Pomiar PO

- Polecenie: jak PRZED, `--json <scratch>/dbaz-post.json`.
- Wynik: `dom-harness: pin=edb8fb56 modułów=15 przypadków=3861 różnic=2 kolizji_kategorii=0 jsdomErrors=0`, EXIT 1.
- Pozostałe 2 różnice: minimapHud.ts (pozycje 1-2, K2-2).

## Zmienione pliki (allowlista)

- `src-tauri/frontend-v2/tools/dom-harness/run.mjs` — patrz K2-1.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-DOM-BAZA-20261231/10-operator-r1.md` — ten raport.

## Sprzątanie

- Pin w `<scratch>/dbaz-pin` i logi w `<scratch>/dbaz-*.txt` zostają w katalogu scratch (poza repo).
- Worktree tematu nie usunięto.
- `node_modules` w worktree (`src-tauri/frontend-v2`) — zainstalowane przez `npm ci`, nie w repo (ignorowane).
