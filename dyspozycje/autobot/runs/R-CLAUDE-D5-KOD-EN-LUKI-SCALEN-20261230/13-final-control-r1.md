STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-LUKI-SCALEN-20261230
GOAL: Linie dopisane przy rozwiązywaniu konfliktu są sprawdzane przez tools/i18n/check-new-code-en.mjs, a brak refu wip daje NIE SPRAWDZONO z poleceniem fetch, nigdy zielone i nigdy cała historia.
ZMIANY/COMMIT: Badany stan c81648f24f4904929d1c656141d4419ea64e96d2 (gałąź claude-wip/d5-kod-en-luki). Merge-base z bazą 0418d4df5391225fff7de7522df43a818aa5588e = baza. Zakres diff base..HEAD (allowlista): tools/i18n/check-new-code-en.mjs (+80/-16 łącznie z testem), tools/i18n/check-new-code-en.test.mjs (+104), katalog runu (00-dispatch.md, 12-obrona-r1.md). Poza allowlistą: brak. gra/: brak zmian. Commity: f108043095 (dispatch), 6c40fa17f2 (kod), c81648f24f (odpowiedź Obrony, bez zmian kodu). FC nie commitował ani nie pushował.

TESTY (wszystko na świeżym worktree w scratchpadzie, usunięty po pracy):
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 688 testów, 688 pass, 0 fail, exit 0.
- node tools/i18n/check-new-code-en.mjs --base 0418d4df5391225fff7de7522df43a818aa5588e: 0 hit(s), 4 warning(s) (ostrzeżenia niebloking, polskie słowa w kodzie testów), 168 linii in-scope, exit 0.
- actionlint .github/workflows/*.yml: exit 0.
- git diff --check 0418d4df..HEAD: exit 0.
- Test przeciw staremu skryptowi (base 0418d4df, ten sam plik testowy, w kopii poza worktree): 26 pass / 4 fail; czerwone: test 26 (linia ręczna w scaleniu, CI shape), test 28 (linia ręczna, --check-merged-side), test 29 (zero base bez refu wip, oczekiwany exit 3 + fetch), test 21 (zmiana treści notatki o scaleniach). Test 27 (linia powtórzona z rodzica nie liczona ponownie) przechodzi na obu wersjach, zgodnie z oczekiwaniem.
- Porównanie stary vs nowy skrypt na 7 zakresach prawdziwej historii (base..HEAD, f108043095..HEAD, 6c40fa17f2..HEAD, 4 ostatnie merge z pierwszym rodzicem jako baza): kody wyjścia identyczne (0/0) i 0 trafień we wszystkich. Na zakresach base..HEAD, f108..HEAD i 6c40..HEAD wyjście identyczne bajt w bajt. Na 4 zakresach merge różni się tylko treść notatki (zweryfikowane diffem: zmieniona linia 2 notatki o merge, reszta identyczna). Kształt CI (--push, --base z SHA) i zero-base z obecnym refem wip: identyczne wyjście i kod 0.

KRYTERIA K1 (z dispatchu; brak dopisków rund poza dispatchem w wejściu FC):
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| W1 pomiar PRZED na V1/V2 w klonie | Brak osobnego klonu w scratchpadzie (klon pełnego repo przekroczył czas). Pomiar przed zastąpiono uruchomieniem nowych testów na skrypcie sprzed poprawki: testy 26, 28 (V1) i 29 (V2) czerwone na starym skrypcie, zielone na nowym. Kody wyjścia przed poprawką nie zostały zapisane osobno. | spełnione z zastrzeżeniem (reprodukcja przez fixtury testowe, nie w klonie) |
| W2 przyczyna plik:linia | Baza 0418d4df: tools/i18n/check-new-code-en.mjs:1255 `if (!ownSet.has(commit))` pomija każdą linię, której blame wskazuje na commit scalenia, bez sprawdzenia, czy linia pochodzi od rodzica. Nowy kod: ~1290-1302 (handWritten = mergeSet.has(commit) && !mergeParentLines(...).has(text)). | spełnione |
| W3 linia ręczna w scaleniu czerwieni; linie z rodziców nie liczone drugi raz | Test 26, 28: linia ręczna trafienie (zielone na nowym). Test 27: linia obecna w rodzicu nie liczona (zielone na obu). Luka file-level opisana w notatce 1 zarzutu (poza zakresem werdyktu, patrz niżej). | spełnione |
| W4 HEAD bez refu wip: NIE SPRAWDZONO (kod 3) z poleceniem fetch | Test 29 zielony na nowym, czerwony na starym (exit 3 + komunikat z `git fetch --no-tags origin <gałąź wip>:refs/remotes/origin/<gałąź wip>`). Ręczny klon bez refu nie został zbudowany (timeout klonu). | spełnione z zastrzeżeniem (przez test) |
| W5 zachowanie CI bez zmian poza (a) i (b), porównanie na >= 6 zakresach | 7 zakresów (patrz TESTY): kody identyczne, 0 trafień; różnica tylko w treści notatki na zakresach merge. Kształt --push zmierzony na base..HEAD. Nie mierzono PR-u ani nowej gałęzi w CI (brak dostępu do GitHub Actions z tej sesji). | spełnione w zmierzonym zakresie; PR/nowa gałąź nie zmierzone |
| W6 testy node, actionlint, KOD-EN --base 0418d4df, git diff --check | 688/688 pass; actionlint exit 0; KOD-EN exit 0, 0 hit; diff --check exit 0 | spełnione |
| Reguła przeciw samooszukiwaniu (każde wyłączenie z przypadkiem czerwieniącym) | Przegląd diffu: nowe ścieżki nie wyłączają sprawdzenia; czerwone przypadki 26, 28, 29 pokazują, że sprawdzenie działa. Early return dla commits.length===0 istnieje w bazie. | spełnione (przegląd diffu) |
| Allowlista i granice (bez gra/, bez merge/PR/push, bez Cargo) | Diff tylko w allowlistcie; brak zmian w gra/; brak Cargo i Tauri | spełnione |
Kryteria niemierzalne w tej rundzie: brak. Kroki poza zakresem FC (merge, PR, push, rerun CI) nie były wykonywane.

ZARZUTY (brak odpowiedzi na zarzuty; każdy liczony jako PRZYJMUJĘ):
1. Zarzut "brak ustaleń" z notatkami:
   - Notatka 1 (dopasowanie tekstowe na poziomie pliku, mergeParentLines): zweryfikowana w kodzie. Ręcznie dopisana linia, której przycięty tekst już występuje w tym samym pliku w rodzicu, nie jest liczona. To zgodne z literą W3 ("niewystępująca w żadnym rodzicu") i z testem 27, ale jest to luka, której nie zamyka żaden test. Werdykt: DO DECYZJI CZŁOWIEKA (właściciel świadomie akceptuje tę granicę albo zleca kolejny temat na dopasowanie per linia/hunk). Nie blokuje integracji.
   - Notatka 2 (cztery ostrzeżenia o polskich słowach w kodzie testów i komunikatach): potwierdzone przez wynik skryptu, są ostrzeżeniami, nie blokują (exit 0). Werdykt: ODDAL.
   - Notatka 3 (gałąź przy 6c40 zawiera tylko 00-dispatch.md): fakt organizacyjny bez wpływu na kod ani bramki. Werdykt: ODDAL.
Zarzut 1 jako całość: ODDAL (ustalenia bez wpływu na werdykt); luka z notatki 1 przekazana właścicielowi jako DO DECYZJI CZŁOWIEKA.

BLOKADY: Brak blokad technicznych. Nie zbudowano klonu bez refu wip (W4 potwierdzone testem). Brak pomiaru PR/nowej gałęzi w CI.
RUNDY: 1/10
NASTĘPNY KROK: Integracja orkiestratora po decyzji właściciela co do luki z notatki 1 (DO DECYZJI CZŁOWIEKA; nie blokuje). Bez Obrony.
DEPLOY/PUSH: NIE WYKONANO
