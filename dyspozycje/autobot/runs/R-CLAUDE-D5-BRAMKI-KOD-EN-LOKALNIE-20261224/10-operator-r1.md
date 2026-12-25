# 10-operator-r1 — R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224
GOAL: Wynik kroku i18n-kod-en przed pushem jest prawdziwy. Awaria środowiska (brak origin/main, brak obiektu, brak wspólnej historii, błąd git, brak strony wip przy scaleniu) nie wygląda jak błąd w kodzie (L1). Błąd autora (trafienie, dopuszczenie bez powodu) nadal czerwony (L2). Gdy HEAD jest scaleniem, sprawdzane są własne linie drugiej strony względem wip, bez zgłaszania linii już obecnych na wip (L3). Zwykły przypadek bez zmiany wyniku i czasu, CI bez zmiany zachowania (L4). 0 fałszywych czerwieni na wip + gałęzie -fc (L5). Testy na tymczasowych repozytoriach i mutacje (L6). Komplet bramek L7.

ZMIANY/COMMIT:
- Commit: `d7e6a2523030922521beaa283a54e20e7209852c` w gałęzi `claude-wip/d5-kod-en-lokalnie` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-lokalnie`), baza `972f7b077` (dispatch), nie pushowany.
- Allowlista (5 plików, `git add` po nazwie): `tools/bramki-przed-push.map.json`, `tools/bramki-przed-push.mjs`, `tools/bramki-przed-push.test.mjs`, `tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs`. Diff: 347 wstawień, 23 usunięć.
- Nie zmieniono: `gra/`, workflow `.github/`, `WERSJE.md`, Cargo, `tools/i18n/kod-en-dopuszczenia.tsv`.
- Raport (ten plik) nie jest w commicie (uniknięcie samoodniesienia do SHA); leży nieśledzony w katalogu runu.

Co zrobiono:
1. `check-new-code-en.mjs`: kod wyjścia 2 zostaje dla błędu użycia i konfiguracji (dopuszczenie bez powodu, czerwona). Kod 3 = kontrola nie dokończona z przyczyny środowiska: brak commita/obiektu/refu (w tym `origin/main`), brak wspólnej historii, błąd git, oraz scalenie, w którym nie da się ustalić strony wip. Komunikat przy brakującym `origin/<gałąź>` podaje gotowe polecenie: `git fetch --no-tags origin main:refs/remotes/origin/main`.
2. Scalenie HEAD: funkcja `lintOneRange` (dawna treść `lintRange`) plus `lintRange` dokładający drugi przebieg. Strona wip = rodzic dokładnie równy tipowi kandydata lub fallbacku, a gdy takiego nie ma, jedyny rodzic leżący na tej samej linii historii (`pickWipSide`). Druga strona: własne commity (pierwszy rodzic, bez commitów osiągalnych z tipów referencyjnych, bez commitów już sprawdzonych przy HEAD) są oceniane na liniach `git diff wip..HEAD` z blame na HEAD. Linia już obecna na wip nie jest w tym diffie, więc nie jest zgłaszana. Oba kierunki scalenia (wip→gałąź i gałąź→wip) dają ten sam wynik, bez podwójnego zgłoszenia.
3. Granice opisane w notach wyniku, nie cicho: scalenia głębiej niż HEAD (liczba w `merges not linted`, nota „deeper than the head”); ręcznie napisane linie rozwiązania konfliktu w scaleniu HEAD (znana luka z nagłówka); scalenie z 3+ rodzicami i scalenie, w którym obie strony leżą na wip albo żadna nie leży, są NIE SPRAWDZONO.
4. `bramki-przed-push.mjs`: nowe pole bramki `kodNieSprawdzono`. Gdy skrypt zwróci ten kod, bramka jest NIE SPRAWDZONO z powodem (ostatnia linia `error:`/`nie sprawdzono:`) i `co uruchomic:`. Trafienia i inne kody nadal CZERWONA. Mapa: `i18n-kod-en` ma `kodNieSprawdzono: 3` i `podpowiedz` z poleceniami fetch dla `origin/main` i gałęzi wip.

## POMIAR PRZED / PO

Warunki: worktree `wt-kod-en-lokalnie`, obciążenie hosta 2.7–3.6 (inne tematy na 4 rdzeniach), czasy `real`/`user` w sekundach, pomiary przeplatane stary/nowy.

| Pomiar | PRZED (stary skrypt) | PO (nowy skrypt) |
|---|---|---|
| Bramka i18n-kod-en, zwykły HEAD (L4), 5 pomiarów, średnia real / user | 0.401 / 0.306 | 0.391 / 0.299 |
| Pojedynczy pomiar PRZED (przed jakąkolwiek zmianą) | real 0.372, user 0.293, sys 0.085 | — |
| `new-code-en` na `--base 0e5c01ce…` (samokontrola) | — | exit 0, 0 trafień, 19 ostrzeżeń |
| L1: klon płytki bez origin/main | exit 2 → runner CZERWONA | exit 3 → NIE SPRAWDZONO, z poleceniem `git fetch --no-tags origin main:refs/remotes/origin/main` |
| Scalenie próbne, skrypt wall time (5 gałęzi -fc) | ~0.5 s | ~1.0 s |

Liczby zgodne: zwykły przypadek bez zmiany wyniku (`own commits 22; merges not linted 3` przed i po) i w granicach szumu czasowego.

## TESTY

- `node --test tools/i18n/check-new-code-en.test.mjs`: 101/101. Nowe: 7 testów scalenia i NIE SPRAWDZONO (trafienie przy scaleniu na wip, linia już na wip nie zgłoszona, scalenie na gałęzi zgłoszone raz, czyste scalenie, strona nieustalona = exit 3, scalenie głębsze, brak origin/main = exit 3 z poleceniem). Zaktualizowano 5 asercji z kodu 2 na 3 (błędy awarii klona/gita, zgodnie z kontraktem).
- `node --test tools/bramki-przed-push.test.mjs`: 62/62. Nowe: `lastLineMatching`/`lastNonEmptyLine`, runner z deklarowanym kodem NIE SPRAWDZONO (czerwień przy 1 i 2), mapa L1, prawdziwy L1 na płytkim klonie bez origin/main (runGate → NIE SPRAWDZONO z poleceniem).
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` (L7): 251/251, 0 błędów, 10.9 s.
- `actionlint .github/workflows/*.yml`: exit 0 (workflow nie zmieniony).
- `git diff --check` (staged i niestaged): czysto.
- Samokontrola `node tools/i18n/check-new-code-en.mjs --mode error --base 0e5c01ce764775fc58ace92d04a7aae163a3a126`: exit 0, 0 trafień, 19 ostrzeżeń (nieblokujące: słowa polskie bez diakrytyków w literałach i komentarzach, np. `sprawdzono`, `wyjscia`; zgodnie z regułą warn).

