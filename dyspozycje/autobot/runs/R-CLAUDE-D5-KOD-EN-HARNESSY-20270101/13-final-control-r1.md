STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-HARNESSY-20270101
GOAL: Usunąć 52 trafienia polskich znaków w nowych liniach harnessów dom-harness (czerwone CI "Code language") bez zmiany zachowania harnessów i bez zmian poza allowlistą.
ZMIANY/COMMIT: Zweryfikowany stan: claude-wip/d5-kodh = fecc250dec7d048ae792c5a6df22432d9f228dbe (raport operatora, 10-operator-r1); kod w a96244c5d73b3a751e247f6caf6e498ac97e7752 (baza bfa255dd85 / f2d8a01ccc). Zakres diff względem merge-base f2d8a01ccc: 5 plików kodu, wszystkie w allowliście src-tauri/frontend-v2/tools/dom-harness/**: k-odstepstwa.mjs, mutate-k08c-literals.mjs, prove-k08c-owned-39-rownowaznosc.mjs, run-k06b-units.mjs, run-k08c-owned-purchase-pin.mjs; plus katalog runu (00-dispatch.md, 10-operator-r1.md). Brak zmian w gra/, brak zmian w checkerach, exceptions ani tabelach allow. Zmiany: komentarze, komunikaty check()/throw, pole opisowe "loc" oraz jeden komentarz przy literale K06B (dopisany "i18n-allow"). Zweryfikowano word-diffem run-k08c: poza komentarzami i komunikatami zmieniono wyłącznie tekst komunikatów check() (nazwy check bez zmian).
ZARZUTY: brak (nie było zarzutów do rozstrzygnięcia; brak wymaganych werdyktów NAPRAW/ODDAL/DO DECYZJI CZŁOWIEKA).

TESTY (pomiary na fecc250dec7d0, worktree tymczasowy, usunięty):

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: 52 trafienia PRZED | `node tools/i18n/check-new-code-en.mjs --mode error --base 75dfccb1451b7ecf7e2dfc7e77cc097ca6b788cb --head 7e0ef22df2 --fallback-base origin/main --base-candidate 'refs/remotes/origin/no-such-branch-*' --unlinted-ref 'refs/remotes/origin/rust-port-wip/claude-*' --own-branch rust-port-wip/civ3-claude-20261220` → EXIT 1, "new-code-en: 52 hit(s); 9 warning(s); 1063 in-scope added line(s) in 19 file(s)" | spełnione (52 = liczba z dispatchu) |
| K1b: 0 trafień PO, ten sam zakres | ta sama komenda z `--head HEAD` (fecc250) → EXIT 0, "new-code-en: 0 hit(s); 11 warning(s); 1063 in-scope added line(s) in 19 file(s)"; quoted 3, allowed 3 | spełnione |
| K1c: 0 trafień na zakresie własnych commitów | `check-new-code-en.mjs --mode error --base a96244c5d7~1 --head a96244c5d7` → EXIT 0, "new-code-en: 0 hit(s); 2 warning(s); 52 in-scope added line(s) in 5 file(s); own commits 1" | spełnione |
| K2a: komentarze, komunikaty, nazwy po angielsku | grep `+` linii diff f2d8a01ccc..HEAD pod kątem polskich znaków; pozostałe hity to cytowane w backtickach ciągi danych/UI (gate: quoted 3) i jedna linia z i18n-allow; gate nie zgłasza ani jednego trafienia | spełnione |
| K2b: literały po polsku z "i18n-allow: <powód>", bez hurtowego wyłączania | run-k06b-units.mjs:213 i :214 (clickHint porównywany z pinem) z markerem "i18n-allow: game UI text in Polish (clickHint), compared with the pin; data, not code"; w diff brak zmian w checkerach/exceptions/allow-listach (tylko 5 plików kodu) | spełnione |
| K3a: node --check wszystkich *.mjs w dom-harness | `for f in tools/dom-harness/*.mjs; do node --check` → brak błędów | spełnione |
| K3b: testy tools (pokrycie zmienionych plików) | `node --test tools/i18n/check-new-code-en.test.mjs` → 126/126; `node --test src-tauri/frontend-v2/tools/k-odstepstwa.test.mjs` → 12/12; `node --test src-tauri/frontend-v2/tools/check-dom-harness-ci.test.mjs` → 22/22 | spełnione |
| K3c: git diff --check | `git diff --check f2d8a01ccc HEAD` → rc 0 | spełnione |
| K3d: harness run-k06b-units, wynik liczbowy przed/po | `run-k06b-units.mjs --pin-dir <pin edb8fb56 z gra/>` na base f2d8a01ccc i na HEAD: oba EXIT 1 z identycznym wynikiem: "comparisons": 28, "diffs": 3, "units": 20; znormalizowany diff logów (DIFF/log/summary, bez czasów) = IDENTYCZNY | spełnione względem siebie (before==after); bezwzględny EXIT 1 to stan tego pinu, nie zmiana z tego tematu |
| K3e: harness run-k08c-owned-purchase-pin, wynik przed/po | na pinie edb8fb56 i 07d2fbd72 (gra/ z archiwum gita) oba drzewa: EXIT 2 "BLAD-HARNESU: zakres renderBuildingsOwned 9504-9575 nie pasuje do pinu" (identyczny błąd przed/po) | NIE ZMIERZONO (harness nie startuje na dostępnych pinach; to nie jest pass) |
| K3f: mutacje k08c/k06b (mutate-*.mjs) i prove-k08c-owned-39 | nie uruchomiono: zależą od pinu CI i tego samego przebiegu harnessu, którego nie udało się odtworzyć (K3e) | NIE ZMIERZONO |

Kryteria niemierzalne w tym środowisku (wymienione osobno): K3e i K3f, powód: pin zgodny z zakresem range-map harnessu k08c (CI pin) nie jest dostępny w klonie; oba drzewa (przed i po) kończą się identycznie z EXIT 2, więc zmiana nie wprowadza regresji widocznej tym sposobem. Uruchomienie nastąpi w CI (job dom-k08c-owned-purchase-pin i dom-k06b-units w .github/workflows/frontend-v2.yml).

Uwagi (nieblokujące dla integracji):
1. Hash stanu końcowego w dispatchu (fecc250dec01b2d2e2e1b1e9f6f1a2dfa5ab2b3c) nie istnieje w repo; poprawny HEAD gałęzi claude-wip/d5-kodh to fecc250dec7d048ae792c5a6df22432d9f228dbe (ten sam prefiks). Oceniono ten commit.
2. Trailer Co-Authored-By w commicie a96244c5d7 to "Claude Haiku 5.5 <noreply@anthropic.com>" (zgodny z wymaganiem systemowym), dispatch podawał "Claude <noreply@anthropic.com>". Nie wpływa na kryteria; do ujednolicenia przez orkiestratora, jeśli dispatch ma być wiążący dosłownie.
3. Ostrzeżenia "ustaw" w identyfikatorze ustawRegulyKontrolera (nieblokujące, istniejący identyfikator) - bez zmian.
4. Polskie ciągi w backtickach w nowych komentarzach (np. `budynki wybudowane`, `niedostępny zakup`) są danymi/UI, dozwolone przez gate jako quoted; nie są błędem.

BLOKADY: brak blokad kodu. Niezmierzone: K3e, K3f (patrz wyżej). Nie wykonano: npm ci w worktree był wykonany tylko tymczasowo; cargo nie dotyczy (brak zmian w Rust), CARGO_TARGET_DIR nie powstał.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator/orkiestrator: potwierdzić, że bramka "Code language" w CI przechodzi na nowym commicie (K1), a przebieg jobów dom-k06b-units i dom-k08c-owned-purchase-pin w CI daje EXIT 0 (K3e/K3f). Bez merge, PR ani pusha z tego etapu.
DEPLOY/PUSH: NIE WYKONANO
