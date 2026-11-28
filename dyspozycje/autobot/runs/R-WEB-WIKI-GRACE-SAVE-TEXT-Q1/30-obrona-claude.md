STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-WIKI-GRACE-SAVE-TEXT-Q1 (WIKI2) — obrona Operatora, runda 1 (Obrona Haiku 5.5)
GOAL: Komunikat skarbca bez obietnicy obniżki racji; komentarz nagłówkowy zgodny z FALĄ 941; bez zmian logiki i liczb. Baza: f9314e96e (kandydat), ustalone na f9fef0d81 (origin/main).
ZMIANY-COMMIT: patrz sekcja „Odpowiedzi na zarzuty” i „Pliki”. Commit obrony: czubek gałęzi wskazany w polu sha raportu wywołania.

## Odpowiedzi na zarzuty Evaluatora (118631b43)

**Zarzut 1 (kryterium b, literał „zmniejsz racje”) — PRZYJMUJĘ i poprawiam.**
- Dowód: `gra/src/game/no-negative-stocks.ts:107` zawierał „(dla żywności także zmniejsz racje)”.
- Poprawka (literał + nic więcej): `'. Zwiększ podatki albo rozwiąż jednostkę.'` — usunięte „racje”. Logika nietknięta.
- Uzasadnienie „nie trzeba warunku w logice”: ten literał w produkcji gracza NIE dociera do HUD. Ścieżka gracza (`main.ts:43705`, `ignorujZywnosc: true`) nadpisuje `komunikat` przez `komunikatBramki(...)` (linia ~536) albo zeruje go (linia ~490). Literal z linii 107 jest więc widoczny wyłącznie przy bezpośrednim wywołaniu `evaluateEndTurnStocks` (testy/narzędzia). Mimo to usunięto go, żeby kryterium (b) było spełnione literalnie.
- Test pinujący stary tekst: `gra/tools/no-negative-stocks-end-turn-gate-levers-test.cjs` asercja (i) wymagała `racj` (tabela test|przed|po|powód: (i) komunikat skarbca | przed „podatki, racje i jednostki” | po „podatki i jednostki”, bez „racji” | kryterium (b)). Asercja NIE została osłabiona — zaostrzona (dodano `!/racj/`).

**Zarzut 2 (informacyjny: guard sprawdza tylko wikiBundle, nie podpięty do runnera) — ODRZUCAM z dowodem.**
- Dispatch (sekcja ZADANIE pkt 4) wymaga: „nowy guard przypinający nowe hasła w wikiBundle, mutacja czerwona”. Guard robi dokładnie to.
- Podpięcie do runnera wymagałoby zmiany `gra/package.json` (poza allowlistą). Pozostaje jako uwaga dla FC/orkiestratora (`gra/package.json` nie zawiera żadnego wpisu dla guardów `civpedia-*`).

**Zarzut 3 (informacyjny: t16 vs t17) — ODRZUCAM z dowodem; brak zmiany tekstu.**
- Dispatch napisał „od t17 pojawiają się obozy”. Kod: `gra/src/game/barbarians.ts:700-710` — `barbariansGraceActive(turn) = turn >= 1 && turn <= graceTurns`, a bramka `barbariansGraceBlocksTurnEnd(turnAfterIncrement)` sprawdza turę domykaną N = turnAfterIncrement − 1; `gra/data/ai-params.json` `barbarzyncy_okno_laski_tury = 15`. Okno to tury 1–15, a od domknięcia tury 16 barbarzyńcy działają. Tekst wiki („Po zakończeniu tury 15 ich aktywność wraca (od domknięcia tury 16 działają jak zwykle)”) jest zgodny z kodem. Dispatch był błędny, kod i wiki są spójne.

**Zarzut 4 (informacyjny: komentarz `no-negative-stocks.ts` l.16 nie wspomina, że dla gracza spichlerz nie blokuje) — PRZYJMUJĘ.**
- Poprawiony komentarz nagłówkowy (tylko komentarz): „Gracz zawsze ma ruch naprawczy na blokadzie skarbca (podatek, rozwiązanie jednostki; suwak racji żywności jako dźwignia żywności); brak żywności nie blokuje tury gracza (Q44A).”
- Potwierdzenie: `main.ts:43705` `ignorujZywnosc: true`; `no-negative-stocks.ts:488-492` usuwa braki spichlerza dla gracza.

