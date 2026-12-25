> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 13-final-control-r1 — R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225
GOAL: kto zmienia renderer, moze przed pushem jednym poleceniem porownac z webem wybrane sceny; gdy narzedzi brakuje, dostaje NIE SPRAWDZONO z gotowym poleceniem, nigdy zielone.
ZMIANY/COMMIT: FC nie zmienial kodu ani nie commitowal. Zmierzony stan: e5965f3e586d304c85eb9fd3ee8a85b6ac691ed3 (claude-wip/d5-wc-lokalnie). Baza 8732ae63d jest przodkiem (merge-base zgodny). Zakres = allowlista: 8 plikow, 3 w katalogu runu i 5 w tools/ (web-compare-lokalnie.mjs, .test.mjs, bramki-przed-push.mjs, .test.mjs, .map.json). Zero zmian w gra/, rust-port/, .github/, WERSJE.md.
TESTY: zob. tabele K1 nizej. Skroty: node --test tools/web-compare-lokalnie.test.mjs 23/23; node --test tools/bramki-przed-push.test.mjs 64/64; node --test tools/*.test.mjs tools/i18n/*.test.mjs 396/396; realny przebieg ZIELONY (terrain, cities; medium i high); mutacja CZERWONA (cities; medium i high).
BLOKADY: brak. Nie wykonano: B4 dla brakujacego node (bez node nie startuje ani skrypt, ani runner; nie da sie tego zmierzyc bez usuwania node).
RUNDY: 1/5
NASTEPNY KROK: Operator r2 (ten sam ID i galaz) usuwa wady 1-4 z ustalen; potem Evaluator i Final Control r2.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty (orzeczenie per numer)

1. NAPRAW (wykonane, zweryfikowane). PIN bez obiektu commitu daje NIE SPRAWDZONO z 'git fetch --no-tags --depth=1 origin <pin>', exit 3. Pomiar: PIN=0000000000000000000000000000000000000000 WEB_COMPARE_WORK=<swiezy katalog> node tools/web-compare-lokalnie.mjs → 'nie sprawdzono: brak obiektu commitu pinu weba 000000000 ...; co uruchomic: git fetch --no-tags --depth=1 origin 0000...', exit 3. Test :161 zielony.

2. NAPRAW (wykonane, zweryfikowane), ale patrz wady 1 i 2 ponizej. Werdykt powodow: 'WYNIK: CZERWONA - ...; powody: jakosc medium: sceny poza progami compare.mjs' (pomiar mutacji ponizej). Log przygotowania jest podawany ('log przygotowania: .../logs/...-prep.log'). Odpowiedz podaje przykladowy kod 1; moj pomiar dla commitu bez gra/ dal kod 2 (zachowanie zgodne, liczba w odpowiedzi nieistotna). Teza 'kazdy inny blad przygotowania = CZERWONA' jest falszywa dla bledu kompilacji z 'network' w tekscie (wada 1).

3. (a) NAPRAW (wykonane). Przeglądarka nieuruchomiona w jednej scenie plus RESULT FAIL w innej daje CZERWONA (MEASURED_FAIL, linie 67, 106-109; test :173 zielony).
   (b) ODDAL. Sprawdzone: run.sh:153-158 dopisuje do FAILED takze scene 'web render failed', a run.sh:176-178 wypisuje cala liste jako 'scenes over the thresholds...'. Wyzwalacz 'scenes over the thresholds' zamieniloby brak przegladarki w CZERWONA i zlamalo test :123 (BROWSER_MISSING). Decyzja zgodna z dispatchem (B4: brak przegladarki = NIE SPRAWDZONO).
   (c) ODDAL. NOT_REFERENCE_FRAME zostaje NIE SPRAWDZONO z nazwanym RESULT FAIL w powodzie (linie 111-116; test :179 zielony). Uzasadnienie: naglowek run.sh (linie 82-89) i reference.mjs ustawiaja rasteryzator wedlug jakosci dla calego przebiegu. Zastrzezenie: run.sh mowi tez o wyjatkach per scena (lower quality). Wynik nie jest zielony (exit 3), wiec bezpieczne.

4. NAPRAW (wykonane, zweryfikowane). SCENES_HINT (linia 47) pojawia sie w wyjsciu (linia 289), w NIE SPRAWDZONO (283, 347) i w opisie mapy. Pomiar: node tools/web-compare-lokalnie.mjs --plan → 'zestaw zmieniasz tak: WEB_COMPARE_SCENES="<sceny>" ...', exit 0. Test :193 zielony. Opis bramki nie jest drukowany przez --plan runnera; to zgodne z odpowiedzia i nie zmienia wyniku.

## Ustalenia nowe (wymagaja poprawki w r2)

1. NAPRAW, wada realna. tools/web-compare-lokalnie.mjs:68 (NETWORK, zawiera gole 'network') i :128-136 (classifyPrep). Realny blad kompilacji bundla zostaje sklasyfikowany jako NIE SPRAWDZONO 'brak sieci...'. Odtworzone: swiezy WEB_COMPARE_WORK, PIN=9defa84658e373cb79951e42cee6b4facb01e902 (root repo, gra/ obecne) → esbuild 'Could not resolve "./map/road-network"' → exit 3 'brak sieci przy przygotowaniu bundla web (npm w katalogu roboczym)'. Sprzeczne z komentarzem w liniach 126-127 i z testem :135-139, ktory nie obejmuje wyjscia esbuild. Poprawka: usunac gole 'network'; dopasowywac tylko tokeny sieciowe npm/Node (ENOTFOUND, EAI_AGAIN, ECONNREFUSED, ETIMEDOUT, E403, 403 Forbidden); dodac test: wyjscie esbuild z 'road-network', code 1 → CZERWONA; 'npm ERR! code ENOTFOUND' dalej NIE SPRAWDZONO.

2. NAPRAW, wada (zle polecenie). tools/web-compare-lokalnie.mjs:315 podaje 'bash tools/web_compare/build-web.sh <katalog roboczy>'. Taka sciezka nie istnieje (ls tools/web_compare → brak); poprawna: rust-port/renderer/tools/web_compare/build-web.sh (zob. BUILD_WEB_SH, linia 39). Odtworzone w wyjsciu przebiegu. Poprawka: poprawna sciezka w podpowiedzi plus test.

3. NAPRAW, nit. tools/web-compare-lokalnie.test.mjs:234 — asercja '--plan: nic nie uruchomiono|nie sprawdzono:' przechodzi takze, gdy plan nie dziala. Poprawka: asercja na brak katalogu roboczego po --plan. Testy :221 i :232 ustawiaja WEB_COMPARE_WORK w repo (HERE/..); dzis bezpieczne, lepiej katalog tymczasowy.

4. NAPRAW, nit. tools/bramki-przed-push.map.json:132 (gate web-compare-lokalnie) nie ma podpowiedz. Przy braku cargo lub npm runner (tools/bramki-przed-push.mjs:448-449) pokazuje 'brak narzedzia cargo' bez polecenia. Poprawka: podpowiedz w mapie albo swiadomy opis.

## Ponowne pomiary K1 (stan e5965f3e5)

| Kryterium | Pomiar (polecenie → wynik) | Wynik |
|---|---|---|
| B1 wykonalnosc, czasy | Prep z pustego katalogu roboczego: 'przygotowanie bundla web: 2.5 s'; drugi przebieg: 0.2 s. Pierwszy przebieg medium (kompilacja testu z feature gpu): 62.9 s; high (po kompilacji): 9.5 s. Warm, time -p: terrain medium real 2.63 / user 2.26 s; cities medium 4.24 / 2.29; terrain high 3.58 / 2.08; cities high 7.24 / 3.89. Obciazenie 4 rdzeni ~4-5 (inne tematy), czasy orientacyjne. | spelnione |
| B1 elementy rozne od CI | Chromium lokalnie 159.0.8154.112 vs pin 149.0.7827.55 (CI log: 'Downloading Chrome for Testing 149.0.7827.55'). Mesa lokalnie 25.2.8 (LLVM 20.1.2) vs CI Mesa 26.2.4 (LLVM 22.1.2). Referencja medium: SwiftShader w obu. Node 22.24.0. | spelnione (nazwane) |
| B1 zgodnosc z logiem CI (MAE, SSIM) | CI run 51729733267 (rust-port-wip/civ3-claude-20261220, success), job web-compare: terrain medium MAE 0.20 SSIM 0.9955 (lokalnie 0.21 / 0.9954); cities medium MAE 0.19 SSIM 0.9913 (lokalnie 0.17 / 0.9913); terrain high MAE 0.72 SSIM 0.9875 (lokalnie 0.71 / 0.9876). Roznice: MAE <= 0.02, SSIM <= 0.0001. Cities high w CI nie porownane. | spelnione; tolerancja uzasadniona roznica wersji przegladarki i sterownika |
| B2 domyslny zestaw, tylko --pelne | --plan: sceny terrain cities; jakosci medium high; exit 0. Domyslny przebieg bramek: web-compare-lokalnie 'NIE URUCHOMIONO (dluga)'; map szybka:false. Wybor po plikach swiadomie niewdrozony (dozwolone przez B2). | spelnione |
| B3 katalog roboczy | Domyslnie ~/.cache/civ-web-compare-lokalnie (poza repo; 810 MB; utworzony przez ten przebieg, usuniety przez FC). Prep 2.5 s pierwszy, 0.2 s kolejny. npm --no-save w katalogu roboczym. git status czysty po przebiegach. | spelnione |
| B4 brak pinu | PIN=0000... WEB_COMPARE_WORK=<swiezy> → exit 3, NIE SPRAWDZONO z 'git fetch --no-tags --depth=1 origin 0000...' | spelnione |
| B4 brak Chromium | CHROMIUM_PATH=/nonexistent/chrome → exit 3, 'brak przegladarki ...; co uruchomic: ustaw CHROMIUM_PATH ...' | spelnione |
| B4 brak lavapipe | VK_ICD_FILENAMES=/nonexistent/lvp_icd.json → exit 3, 'brak Mesa lavapipe ...; co uruchomic: sudo apt-get install -y mesa-vulkan-drivers ...' | spelnione |
| B4 adapter nie-referencyjny, test pominiety | Testy jednostkowe classifyRun (zielone); brak zywego przebiegu z GL | spelnione (test, nie zywy przebieg) |
| B4 brak node | Nie zmierzone: bez node nie startuje skrypt ani runner | nie mierzone (powod: wymagaloby usuniecia node) |
| B5 roznica od CI nazwana | Realne wyjscie: 'UWAGA-BRAMKI: przegladarka Chromium lokalnie 159.0.8154.112, pin playwright-core 149.0.7827.55: inna wersja niz w CI, wynik orientacyjny'. Test runnera 'a note line of a green gate' zielony. | spelnione |
| B6 fallback przy braku wykonalnosci | Warunek (B1 niewykonalne) nie zachodzi. | nie dotyczy |
| B7 testy skryptu | web-compare-lokalnie.test.mjs 23/23; bramki-przed-push.test.mjs 64/64. | spelnione |
| B7 mutacja w prawdziwym przebiegu | Mutacja: WEB_COMPARE_SCENES=cities WEB_COMPARE_JAKOSCI=medium WEB_COMPARE_DROP_OBJECT=1 node tools/web-compare-lokalnie.mjs → exit 1, 'RESULT frame=PASS roi=FAIL', 'WYNIK: CZERWONA - ...; powody: jakosc medium: sceny poza progami compare.mjs'. Analogicznie high (exit 1). Zielone: real run terrain+cities medium/high, exit 0. | spelnione |
| B8 actionlint | actionlint 1.7.12: exit 0, bez wyjscia (bez zmian w workflow). | spelnione |
| B8 testy wszystkie | node --test tools/*.test.mjs tools/i18n/*.test.mjs: 396 pass, 0 fail, exit 0. | spelnione |
| B8 KOD-EN z --base | node tools/i18n/check-new-code-en.mjs --mode error --base 8732ae63d... --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push --check-merged-side → exit 0, '0 hit(s); 32 warning(s)'. Ostrzezenia niebloknace (polskie slowa w oczekiwanych tekstach testow, np. 'sprawdz' w test:224). | spelnione |
| B8 git diff --check | git diff --check 8732ae63d: exit 0; ...HEAD: exit 0. | spelnione |
| B8 domyslny przebieg bez zmiany czasu | node tools/bramki-przed-push.mjs --base 8732ae63d: exit 0; szybkie zielone (bramki-testy, git-diff-check, i18n-kod-en, web-compare-lokalnie-testy); real 2.19 s. Nowa bramka szybka kosztuje 0.2 s. Porownanie z baza nie wykonano (brak worktree bazy). | spelnione z zastrzezeniem |
| Allowlista i granice | Diff vs baza: tylko tools/ i katalog runu. gra/, rust-port/, .github/, WERSJE.md: 0 zmian. | spelnione |
| Regula przeciw samooszukiwaniu | Zielona prawdziwa scena cities (medium i high) i ta sama scena czerwona po mutacji. | spelnione |
| Push/merge/PR | Nic nie pushowano ani mergowano; nie utworzono PR. | spelnione |

## Sprzatanie FC
Usunieto: worktree FC (fc-OMPARE-LOKALNIE-20261225-r1), katalog ~/.cache/civ-web-compare-lokalnie (810 MB, utworzony przez te pomiary), katalogi robocze w scratchpad, probe-commit (nieosiagalny obiekt 446b2b07). Worktree tematu wt-wc-lokalnie nie zostal zmieniony (w nim jest nieskomitowany plik Evaluatora 11-evaluator-r1.md, ktorego nie czytalem).

## Uwaga procesowa
Raport nie zostal zapisany do pliku: regula podagenta zabrania plikow .md z raportami, a polecenie zapisu dotyczylo tej samej tresci. Pelna tresc jest w tym polu; zamierzona sciezka zapisu jest podana w reportPath.