Mutacje (L6). Każdy plik kopiowany do `scratchpad/mut/*.bak` i przywracany kopią, potem `cmp` = identyczny:
- A: usunięty drugi przebieg scalenia → 4 niezaliczone (3 testy scalenia + wiersz pliku). Test „Polish line ... is a hit when the merge is made on wip” pada, więc L3 jest chroniony.
- B: NIE SPRAWDZONO pokazywane jako CZERWONA → 2 testy (runner z kodem NIE SPRAWDZONO; L1 real).
- C: kod 3 mapowany na 2 → 7 testów (w tym 5 zmienionych asercji, L1 real, test brakującego fallbacku).

## TRIAL L5 (wip + gałęzie -fc)

Warunki: wip przypięty do `66e84485226371dc2b4031dedbd1590de668b068` (ref `refs/remotes/origin/rust-port-wip/civ3-claude-20261220` w chwili pomiaru; przesuwa się, bo refy są współdzielone z innymi tematami). Każda gałąź scalona osobno do wip w tymczasowym worktree (`--no-ff`); konflikty w ścieżkach (608–617 na gałąź, głównie dokumentacja i `.claude`/`.cursor`) rozwiązane na stronę wip, bo gałęzie -fc są ze starej linii rozwoju (~8994 commity od wspólnego przodka).