## Pliki (allowlista)
- `gra/src/game/no-negative-stocks.ts` — 1 literał (linia ~107) + 1 komentarz nagłówkowy (linia ~16). Diff: 2 linie usunięte/zmienione, logika i liczby nietknięte.
- `gra/tools/no-negative-stocks-end-turn-gate-levers-test.cjs` — asercja (i) przepięta wg tabeli powyżej (zaostrzona).
- `dyspozycje/autobot/runs/R-WEB-WIKI-GRACE-SAVE-TEXT-Q1/30-obrona-claude.md` — ten raport.
- Zarzut 1/4 zmieniał wyłącznie te pliki. `wikiBundle.json`, `docs/**` i guard NIE były ruszane w tej rundzie (nie ma w nich zmian dotyczących zarzutów).

## Uwaga do FC (poza zarzutami, NIE zmieniane)
- Komunikat skarbca gracza (`komunikatBramki`, linia ~617) wypisuje w „Pomogą:” WSZYSTKIE dźwignie z zyskiem > 0, także `suwak-zywnosc` opisany jako „obniżka racji żywności: +N żywności/turę”. Opis jest poprawny (podaje jednostkę żywności), ale w komunikacie bramki skarbca pojawia się słowo „racji”. Literał `OPIS_DZWIGNI_ID` (linia ~606) jest w produkcji widoczny. Zmiana wymagałaby modyfikacji opisu dźwigni żywności (poza tym, co kryterium (b) dosłownie wymaga, bo kryterium dotyczy „komunikatu skarbca” w sensie literału z l.107). Decyzja dla FC: akceptacja (opis podaje „żywności”, nie obiecuje wpływu na skarbiec) albo osobny temat.

## Testy (surowe wyniki, uruchomione w worktree po poprawkach)
- `npx tsc --noEmit` → exit 0
- `node tools/no-negative-stocks-test.cjs` → 25 passed, 0 failed
- `node tools/no-negative-stocks-end-turn-gate-levers-test.cjs` → 34 passed, 0 failed (przed przepięciem asercji (i): 33 passed, 1 failed — FAIL „(i) komunikat wskazuje podatki, racje i jednostki”, oczekiwany skutek zmiany literału)
- `node tools/no-negative-stocks-endturn-test.cjs` → 19 passed, 0 failed
- `node tools/no-negative-stocks-projection-test.cjs` → 49 passed, 0 failed
- `node tools/no-negative-stocks-c2-test.cjs` → 44 passed, 0 failed
- `node tools/no-negative-stocks-ai-test.cjs` → 8 passed, 0 failed
- `node tools/no-negative-stocks-ai-t2-test.cjs` → 11 passed, 0 failed
- `node tools/no-negative-stocks-ai-from-turn1-test.cjs` → 27 passed, 0 failed
- `node tools/end-turn-block-event-test.cjs` → passed=36 failed=0
- `node tools/starvation-no-food-gate-test.cjs` → 31 passed, 0 failed
- `node tools/save-block-pre-capital-test.cjs` → PASS=26 FAIL=0
- `node tools/glod-wojska-karencja-test.cjs` → 40 pass, 0 fail
- `node tools/civpedia-okno-laski-zapis-tekst-guard-test.cjs gra/src/data/wikiBundle.json` (z korzenia worktree) → GREEN 10 PASS, 0 FAIL
- NIE ZMIERZONO: testy wymagające buildu/przeglądarki (c3-turn, ai-t2-behavior, end-turn-*-live, gameplay-runtime, input-stability). Build w `gra/` zakazany; brak Chromium w tej rundzie.
- Uwaga środowiskowa: `npm ci --ignore-scripts` w worktree (71 pakietów), bez `npm run build`.

## BLOKADY
brak

RUNDY: 1/5 (Obrona 1)

NASTĘPNY KROK: Final Control (sprawdzić decyzję o „racji” w „Pomogą:” oraz wybór literału dla zarzutu 1).

DEPLOY-PUSH: NIE WYKONANO
