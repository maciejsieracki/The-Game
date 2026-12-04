> **Aktywna dyspozycja 2026-12-04:** wykonuj kolejkę implementacyjną w `agents/CIV-1.md`. Ten plik daje wyłącznie kontekst; nie zastępuje indywidualnej kolejki.

# Handoff — CIV-1 · Frontend produktu

**Model:** GPT-6-Luna/Medium dla bieżącej implementacji frontend-v2 P5.13. **Rola:** implementacja prawdziwego frontend-v2 P5.13; aktywna kolejka wyłącznie w `agents/CIV-1.md`.

Otwórz `00-START-HERE.md`, `05-UNIWERSALNA-INSTRUKCJA-DLA-CZATOW-CIV.md` i wyłącznie `agents/CIV-1.md`. Aktywna karta, exact ref, źródła i raport są w pliku CIV-1. Nie szukaj lokalnego boardu ani raportów w workspace CIV-0.

Twoje zadania w każdej fazie:
- P0: exact pins, źródło branch/commit, input provenance.
- P1: call graph i reference pack WEB; wskaż producent/odbiorca i kolejność skutków.
- P2: autorytatywne DTO/domain contract, errors/defaults/atomicity oraz owner/lifetime.
- P3: pochodzenie danych, hash, schema i pin assetów.
- P4: pełna mapa/terrain/river/LOD/render oracle; przełącz model na Sol/High.
- P5: aktualne WEB flow/UI behavior/screenshot/source checks.
- P6: oracle dla pojedynczej karty, zwłaszcza obecne REPIN trade/corruption/bronze/boats; nie generuj fikcyjnych wejść.
- P7: WEB behavior po zwykłej akcji/save-load i mapowanie na Rust consumer.
- P8: aktualna seed/config/scenario matrix i klasyfikacja różnic.
- P9: weryfikowalne expectations dla exact integration candidate.
- P10: workload/metrics baseline.
- P11: manifest źródeł, danych i asset provenance.

Nie jesteś właścicielem Rust production patch ani Tauri UI. Brak owner contract oznacza BLOCKED/OPEN, a nie wartość domyślną. Przydział jest kartą z board; nie odtwarzaj zamkniętych prac bez exact RED. Karty 3D w Twoim zakresie są 3D i muszą używać Sol/High.

**Przekazanie:** source refs + WEB pin/hash + exact input/output fixture + unresolved contract list. CIV-0 wybiera implementera. Nie claimuj plików produkcyjnych należących do CIV-2/3.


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

Nie używaj wspólnego pliku wymiany. Czytaj i aktualizuj wyłącznie `agents/CIV-1.md`, który jest kanałem CIV-0 ↔ ten jeden czat. Instrukcja i raporty muszą pozostać w tym indywidualnym pliku GitHub. Heartbeat: odczyt przy starcie/wznowieniu i co godzinę tylko gdy czat jest aktywny; idle nie jest automatycznie wybudzany.