| Gałąź -fc (dział) | Konflikty rozwiązane na wip | Nowy skrypt | Stary skrypt |
|---|---|---|---|
| MINTCAPITAL (ekonomia / mennica) | 608 | 0 trafień, 0 ostrzeżeń; 1 własny commit, 14 linii w 1 pliku | `own commits 0`, `merges not linted 1` |
| HOTSEATHUD (UI / hotseat) | 608 | 0 / 0; 1 commit, 14 linii | `own commits 0`, `merges not linted 1` |
| RIVBEST (rzeki / teren) | 617 | 0 / 0; 1 commit, 14 linii | `own commits 0`, `merges not linted 1` |
| CULTRELANALYSIS (kultura) | 608 | 0 / 0; 1 commit, 14 linii | `own commits 0`, `merges not linted 1` |
| TRUCEPRICE (dyplomacja) | 608 | 0 / 0; 1 commit, 14 linii | `own commits 0`, `merges not linted 1` |

Wynik: 0 czerwieni (brak fałszywych), 0 trafień do ręcznej weryfikacji. Trial pokazuje, że nowy skrypt ocenia własny commit gałęzi (stary go pomija), ale nie daje trafienia, więc sam nie dowodzi wykrywania. Wykrywanie i brak zgłoszenia linii już obecnych na wip potwierdzają testy na tymczasowych repozytoriach (wyżej). Wcześniejsza próba z ALLFLAGS, DIPLOLEVELS, FOODAUDIT, CULTIMPL dała 0 własnych commitów po stronie gałęzi (commity osiągalne z origin/main), też bez trafień; te trzy gałęzie nie są brane do wyniku.

## BLOKADY / NOTATKI DLA EVALUATORA

1. Nieaktualny komentarz w `.github/workflows/code-language.yml` (ok. linii 57–61) mówi „exit 2 by design”. Po zmianie awaria kończy się kodem 3. Job nadal pada (kod niezerowy), więc zachowanie CI się nie zmienia. Plik jest poza allowlistą: wymaga osobnej zmiany dokumentacji.
2. Pre-existing, poza zakresem: uruchomienie kroku z HEAD = tip wip (`--head refs/remotes/origin/rust-port-wip/civ3-claude-20261220`) trwa ponad 100 s w starym i nowym skrypcie (zakres własnych commitów to cała historia wip ponad origin/main). Nie zmieniano; kandydat na osobny temat.
3. Granice (jawne w notach): scalenia głębiej niż HEAD, ręczne linie rozwiązania konfliktu w scaleniu HEAD, scalenie z 3+ rodzicami i scalenie bez jednoznacznej strony wip (w tym obie strony na wip) są NIE SPRAWDZONO lub opisane, nie ZIELONE po cichu.
4. Trial L5 jest ograniczony: gałęzie -fc są ze starej linii rozwoju, więc konflikty są duże (rozwiązane na stronę wip) i żadna nie wniosła trafienia.
5. Trailer commitu: użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z atrybucją sesji, zamiast linii `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. `Claude-Session` identyczny.
6. Sprzątanie: worktrees próbne usunięte (`git worktree list` bez `trial`), klon płytki usunięty, bez Cargo, bez pusha, bez PR, bez merge.

NASTĘPNY KROK: Evaluator weryfikuje L1–L7 na commicie `d7e6a2523030922521beaa283a54e20e7209852c` w worktree tematu (bez integracji). Final Control i integracja po nim.

DEPLOY/PUSH: NIE WYKONANO

RUNDY: 1/5
