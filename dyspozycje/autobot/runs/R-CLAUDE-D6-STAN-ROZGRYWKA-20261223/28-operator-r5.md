# 28 — Operator r5 (poprawka zarzutów 16 i 17)

STATUS: PASS-WITH-NOTES (etap Operatora: poprawka wykonana; ocenę wydaje Evaluator i Final Control)
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D6-STAN-ROZGRYWKA-20261223
GOAL: poprawić dokładnie zarzut 16 (pełna lista producentów kluczy kontaktu w 10a §3 pkt 6 i oszacowanie B4-E) oraz zarzut 17 (zakres `currentVisible()` 13007-13040 w 13 §3 VIS-1 i w wierszu 153); bez zmian kodu.
Guard: HEAD worktree `4a9f6f7c`, `git status --short` przed zmianą pusty (OK).

ZMIANY/COMMIT (allowlista: katalog runu):
- `10a-operator-r1.md:51` (zarzut 16): pełna lista producentów. Kontakt, 11 wywołań `.add`: W/main.ts :13301, :13325, :22559, :23497, :28922, :29651, :42040, :45871, :46835, :46839, :46866. Odkrycie, 17 wywołań `.add`: :13300, :13324, :22531, :24735, :24767, :27499, :27552, :27698, :27829, :27830, :41964, :41965, :42039, :45872, :46849, :46855, :46861. Pominięto dwa `.add` w komentarzach (:27558, :27609) oraz `.delete` (:27617) i `.clear`, bo nie produkują kluczy.
- `10a-operator-r1.md:67`: oszacowanie B4-E z „mały/średni, 120-200” na „średni, 250-400” (orientacyjnie, bez testów), bo zakres obejmuje 28 wywołań w blokach od :13289 do :46866.
- `13-plan-zbiorczy.md:53` (§2a, wiersz 9): rozmiar S/M na M (250–400) z adnotacją, że wiersz przestaje być „mały”; orkiestrator przenosi go do §2b bez zmiany Lp 9.
- `13-plan-zbiorczy.md:112` i `:153` (zarzut 17): `main.ts:13007-13039` na `13007-13040`. Potwierdzone: `function currentVisible()` w :13007, `return new Set<string>()` w :13039, zamykające `}` w :13040.
- `13-plan-zbiorczy.md:112`: zdanie o zakresie B4-E dopisuje, że producent z VIS-1 to tylko część B4-E. `13-plan-zbiorczy.md:9`: wpis korekty r5.
- `28-operator-r5.md` (ten raport, nowy).
- Commit na `claude-wip/d6-stan-rozgrywka`, bez push.

TESTY:
- Web, `git grep` na 07d2fbd72: `diplomaticallyDiscoveredOwnersSet(...).add` 17 realnych wywołań (19 trafień minus 2 komentarze); `diplomaticContactEstablishedSet(...).add` 11. Wszystkie numery linii zgodne z plikiem.
- Web, `git show 07d2fbd72:gra/src/main.ts`: :13007 `function currentVisible()`, :13039 `return new Set<string>()`, :13040 `}`.
- Nagłówki bloków (:13289, :13308, :22528, :22557, :23491, :24725, :27489, :27546, :27692, :27804, :29646, :41830, :45758, :46769) odczytane przez sed i skrypt, nie z pamięci. Nazwy funkcji podano tylko dla pięciu deklaracji `function` (offerForeign*, updateDiplomaticDiscovery, establishDiplomaticContact, applyAiAudienceRequest). Reszta bez nazwy (NIE_SPRAWDZONO).
- `git diff --check`: rc=0. `git diff --stat` względem bazy: 2 pliki, 6 wstawień, 6 usunięć, wszystkie w katalogu runu.
- Cargo: NIE_ZMIERZONO (temat tylko do odczytu, zgodnie z dispatchem).

BLOKADY: brak blokad tej poprawki. Poza zakresem „dokładnie te punkty” zostawiono historyczne raporty `18-obrona-r2.md:13` i `22-obrona-r3.md:12`, które nadal cytują `13007-13039`. To zapisy rund, nie zmieniano ich.

RUNDY: 5/5 (Operator r5, ostatnia runda). Ostatni werdykt: FAIL (zarzuty 16 i 17 z oceny rundy 4). Po kolejnym FAIL wynik to LIMIT-5-EXCEEDED i wymagana jest decyzja właściciela.
NASTĘPNY KROK: Evaluator (ten sam ID) sprawdza `10a-operator-r1.md:51`, `:67` oraz `13-plan-zbiorczy.md:53`, `:112`, `:153`; Final Control wydaje werdykt dla punktów 1-10 i sprawdza co najmniej 15 odwołań plik:linia po obu stronach.
DEPLOY/PUSH: NIE WYKONANO
MODEL: claude-haiku-5-5 (effort: high)
