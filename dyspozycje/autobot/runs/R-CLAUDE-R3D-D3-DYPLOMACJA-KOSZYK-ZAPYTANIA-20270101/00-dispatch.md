# R-CLAUDE-R3D-D3-DYPLOMACJA-KOSZYK-ZAPYTANIA-20270101 (D3-41)

DOMAIN: GAME · dział D3 (engine DTO/most + src-tauri) · baza: d01da04065 (wip) · gałąź claude-wip/d3-koszyk

## GOAL
Wycena koszyka dyplomatycznego, walidacja stron, szybka umowa i wyrównanie oferty liczy silnik (rust-port/engine/src/domain/diplomacy_basket.rs) przez zapytania mostu, zamiast atrapy src-tauri/frontend-v2/src/controller/diplomacyQueries.ts. Reguły jak web (pin 07d2fbd72).

## Zakres (z rejestru poz. 41)
Obejmuje też wariant "miasto" w koszyku (diplomacy_basket.rs ok. 69-70), wyrównanie oferty i szybki handel, tempo gry i trudność strony w wycenie, podsumowanie koszyka; grupy G-A, G-B, G-D, G-K, G-L z dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/14-operator-r2.md.

## Kroki
1. Najpierw tabela w raporcie: reguła weba (plik:linia na pinie) -> czy port już ma (plik) -> jest/brak. Braki reguł gameplayu -> lista dla D6 (nie pisz nowych reguł gry); brak w stanie -> nazwana luka w DTO.
2. Zapytania mostu wzorem GetDiploList; typy view-model; podłączenie w diplomacyQueries.ts tylko dla tego, co silnik naprawdę liczy (reszta jawny stan "brak", nie atrapa z liczbami). Teksty jako klucze i18n istniejącego schematu.
3. Testy z oczekiwaniami z kodu weba (wektory z funkcji weba z pinu, jeśli się da); jedna mutacja czerwieni i jest cofnięta z kopii.

## Allowlista
rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/ (nowy moduł, mod.rs, widoczność funkcji), rust-port/view-model/src/ i tests/, rust-port/engine/tests/ (suites tylko przez tests/suites/generate.py), tests/bridge_contract.cjs, src-tauri/frontend-v2/src/controller/ i testy, tools/i18n/kod-en-dopuszczenia.tsv, runs/R-CLAUDE-R3D-D3-DYPLOMACJA-KOSZYK-ZAPYTANIA-20270101/.
Zakazane: gra/ (web tylko git show), WERSJE.md, playbook.json, render_frame.rs, render_payload.rs, zmiana reguł rozgrywki.

## Kryteria końca (binarne)
K1 tabela w raporcie. K2 zapytania działają przez most (test kontraktu). K3 testy zielone, mutacja czerwona. K4 engine testy tematu, --lib, bridge_contract; view-model i src-tauri testy; cargo +1.100.1 fmt --check i clippy --all-targets -D warnings; cargo +1.88.0 check --locked; front tsc, npm run check i testy kontrolera; node tools/bramki-przed-push.mjs --base d01da04065 bez czerwonych (kod zapisany); git diff --check.

## Zasady
Komentarze i nazwy testów po angielsku. CARGO_INCREMENTAL=0, CARGO_TARGET_DIR prywatny (/tmp/claude-0/s/895838939024/scratchpad/kontrola/target-kosz), usunięty po bramkach; cargo z -j2, SIGKILL nie jest wynikiem. Zakaz pkill/killall. Zakres nie jest powodem do BLOCK: jeśli całość się nie mieści, zrób wycenę i walidację w tej rundzie i nazwij resztę. Nie integruj, nie deployuj, nie pushuj. Stopka "Co-Authored-By: Claude <noreply@anthropic.com>", BEZ nazwy modelu (rozstrzygnięte).

## Rozstrzygnięcia Final Control (runda 1, poprawka dispatchu)
R1. Web rozstrzyga: reguły rozgrywki są brane z weba na pinie 07d2fbd72 (git show), nie z własnych założeń portu.
R2. Brakujące reguły gameplayu (w webie nieodwzorowane w porcie lub niejednoznaczne) idą na listę dla D6 i nie są implementowane w tym temacie.
R3. Brak potrzebnego stanu w DTO/moście jest nazwaną luką (ID luki w raporcie, z plikiem i linią), a nie dopisywaniem stanu po cichu.
R4. Cargo zawsze z -j2.
R5. Stopka commita: dokładnie "Co-Authored-By: Claude <noreply@anthropic.com>" i "Claude-Session: https://claude.ai/code/session_01Eq7NKEN6zBQ2EBXZQCQ7Pf", bez nazwy modelu.
