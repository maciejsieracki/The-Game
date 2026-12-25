# 12-obrona-r1 — R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225
GOAL: Kto zmienia renderer, może przed pushem jednym poleceniem porównać z webem wybrane sceny; gdy narzędzi brakuje, dostaje NIE SPRAWDZONO z gotowym poleceniem, nigdy zielone.
Baza obrony: 8ff750306d5b86bb62a41c82ec69ca84bd42fa1c (claude-wip/d5-wc-lokalnie, R1 Operatora). Commit obrony: patrz pole commit wyniku (raport jest w tym samym commicie, więc nie może podać własnego SHA).

ODPOWIEDZI NA ZARZUTY EWALUATORA (R1, 11-evaluator-r1.md):

1. PRZYJMUJĘ — brak pinu w wariancie standalone daje NIE SPRAWDZONO z poleceniem, nie CZERWONA.
   Poprawka: tools/web-compare-lokalnie.mjs:145-156 (preflight z argumentem hasCommit; brak obiektu pinu = wpis z powodem "brak obiektu commitu pinu weba ..." i podpowiedzią `git fetch --no-tags --depth=1 origin <pin>`); :258-260 (commitExists: git cat-file -e <pin>^{commit} w repo); :287 (main przekazuje commitExists). Pin = env.PIN albo PIN_DEFAULT = 07d2fbd72f758705f8e1d59cc4968027ffbafe75 (:45).
   Dowód (wynik realny, bez mutacji): `PIN=0000000000000000000000000000000000000000 WEB_COMPARE_WORK=<świeży katalog> node tools/web-compare-lokalnie.mjs` → "nie sprawdzono: brak obiektu commitu pinu weba 000000000 (build-web.sh archiwizuje go z repo); co uruchomic: git fetch --no-tags --depth=1 origin 0000...", exit 3. Przed poprawką: "WYNIK: CZERWONA", exit 1.
   Test: tools/web-compare-lokalnie.test.mjs:161 "preflight: a pin whose commit is absent ..." (brak obiektu → NC z podpowiedzią; PIN z env jest sprawdzany pod tą nazwą). Wariant bramki (wymagaObiektowGit) bez zmian.

2. PRZYJMUJĘ — gałąź CZERWONA podawała tylko ogólny komunikat i odsyłała do nieistniejącego "bledu testu wyzej"; przy błędzie przygotowania nie było ścieżki logu.
   Poprawka: tools/web-compare-lokalnie.mjs:234-245 (verdictLine: każdy czerwony przebieg z powodem, "jakosc <q>: <powod>"), :250-253 (finish używa verdictLine), :313-314 (przy błędzie build-web.sh linia "log przygotowania: <katalog>/logs/<stamp>-prep.log"). Usunięty tekst "blad testu wyzej".
   Dowód (realne przebiegi):
   - mutacja renderera (WEB_COMPARE_DROP_OBJECT=1, cities, medium): "--- jakosc medium: CZERWONA (sceny poza progami compare.mjs) ..." oraz ostatnia linia "WYNIK: CZERWONA - nie pushowac, popraw i uruchom ponownie; powody: jakosc medium: sceny poza progami compare.mjs", exit 1. Wynik sceny: MAE=0.93 RMSE=9.00 SSIM=0.9742, "RESULT frame=PASS roi=FAIL reference=PASS → FAIL".
   - błąd przygotowania (PIN=a34539cbe..., commit bez katalogu gra/, więc git archive kończy się błędem nie-sieciowym): "przygotowanie bundla web: 2.5 s", "log przygotowania: /tmp/claude-0/s/978716030049/scratchpad/wc-obrona-prep/logs/...-prep.log", "WYNIK: CZERWONA ...; powody: przygotowanie bundla web (build-web.sh) nie przeszlo, kod 1", exit 1.
   Test: tools/web-compare-lokalnie.test.mjs:185 "verdict line: a red verdict names the reason of every red run ..." (asercja: brak tekstu "blad testu wyzej").

3. CZĘŚCIOWO PRZYJMUJĘ, CZĘŚCIOWO ODRZUCAM — kolejność klasyfikacji BROWSER_LAUNCH i NOT_REFERENCE_FRAME wobec pomiaru.
   a) PRZYJMUJĘ dla przeglądarki: przebieg, w którym jedna scena nie uruchomiła Chromium, a inna ma zmierzone przekroczenie progów (RESULT frame=FAIL albo roi=FAIL), jest CZERWONY. Poprawka: tools/web-compare-lokalnie.mjs:67 (MEASURED_FAIL = /RESULT frame=FAIL|roi=FAIL/), :106-109 (BROWSER_LAUNCH: czerwień, gdy MEASURED_FAIL). Test: tools/web-compare-lokalnie.test.mjs:173 (BROWSER_MISSING + RED_CITIES → CZERWONA, powód "progami").
   b) ODRZUCAM sugerowany wyzwalacz "scenes over the thresholds": ta linia jest drukowana także dla sceny, której przeglądarka nie wystartowała. Dowód: tools/web-compare-lokalnie.mjs nie używa jej w MEASURED_FAIL (komentarz :63-66); run.sh:150-153 dodaje scenę "web render failed" do FAILED (`FAILED+=("$SCENE")`), a run.sh:173-176 wypisuje "scenes over the thresholds or with a wrong reference: ..." dla całej listy FAILED. Sample BROWSER_MISSING (tools/web-compare-lokalnie.test.mjs:63-68) zawiera tę linię bez żadnego pomiaru, więc jej użycie przerobiłoby "przeglądarka nie wystartowała" na CZERWONA i złamało test :123 (nie czerwona).
   c) ODRZUCAM dla klatki referencyjnej: NOT_REFERENCE_FRAME pozostaje NIE SPRAWDZONO, nawet gdy inna scena ma RESULT FAIL. Powód: powód "klatka referencyjna z innego rasteryzatora" dotyczy ustawienia webu dla całego przebiegu (jakość), nie jednej sceny; w próbce REFERENCE_FAIL_HIGH (tools/web-compare-lokalnie.test.mjs:69-75) web narysował "samples=4", a referencja ma "samples=0". Pomiar z takiego przebiegu nie jest dowodem o rendererze. Żeby nic nie zniknęło, powód nazywa wynik: tools/web-compare-lokalnie.mjs:112-115 ("...inna scena ma RESULT FAIL, ale klatka referencyjna dotyczy calego przebiegu i wynik nie jest porownywalny"). Test: tools/web-compare-lokalnie.test.mjs:179. Wynik nadal nie jest zielony (exit 3, nie 0).

