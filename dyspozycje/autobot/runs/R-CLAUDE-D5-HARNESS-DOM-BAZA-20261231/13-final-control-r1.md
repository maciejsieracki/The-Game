STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-DOM-BAZA-20261231
GOAL: Poz. 172: 6 różnic harnessu DOM obecnych także na bazie (z FC D6 53+54): przyczyna i naprawa albo lista.
ZMIANY/COMMIT: FC nie zmienia kodu i nie commituje. Stan zweryfikowany: 431317c6c1b12d81674a04a1a33bd9e363c3a65a (claude-wip/d5-dbaz). Merge-base z bazą f0a3bb73e2 potwierdzony. Zakres diff = allowlista: 7 plików, wszystkie w src-tauri/frontend-v2/tools/** lub w katalogu runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md). Brak zmian poza allowlistą. Brak plików .github/** i tools/ w korzeniu.
TESTY: (szczegóły w tabeli K1–K3 poniżej)
BLOKADY: brak blokad technicznych. Jedna pozycja wymaga decyzji człowieka (zarzut 8, źródło 6 różnic).
RUNDY: 1/10
NASTĘPNY KROK: Decyzja właściciela w sprawie zarzutu 8 (źródło 6 różnic) i pinu edb8fb56 (poz. 1). Integracja nie jest częścią tego etapu.
DEPLOY/PUSH: NIE WYKONANO

## Procedura FC
- Świeży worktree: `git worktree add --detach /tmp/claude-0/s/978716030049/scratchpad/fc-ARNESS-DOM-BAZA-20261231-r1 431317c6c1b12d81674a04a1a33bd9e363c3a65a`, usunięty po sprawdzeniu (`git worktree remove --force`).
- node_modules: symlink do node_modules z wt-dbaz (tylko odczyt, bez `npm ci`).
- Cargo: nie uruchamiany (harness i testy są w Node).
- Natywna aplikacja Tauri: nie uruchamiana. `gra/`: nie zmieniany, web tylko przez `git archive` pinów.
- Piny do harnessu odtworzone przez `git archive <pin> gra`: edb8fb56115e9dec0a58614dfb23ca6173d60c9a, 07d2fbd72f758705f8e1d59cc4968027ffbafe75. Baza: `git archive f0a3bb73e2 src-tauri/frontend-v2 locales`.

## Tabela kryteriów końca (K1–K3 z dispatchu)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: lista 6 różnic z poleceniem odtworzenia i przyczyną plik:linia | Baza f0a3bb73e2, pin edb8fb56: `cd src-tauri/frontend-v2 && node tools/dom-harness/run.mjs --pin-dir <pin edb8> --pin-label edb8fb56` → `różnic=6`, EXIT 1. Log: 2× minimapHud.ts (createMinimapHud(data), createMinimapHud(data+layers)), 2× mapLoadingOverlay.ts:140 (mlo-unknown-error, formatCaughtError null/undefined), 2× saveLoadDialog.ts:442 (sld-idb-warning, showLoadGameDialog pusto/3 sloty). Przyczyny: minimapHud: pin edb8 rysuje minimapę bezpośrednio, port (buildMinimapFrame minimapHud.ts:240, drawImage frame.base :315) odpowiada pinowi 07d2fbd72 (potwierdzone pomiarem niżej); dwie pozycje tekstu: decyzje właściciela w rejestrze tools/i18n-web-divergence.json (wpisy mlo-unknown-error, sld-idb-warning, kind nazwa-z-kodu). | spełnione |
| K2a: naprawa błędów harnessu w allowliście | HEAD, pin edb8fb56: `run.mjs --pin-dir <pin edb8> --pin-label edb8fb56` → `różnic=2`, EXIT 1, obie różnice = minimapa; 4 porównania tekstu zwolnione przez rejestr: `odstepstwa_tekstu_zatwierdzone=2` w mapLoadingOverlay i w saveLoadDialog. Etykieta pinu z argumentu/katalogu (run.mjs:44, :134 contentHash, :756 podsumowanie, :758 pole pin). Wpisy rejestru zwalniane tylko przez tools/dom-harness/approved-text.mjs (ścisłe dopasowanie). | spełnione |
| K2b: różnice portu od weba poza allowlistą, nazwane i z właścicielem | Pin 07d2fbd72: `run.mjs --pin-dir <pin 07d2> --pin-label 07d2fbd72` → `dom-harness: pin=07d2fbd72 modułów=15 przypadków=3865 różnic=0`, EXIT 0 (log w scratchpad fc-r1-pin07.log). Różnica minimapy to różnica pinu, nie portu. Zmiana pinu poza allowlistą, nie wykonana. Właściciel pinu edb8fb56: R-RUSTPORT-P5-2-PORT-LEVEL0-Q1 (run.mjs:4, .github/scripts/web-pins.tsv:8 pin-manifest). Właściciel pinu 07d2fbd72: repin-r4-exclusions (web-pins.tsv:9). | spełnione |
| K2c: zatwierdzone odstępstwa tylko przez rejestr | Brak rejestru k-odstepstwa.mjs w repo (`git ls-tree -r --name-only HEAD | grep -i k-odstep` → brak). Źródło zwolnień: tools/i18n-web-divergence.json (156 wpisów lang=pl z webValue!==value; plik niezmieniony względem bazy). | spełnione |
| K3a: tools/*.test.mjs zielone | `node --test tools/*.test.mjs` → tests 226, pass 221, fail 0, skipped 5 (testy gen-*.cjs/mjs wymagające CIV_TESTDATA_EXTERNAL=1 lub wejścia z cargo; opisane w samych testach). `node --test tools/dom-harness-run-helpers.test.mjs` → 7/7 pass. | spełnione |
| K3b: check-dom-harness-ci zielone | `node tools/check-dom-harness-ci.mjs` → `ok; harness files reached from CI: 40; run-*.mjs outside CI with an entry: 37`, EXIT 0. `node --test tools/check-dom-harness-ci.test.mjs` → 22/22 pass. | spełnione |
| K3c: npm run check zielone | `npm run check` (src-tauri/frontend-v2) → EXIT 0 (log fc-r1-check.log). | spełnione |
| K3d: mutacja czerwieni | M1: pin-label.mjs z literałem 'edb8fb56' → helpers test: fail 1 (pinLabelOf). M2: isApprovedText zawsze true → helpers test: fail 2 (testy „NIE zwalnia innej różnicy” i „bez pasującej pary”). Pliki przywrócone z kopii, `git status` czysty, helpers test po przywróceniu: fail 0. | spełnione |

Kryteria, których nie da się zmierzyć w tym etapie: (a) zgodność źródła 6 różnic z raportem FC D6 53+54 (dispatch K1, GOAL „z FC D6 53+54”). Powód: zgodnie z instrukcją FC nie czytam katalogu raportów (`dyspozycje/autobot/runs/**`). Pomiar potwierdza tylko zestaw 2+2+2 na bazie; nie potwierdza samego źródła. Patrz zarzut 8.

## Zarzuty

1. NAPRAW. Pomiar na pinie 07d2fbd72 wykonany ponownie: różnic=0, EXIT 0. Wniosek „różnica pinu, nie portu” potwierdzony: w git diff edb8fb56..07d2fbd72 gra/src/ui/minimapHud.ts dodaje bazową warstwę canvas i drawImage, a port (minimapHud.ts:240, :315) odpowiada pinowi 07d2. Właściciele pinów zgodni z web-pins.tsv:8–9. Zmiana pinu nie wykonana (decyzja właściciela).

2. NAPRAW. Zweryfikowano: run.mjs:44 `PIN_LABEL = pinLabelOf(...)`, :134 `contentHash: \`harness-pin-${PIN_LABEL}\``, :756 `dom-harness: pin=${PIN_LABEL}`, :758 `pin: PIN_LABEL`. Test „pinLabelOf: --pin-label wygrywa…” PASS. Mutacja M1 czerwona. Uwaga poza zakresem zarzutu (pre-existing, nie blokuje): siostrzane harnessy nadal mają na sztywno edb8fb56 w contentHash/podsumowaniu. Przy K-series (run-c4, run-cycles, run-cityux, run-level1a, run-level2, run-hud-empire) to poprawnie, bo ich pin to edb8. Przy run-newgame.mjs:134 i :627 pin to 86d510c (komentarz :438), więc etykieta jest błędna. Do osobnego tematu.

3. NAPRAW (zapis w raporcie). Rejestr ma 156 wpisów lang=pl z webValue!==value (zweryfikowane). W bieżącym pomiarze zwolniono 4 porównania: mlo-unknown-error ×2 (mapLoadingOverlay.ts:140) i sld-idb-warning ×2 (saveLoadDialog.ts:442). Zasięg zwolnienia: każdy string w każdym module, który zawiera dosłownie webValue i odpowiada value. To jest ograniczenie opisane w approved-text.mjs.

4. NAPRAW. Test „isApprovedText NIE zwalnia innej różnicy w tym samym stringu” (dwa warianty) PASS w tools/dom-harness-run-helpers.test.mjs:39. Mutacja M2 (isApprovedText zawsze true) daje fail 2 w tym teście i w „bez pasującej pary”.

5. ODDAL. Zarzut nie jest prawdziwy. ser() dla węzła tekstowego zwraca JSON.stringify(node.data) (run.mjs, funkcja ser), a APPROVED_TEXT używa JSON.stringify(...).slice(1,-1). Obie formy zapisują `"` jako `\"`. Test „cudzysłów w zatwierdzonych wpisach rejestru zwalnia w obu gałęziach (JSON i HTML)” sprawdza bmhd-p-praca-ulepszenia-reczny i edpl-grupy-wg-building-group w obu formach: PASS. Dodane ograniczenie w komentarzu approved-text.mjs. Zarzut opisywał scenariusz, który nie zachodzi.

6. NAPRAW. Numery linii zweryfikowane: minimapHud.ts:240 (function buildMinimapFrame), :315 (ctx.drawImage(frame.base, 0, 0)), mapLoadingOverlay.ts:140, saveLoadDialog.ts:442 (sld-idb-warning). Zwalnianie w run.mjs:177 (APPROVED_TEXT) i :181 (isApprovedText) oraz w approved-text.mjs.

7. ODDAL. Plik k-odstepstwa.mjs nie istnieje w repo (`git ls-tree -r --name-only HEAD | grep -i k-odstep` → brak). Rejestr to tools/i18n-web-divergence.json. Błąd jest w dispatchu, nie w operatorze. Bez poprawki kodu.

8. DO DECYZJI CZŁOWIEKA. Dispatch wskazuje źródło „FC D6 53+54” w dyspozycje/autobot/runs/**, a obrona wskazuje zamiennik: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231/13-final-control-r1.md (commit 7ec01a839b, sekcja „Sześć różnic”). Nie zweryfikowałem tego pliku, bo katalogu raportów nie czytam. Zestaw sześciu różnic potwierdzony pomiarem (2+2+2). Akceptację zamiennika źródła musi dać właściciel, bo GOAL wymienia konkretne źródło.

## Uwagi (bez wymogu poprawki przed integracją)
- Etykieta pinu domyślnie bierze nazwę katalogu (pinLabelOf). Gdy pin jest w katalogu o innej nazwie, podsumowanie pokaże tę nazwę. Z `--pin-label` wynik jest jednoznaczny.
- Kolejne harnessy (run-newgame.mjs:134, :627) mają ten sam defekt etykiety co zarzut 2. Pre-existing, poza tym tematem.
- Zwolnienie rejestrowe działa dla wszystkich modułów, nie tylko dla tych 4 porównań (patrz zarzut 3).
- Obrona (12-obrona-r1.md) poprawnie przyjęła zarzuty 1–4, 6–7; zarzut 5 odrzucony trafnie.

## Orzeczenia per zarzut
1 NAPRAW; 2 NAPRAW; 3 NAPRAW; 4 NAPRAW; 5 ODDAL; 6 NAPRAW; 7 ODDAL; 8 DO DECYZJI CZŁOWIEKA.

## Werdykt
PASS-WITH-NOTES. Technicznie: K1, K2 i K3 spełnione i zmierzone na 431317c6c1. Diff w allowliście, bez zmian w gra/. Jedyny otwarty punkt to akceptacja źródła 6 różnic (zarzut 8) przez właściciela; nie wymaga kolejnej rundy kodu. defenseNeeded=false.

DEPLOY/PUSH: NIE WYKONANO
