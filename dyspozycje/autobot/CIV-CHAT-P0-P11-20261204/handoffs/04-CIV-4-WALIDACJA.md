> **Aktywna dyspozycja 2026-12-04:** wykonuj kolejkę implementacyjną w `agents/CIV-4.md`. Ten plik daje wyłącznie kontekst; nie zastępuje indywidualnej kolejki.

# Handoff — CIV-4 · Tauri build i uruchomienie

**Model:** GPT-6-Luna/Medium dla bieżącej implementacji package; Luna/High dla niezależnego Final Control poza 3D; GPT-6.2-Sol/High dla review 3D. **Rola:** Tauri build/uruchamianie P5.13; aktywna kolejka wyłącznie w `agents/CIV-4.md`.

Otwórz `00-START-HERE.md`, `05-UNIWERSALNA-INSTRUKCJA-DLA-CZATOW-CIV.md` i wyłącznie `agents/CIV-4.md`. Aktywna karta, exact ref, źródła i raport są w pliku CIV-4. Nie szukaj lokalnego boardu ani raportów w workspace CIV-0.

Twoje zadania w każdej fazie:
- P0: status/dirty manifests, disk/resource preflight i baseline receipt.
- P1: evidence matrix, fixture freshness, uncovered scenario tracking.
- P2: testy kontraktu, odmowy, atomicity i mutation negatives.
- P3: hash/schema/data validation i reproducible build inputs.
- P4: CPU/GPU/native scene/LOD/pixel gates — Sol/High.
- P5: UI behavior/screenshot/interaction gates.
- P6: exact targeted Rust tests, independent evaluator/Final Control, Cargo dopiero po slot+floor; nie zamieniaj static PASS w runtime PASS.
- P7: bridge/session E2E/SaveLoad gates na exact SHA.
- P8: pełna current-pin matrix i finding→fix→test→evidence→readback.
- P9: independent full-system Control na exact merged/local candidate; status full 11/11 wyłącznie gdy wszystkie wymagane dowody są w tablicy.
- P10: powtarzalny benchmark harness, baseline, variance i progi.
- P11: clean install/launch, package hashes, platform receipts; bez publikacji.

Przyjmuj tylko frozen candidate, report, evaluator verdict i allowlist. Nie poprawiaj operatora ani nie zmieniaj target files. Dla testów napisanych przez CIV-4 peer evaluator musi być innym czatem; Final Control takich narzędzi przejmuje CIV-0 lub inny nieautor. Nie zaczynaj Cargo przy wolnym miejscu poniżej właściwego progu; M18 floor 3,588,423,680 B, W9/#422 około 8 GiB.


## Obowiązkowe raportowanie do CIV-0

Nie mam wglądu w treść innych czatów. Dlatego raportuj postęp **bezpośrednio w głównym czacie CIV-0** oraz zapisuj trwały ślad w Coordination Board i katalogu dowodów, jeżeli masz dostęp do wspólnego workspace. Sam wpis w swoim czacie nie jest widoczny dla CIV-0.

Raportuj w tych punktach: (1) natychmiast po przyjęciu karty — ID, owner, model/poziom, status, bazowy SHA, allowlista i zależności; (2) po zakończeniu rozpoznania/RED i przed jakąkolwiek implementacją, by CIV-0 mógł koordynować zależności; (3) przy zamrożeniu kandydata — dokładny candidate SHA, pliki, diff/patch, manifest i status testów; (4) po Evaluatorze/Final Control — werdykt, raporty i następny krok; (5) natychmiast przy blokadzie, konflikcie, zmianie bazy lub ryzyku przekroczenia limitu Cargo/dysku. Nie czekaj na koniec etapu, jeśli decyzja CIV-0 jest potrzebna wcześniej.

Używaj formatu:

```text
CIV-x | karta #ID | status ACTIVE/REVIEW/PASS/OPEN/BLOCKED
Model/poziom: … | baza SHA: … | candidate SHA: …
Zrobione od ostatniego raportu: …
Dowody: ścieżki + SHA-256/manifest + wyniki bramek
Zmodyfikowane ścieżki: … (albo: brak zmian)
Blokady/zależności/ryzyko: …
Potrzebna decyzja CIV-0: … (albo: brak)
Następny krok i szacowany rozmiar: …
```

## Właściciel integracji

Wyłącznie CIV-0 orkiestruje integrację do wskazanej gałęzi portu (domyślnie `rust-port/parity-v2`), rozwiązuje kolejność zależnych kandydatów i wykonuje merge/cherry-pick po weryfikacji exact SHA, allowlisty, niezależnego Evaluatora, Final Control i wymaganych bramek. Operatorzy CIV-1…CIV-4 nie scalają do gałęzi wspólnej, nie commitują/pushują cudzych zmian, nie zmieniają gałęzi integracyjnej i nie publikują.

Kandydat z osobnego workspace przekazuj jako commit SHA z dostępnym refem/bundle albo patch (`git format-patch`/`git diff`) wraz z bazowym SHA i sumami plików. CIV-0 najpierw odtwarza go w izolowanym worktree i weryfikuje konflikt oraz zakres. Gdy nie da się potwierdzić bazy, kandydata lub dowodów — integracja czeka; nie przenoś ręcznie niezweryfikowanego opisu. Push na remote/deploy wymaga osobnej zgody.


## Osobista komunikacja CIV-0

Nie używaj wspólnego pliku wymiany. Czytaj i aktualizuj wyłącznie `agents/CIV-4.md`, który jest kanałem CIV-0 ↔ ten jeden czat. Instrukcja i raporty muszą pozostać w tym indywidualnym pliku GitHub. Heartbeat: odczyt przy starcie/wznowieniu i co godzinę tylko gdy czat jest aktywny; idle nie jest automatycznie wybudzany.
