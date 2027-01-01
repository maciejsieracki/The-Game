STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-FRONT-20261231
GOAL: Poz. 165. Ustalić, dlaczego partia 6 przeszła bramki z czerwonym frontem, i naprawić tak, żeby zmiana src-tauri/frontend-v2/** (locales/**, tools/i18n-overlay) uruchamiała typecheck i testy node domyślnie.
ZMIANY/COMMIT: Ocenione 0702d29124497eb8c01bfe6795e0044bc9aa9bd8 (gałąź claude-wip/d5-bfront), merge-base z 49012d1684 zgodny. Zakres diffu (allowlista tools/** + katalog runu): tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, tools/bramki-dlugie.test.mjs, dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-FRONT-20261231/00-dispatch.md, 12-obrona-r1.md. gra/ nietknięte. FC niczego nie commitował ani nie zmieniał w gałęzi autora.
TESTY: patrz tabela K1 poniżej. Wynik ogólny: node --test tools/*.test.mjs 747/747; node --test tools/bramki-dlugie.test.mjs 11/11; node --test tools/bramki-przed-push.test.mjs 70/70; git diff --check 49012d1684 HEAD rc 0; check-new-code-en 0 trafień; JSON mapy poprawny; node tools/bramki-dlugie.mjs --lista --tylko client,bridge,frontend rc 0.
BLOKADY: brak blokad FC. Pomiar czasu bramki frontend-v2-testy-node nie został powtórzony (patrz niezmierzone).
RUNDY: 1/10
NASTĘPNY KROK: Decyzja Operatora w sprawie rozszerzenia wzorca bramki-dlugie-testy o tools/bramki-przed-push.map.json (zarzut 2). Pozostałe ustalenia zamknięte, bez poprawki kodu. Integracja i deploy poza zakresem FC.
DEPLOY/PUSH: NIE WYKONANO

## Przyczyna (K1)
W mapie bazowej 49012d1684 wpis `frontend-v2-testy-node` miał `"szybka": false` w tools/bramki-przed-push.map.json:268. Dlatego zmiana frontendu wybierała tę bramkę tylko jako długą, a w planie szybkim pokazywała ją jako NIE URUCHOMIONO. Po zmianie na `"szybka": true` (HEAD :268) plan dla zmian frontendu obejmuje ją domyślnie.

## Tabela kryteriów (K1 / K2 / K3)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: przyczyna z plik:linia | `git show 49012d1684:tools/bramki-przed-push.map.json` linia 268 = `"szybka": false` dla frontend-v2-testy-node; w HEAD linia 268 = `"szybka": true` | spełnione |
| K2a: zmiana src-tauri/frontend-v2/src/** i locales/** uruchamia typecheck i testy node domyślnie (bez --pelne) | Symulacja: untracked `src-tauri/frontend-v2/src/fc-probe.ts` i `locales/fc-probe.ftl` w worktree, `node tools/bramki-przed-push.mjs --plan --base HEAD`. Sekcja "Szybkie bramki" zawiera frontend-v2-szybkie (npm run typecheck && typecheck:harness && check && harness:i18n && harness:i18n:mutate) i frontend-v2-testy-node (node --test na src/ i tools/ z sondą). Sztuczne pliki usunięte, drzewo czyste. | spełnione |
| K2b: tools/i18n-overlay (src-tauri/frontend-v2/tools/i18n-overlay.mjs) | Test `D5-165: a change of frontend, locales or the frontend i18n overlay ...` w bramki-przed-push.test.mjs; 70/70 zielone | spełnione |
| K2c: test mapy | `node --test tools/bramki-przed-push.test.mjs` 70/70; `node --test tools/bramki-dlugie.test.mjs` 11/11 | spełnione |
| K2d: mutacja czerwieni | Test `D5-165: a red node test fails the frontend node test gate` (fixture: zielony -> CZERWONA po dodaniu czerwonego testu) w bramki-przed-push.test.mjs; zielony w 70/70 | spełnione |
| K2e: czasy | Nie zmierzono ponownie przez FC. Powód: bramka trwa ok. 130 s real (ponad 2 min CPU), a dispatch wymaga porównywalnych warunków przy równoległych tematach na 4 rdzeniach. Dane autora w opisie mapy: 128 s real, 218-231 s CPU (3 pomiary), r2: 149,6 s real. | niezmierzone (patrz sekcja niezmierzone) |
| K3a: tools/*.test.mjs | `node --test tools/*.test.mjs` (w worktree 0702d29): tests 747, pass 747, fail 0, rc 0 | spełnione |
| K3b: git diff --check | `git diff --check 49012d1684 HEAD` rc 0 | spełnione |
| K3c: check-new-code-en | `node tools/i18n/check-new-code-en.mjs --mode error --base 49012d1684 --fallback-base origin/main --push --check-merged-side`: 0 trafień, 0 ostrzeżeń, 42 dodane linie w 2 plikach, rc 0 | spełnione |

## Niezmierzone
- K2e (czasy bramki frontend-v2-testy-node w warunkach równoległych): nie zmierzono ponownie, patrz tabela. Dane z mapy zostają pod odpowiedzialnością autora.

## Zarzuty

1. tools/bramki-dlugie.test.mjs:133-139 (asercja "frontend group" po zmianie mapy). NAPRAW (już wykonane w 0702d29124). Weryfikacja: test ma teraz asercję `frontend-*` = brak długiej grupy (linia 137) i `szybka === true` dla frontend-v2-testy-node (linia 138). `node --test tools/bramki-dlugie.test.mjs` = 11/11 na 0702d29. `node tools/bramki-dlugie.mjs --lista --tylko client,bridge,frontend` rc 0. Teza "10/11" dotyczy stanu przejściowego (sama zmiana mapy bez testu), nie stanu oddanego.

2. Regresja niewykryta przez bramki: bramki-dlugie-testy nie jest wyzwalana zmianą map.json. Weryfikacja: wzorzec bramki-testy `tools/bramki-przed-push*` pasuje do map.json (uruchamia bramki-przed-push.test.mjs), a wzorzec bramki-dlugie-testy to `tools/bramki-dlugie*`, więc zmiana map.json jej nie wyzwala (map.json:600-605). Test bramki-dlugie.test.mjs czyta prawdziwą mapę (test "repository: ..."), więc przyszła zmiana mapy może go zepsuć bez sygnału. Obecnie test przechodzi (11/11), a zarzut dotyczy ryzyka przyszłego, nie defektu tego commita. Oczekiwana poprawka z dispatchu (autor uruchamia node --test tools/bramki-dlugie.test.mjs w K3 i raportuje) jest spełniona w tej rundzie. Rozszerzenie wzorca to decyzja Operatora. ODDAL jako blokadę; DO DECYZJI CZŁOWIEKA jako opcjonalne rozszerzenie wzorca.

3. [nit] tools/bramki-przed-push.map.json:723 (powód dla wzorca `node --test "${files[@]}"`). NAPRAW (już wykonane w 0702d29124). Zdanie "Bramka dluga: NIE URUCHOMIONO bez --pelne." zastąpione opisem bramki szybkiej (szybka: true od D5-165). Weryfikacja: map.json w HEAD, JSON parsuje się poprawnie.

## Wniosek
Zarzuty 1 i 3 są rozstrzygnięte w 0702d29. Zarzut 2 wymaga decyzji Operatora o wzorcu bramki-dlugie-testy. Brak ustaleń do naprawy przed integracją. Orzeczenie: PASS-WITH-NOTES, defenseNeeded=false.

Worktree weryfikacyjny /tmp/claude-0/s/978716030049/scratchpad/fc-D5-BRAMKI-FRONT-20261231-r1 usunięty. Log pełnych testów: /tmp/claude-0/s/978716030049/scratchpad/fc-r1-alltests.log.