4. PRZYJMUJĘ — wskazówka, jak podać sceny, jest w wyjściu, w NIE SPRAWDZONO, w --plan i w opisie bramki.
   Poprawka: tools/web-compare-lokalnie.mjs:46-47 (stała SCENES_HINT: WEB_COMPARE_SCENES, "all" = wszystkie sceny run.sh, WEB_COMPARE_JAKOSCI); :283 (nieznana scena: hint), :288-289 (linia "zestaw zmieniasz tak: ..." w wyjściu i w --plan), :347 (NIE SPRAWDZONO przy przebiegu). Opis bramki: tools/bramki-przed-push.map.json, klucz web-compare-lokalnie.opis (dopisane "Zmiana zestawu: WEB_COMPARE_SCENES=... WEB_COMPARE_JAKOSCI=...").
   Dowód: `node tools/web-compare-lokalnie.mjs --plan` pokazuje "zestaw zmieniasz tak: WEB_COMPARE_SCENES=\"<sceny>\" (domyslnie \"terrain cities\"; \"all\" = wszystkie sceny run.sh) i WEB_COMPARE_JAKOSCI=...", exit 0. Test: tools/web-compare-lokalnie.test.mjs:193. Uwaga: opis bramki nie jest drukowany przez --plan bramek, więc wskazówka w zielonym wyniku bramki widoczna jest tylko w opisie mapy i w wyjściu skryptu.

ZMIANY/COMMIT:
- Allowlista (tylko tools/ i katalog runu): tools/web-compare-lokalnie.mjs (skrypt; diff 3 plików: 103 dodane, 17 usuniętych wiersze), tools/web-compare-lokalnie.test.mjs (testy), tools/bramki-przed-push.map.json (opis bramki), dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225/12-obrona-r1.md.
- Nie dodano 11-evaluator-r1.md (artefakt Ewaluatora, nieśledzony w worktree, poza zakresem obrony).
- Brak zmian w gra/, rust-port/renderer, workflow i skryptach środowiska.
- Commit: `git -c user.name=Claude -c user.email=noreply@anthropic.com`, wiadomość po polsku.

TESTY (wyniki dokładne):
- node --test tools/web-compare-lokalnie.test.mjs: 23/23 (R1: 18/18; dodano 5 testów z odpowiedziami 1-3).
- node --test tools/bramki-przed-push.test.mjs: 64/64 (po zmianie opisu mapy).
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 396/396.
- git diff --check 8732ae63d -- tools/: exit 0.
- node tools/i18n/check-new-code-en.mjs --base 8732ae63d --mode error: 0 blokad, 26 ostrzeżeń (nieblokujące, te same literały polskie co w R1).
- Realne przebiegi (cold cargo tylko przy mutacji, cel w katalogu scratchpad, usunięty po pomiarach):
  - mutacja cities medium: CZERWONA, exit 1, czas całego przebiegu 48,9 s real / 71,3 s user (zimna kompilacja testu, przygotowanie bundla 2,3 s).
  - ta sama scena bez mutacji: ZIELONA, exit 0, 4,5 s real / 2,0 s user (ciepły cache); cities medium MAE=0.17 RMSE=2.82 BAD=0.17 SSIM=0.9913 (zgodne z R1 i z logiem CI 0.19/2.90/0.17/0.9913 w granicach progów). Lokalny Chromium 159 wobec pinu 149: linia UWAGA-BRAMKI, wynik orientacyjny.
  - brak pinu: NIE SPRAWDZONO, exit 3 (patrz odpowiedź 1).
  - błąd przygotowania: CZERWONA, exit 1, z powodem i ścieżką logu (patrz odpowiedź 2).
  - --plan: exit 0, z wskazówką zestawu (odpowiedź 4).

BLOKADY: brak. Uwagi:
- Ścieżka "log przygotowania" i "klasyfikacja przeglądarki" pokryte są realnymi przebiegami i testami, ale nie są osobnymi testami jednostkowymi (verdictLine pokrywa formatowanie powodów).
- Trailery commita: wg atrybucji sesji (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>), a nie wg tekstu dispatchu (Claude <noreply@anthropic.com>); tak jak w commitach R1 tego tematu.
- Katalog roboczy scratchpad (wc-obrona-*) i katalog kompilacji usunięte; ~/.cache nie był używany.

RUNDY: 1/5 (Obrona R1); limit nie zużyty.
NASTĘPNY KROK: Ewaluator R2 na tym samym ID i gałęzi claude-wip/d5-wc-lokalnie, z pomiarami z punktów 1-4 powyżej; następnie Final Control. Integracja i push dopiero po READY_FOR_DEPLOY i osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO
