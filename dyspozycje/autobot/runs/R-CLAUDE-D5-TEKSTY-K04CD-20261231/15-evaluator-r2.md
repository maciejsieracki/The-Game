# 15-evaluator-r2 — R-CLAUDE-D5-TEKSTY-K04CD-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TEKSTY-K04CD-20261231
GOAL: harnessy run-k04c-units i run-k04d-units zielone przez tabelę odstępstw z rejestru (poz. 44, REJESTR-RUST.md:4233); teksty portu zgodne z rejestrem i odmianą; K1–K4 z dispatchu oraz dopisek r2.
ZMIANY/COMMIT: oceniany commit 2fa49e36d7a4d74dd4766b876a44a5a2a9ebd2f5 (claude-wip/d5-k04cd), merge 781a92dcba (r1) + 41ff601ac5 (hkbm-fc). Brak zmian w gra/. Ocena bez zmian w kodzie i bez commitów. Świeży worktree tylko do bramek, usunięty po ocenie.
- Względem bazy 606850b355 pliki allowlisty k04cd (cityPanel/**, locales/{pl,en}/ui-city.ftl, tools k04/i18n, workflow frontend-v2.yml) są IDENTYCZNE z bazą (brak różnic w cityPanel, ui-city.ftl, k04c/k04d-kultura.ts, i18n-plural*.test.mjs, i18n-nazwy-z-kodu.exceptions.json). r1 zostało w pełni cofnięte zgodnie z dopiskiem r2 pkt 2.
- Względem hkbm-fc (41ff601ac5) efektywna zmiana r2 to 12 plików, wszystkie w allowliście r2: run-k04c-units.mjs, run-k04d-units.mjs, k-odstepstwa.mjs (tabela), dom-harness-ci-exceptions.json (-2 wpisy k04c/k04d), i18n-web-divergence.json (+ wpisy k04c/k04d tylko w stanie bazowym; reszta z hkbm), bramki-przed-push.map.json (+2 polecenia w frontend-v2-harnesy-kb), frontend-v2.yml (+2 kroki run-logged.sh), plus katalog runu.
- Uwaga: całe 2fa49e36 względem bazy zawiera ~148 plików spoza tematu (gpu3d, render_payload.rs, lib.rs, tools/ci-*, itd.) — to wynik scalenia hkbm-fc wymaganego dopiskiem r2 pkt 1, nie błąd tematu. Integracja musi to uwzględnić.

TESTY (świeży worktree na 2fa49e36d7, npm ci w src-tauri/frontend-v2: exit 0):
- Teksty web (pin 07d2fbd72, gra/src/ui/cityPanel.ts) sprawdzone sam: :4072 „+N pierścieni”, :4161 „Brak danych silnika (hak getReligionState) — wartości z parametów powyżej.”, :5081 „Równowaga(W) = X% + (W/cap)×(Y%−X%)”, :5103 „W=0: …; dalej floor(W × N / cap epoki) — max +N w każdej epoce (cap K)”, :6165 „+N pierścieni wokół miasta”. Wpisy rejestru (i18n-web-divergence.json) mają webValue zgodne z tymi liniami.
- run-k04c-units: EXIT 0, wektory=85 zielone=85 bledne=0 (w tym nowy ods.noDead).
- run-k04d-units: EXIT 0, wektory=81 zielone=81 bledne=0.
- mutate-k04c-units: mutacje=37 wykryte=37 niewykryte=0 (EXIT 0).
- mutate-k04d-units: mutacje=24 wykryte=24 niewykryte=0 (EXIT 0).
- npm run typecheck: EXIT 0. npm run test:i18n: EXIT 0.
- node --test tools/*.test.mjs (227 testów): pass 222, fail 0 (pozostałe pominięte przez testy, bez błędów).
- Pojedynczo: i18n-plural 11/11, i18n-plural-call 9/9, i18n-plural-odmiana 5/5, i18n-nazwy-z-kodu 3/3, k-odstepstwa 12/12, check-dom-harness-ci 22/22.
- check-dom-harness-ci.mjs: ok, harnessy osiągnięte z CI: 61.
- bramki-przed-push.test.mjs: 73/73. JSON (divergence, exceptions, bramki map) parsuje się; frontend-v2.yml parsuje się jako YAML.
- Porównanie kluczy rejestru i18n-web-divergence.json baza→r2: brak usuniętych kluczy; dodane tylko 3 klucze k08d-wealth-* z hkbm (poza tematem).

ANALIZA K1–K4 I DOPISKU r2:
- K1: każda różnica portu z rejestrem ma wpis w tabeli (ODSTEPSTWA) z kluczem rejestru, webValue == pin, value == port (applyOdstepstwa rzuca błąd przy rozjeździe). Brak niezarejestrowanej różnicy w 4 pozycjach (kult:zasieg, kult:granice, kult:brak-religii, zam:wzor-rownowaga, zam:szczescie-mechanika). Port zgodny z wpisem rejestru, nie z r1: np. kult:brak-religii = „Brak danych silnika — wartości z parametrów powyżej.” (pl, registry value), a nie wariant r1; to zgodne z dopiskiem r2 (przywrócenie do stanu sprzed r1).
- K2: oba harnessy EXIT 0; wpisy k04c/k04d usunięte z dom-harness-ci-exceptions.json; harnessy wpięte w frontend-v2.yml z run-logged.sh; check-dom-harness-ci ok.
- K3: strażniki i18n (parity, plural, nazwy-z-kodu) i typecheck zielone.
- K4: mutate-k04c/k04d czerwienią po mutacji (37/37, 24/24).
- Ustalenie r1 (regresja en „+1 rings”): ROZWIĄZANE. locales/en/ui-city.ftl:285 i :628 mają ponownie selektor liczby ([one] ring / *[other] rings); test odmiany en przywrócony (base==r2).
- Ustalenie r1 nr 2 (trzy wpisy i18n-nazwy-z-kodu.exceptions.json oraz usunięte wpisy divergence): ROZWIĄZANE przez cofnięcie do stanu bazowego. Rozstrzygnięcie owej kolizji należy do integracji (decyzja właściciela poz. 44 wariant B, REJESTR-RUST.md:4233 pozycja 4, potwierdzona w treści rejestru).

BLOKADY: brak blokad technicznych w zakresie tematu.

USTALENIA (zakres tematu): brak wad wymagających poprawki kodu.

UWAGI (bez poprawki kodu, do wiadomości orkiestratora):
1. Artefakt 14-operator-r2.md istnieje w worktree jako plik nieśledzony, nie jest w commicie 2fa49e36 (zgodnie z r1, raport nie jest częścią commita). Brak śledzonych raportów Operator/Evaluator r2 tematu w commicie.
2. Nie wykonano w tej ocenie: cargo (commit ma zmiany Rust wyłącznie z hkbm-fc, poza tematem), actionlint, pełny frontend-v2 test suite, `git merge-tree` z wip. Jeśli integracja wymaga tych bramek, trzeba je uruchomić po scaleniu.
3. Zakres 148 plików względem bazy pochodzi z hkbm-fc (patrz wyżej); Final Control powinien oceniać allowlistę tematu względem drugiego rodzica, a nie bazy.

RUNDY: 2/10 (ostatni werdykt r1: FAIL, ustalenia 1 i 2 rozwiązane w r2)
NASTĘPNY KROK: Final Control r2 (weryfikacja tej oceny względem commita 2fa49e36d7), następnie integracja przez orkiestratora. Bez poprawek kodu przez Evaluatora.
DEPLOY/PUSH: NIE WYKONANO
