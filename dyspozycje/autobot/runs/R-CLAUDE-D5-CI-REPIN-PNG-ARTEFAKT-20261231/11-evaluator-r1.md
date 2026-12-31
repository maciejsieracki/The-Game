# 11-evaluator-r1 — R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231
GOAL: Przy różnicy (także tylko raportowanej PIX) zrzuty obu stron trafiają do artefaktu przebiegu; brak różnic nie tworzy plików.
ZMIANY/COMMIT: Oceniany commit 75bae73957 (gałąź claude-wip/d5-repin-png, baza 5d655ff9d7; f24ee15893 to dispatch). Diff względem bazy (bez 00-dispatch.md) mieści się w allowliście: .github/workflows/frontend-v2.yml; tools/dom-harness/png-evidence.mjs (nowy); png-evidence.test.mjs (nowy); run-repin-ui2c/ui3b/ui3c/ui3d.mjs. Brak zmian w gra/, brak zmian poza allowlistą. git diff --check: czysto. Commit nie był oceniany jako zmieniony po Operatorze; raport Operatora 10-operator-r1.md jest niezacommitowany w worktree tematu (zgodnie z opisem).
TESTY (mierzone przeze mnie w świeżym worktree eval-IN-PNG-ARTEFAKT-20261231-r1 @ 75bae73957, po npm ci w src-tauri/frontend-v2):
- K3: node --test tools/dom-harness/png-evidence.test.mjs — 6/6 pass (identyczne → brak pliku i katalogu; różnica → web-/port-; port brakujący → sam web; mieszany przebieg; limit par 40; limit bajtów 16 MiB).
- K4: actionlint .github/workflows/frontend-v2.yml — rc=0.
- K4: git diff --check 5d655ff9d7..HEAD — rc=0.
- K4: node --test tools/dom-harness/*.test.mjs — 95/95 pass, 0 fail.
- K4: node --test tools/*.test.mjs — 202 pass, 0 fail (207 testów, pozostałe pominięte przez testy, nie błędy).
- K4: node tools/check-dom-harness-ci.mjs oraz node --test tools/check-dom-harness-ci.test.mjs — ok, 15/15.
- K4: node tools/i18n/check-new-code-en.mjs --base f24ee15893 --head 75bae73957 — 0 trafień, mode=error, 161 dodanych linii w 7 plikach.
- node --check: png-evidence.mjs, run-repin-ui2c/3b/3c/3d.mjs — OK.
- Weryfikacja wersji akcji: raw.githubusercontent.com upload-artifact v6 action.yml → using node24; v5 → node20. Twierdzenie Operatora o Node 24 potwierdzone; komentarz w YAML (v4 i v5 na Node 20) zgodny.
- Nie uruchamiałem harnessów Chromium (ui2c/3b/3c/3d); lokalny przebieg ui3b według Operatora (PNG-EVIDENCE written=9, 18 plików) nie został przeze mnie powtórzony. Cargo nie dotyczy (zmiany JS/YAML); .target nie powstał.

ZGODNOŚĆ Z KRYTERIAMI:
- K1 (stan przed): Operator opisał stan przed w 10-operator-r1.md i potwierdziłem w kodzie bazy: ui2c/ui3b/ui3c/ui3d zapisywały web-PNG dla wszystkich scen, port-PNG tylko przy różnicy; krok upload już istniał (if: always, if-no-files-found: ignore, retencja 7 dni, v4). Spełnione.
- K2 (zapis tylko różnic, upload przy zielonym kroku, v6, limit i retencja): spełnione. Pętla w każdym harnessie zapisuje tylko różniące się pary przez writePngEvidence, katalog powstaje wyłącznie przy zapisie, upload ma if: always() i if-no-files-found: ignore. Czas kroku: zmierzono tylko PO zmianie (jeden harness, 2m32s); pomiaru PRZED zmianą nie ma (patrz finding 1).
- K3 (sztuczna różnica → dwa pliki; brak różnic → brak plików; bramkowanie bez zmian): spełnione na poziomie helpera (test jednostkowy). Bramkowanie: diffs/PIX/COVER w harnessach nie zmienione (diff tylko w bloku zapisu PNG). Uwaga: sam harness nie był testowany sztuczną różnicą.
- K4: spełnione (powyżej).
- Komentarze po angielsku w YAML i w nowych plikach; check-new-code-en zielony.

USTALENIA (zakres tematu):
1. K2 wymaga zmierzenia czasu kroku bez istotnej zmiany ("zmierz lokalnie"). Operator zmierzył tylko wersję po zmianie (ui3b, 2m32s) i wprost to odnotował. Brak pomiaru przed zmianą (f24ee15893) na tej samej maszynie. Oczekiwana poprawka: zmierzyć krok (co najmniej ui3b, najlepiej wszystkie cztery harnessy) na 5d655ff9d7/f24ee15893 i 75bae73957 (po 2 przebiegi, real i user) i dopisać wynik do 10-operator-r1.md, albo jawnie uzasadnić, że pomiar nie jest potrzebny (zapis zredukowany do różniących się par, bez zmiany obliczeń). Poprawka dokumentacyjna, bez zmiany kodu.
2. Nazwy plików w artefakcie zmieniły się bez wymogu z dispatchu: ui3c z `ui3c-web-<k>.png` na `web-ui3c-<k>.png` (prefiks harnessu przeniesiony z przodu w png-evidence.mjs); ui3b zachowuje teraz `@` w nazwie (`[\w.@-]` zamiast `[\w.-]`). Nie łamie kryteriów (katalogi per harness), ale warto odnotować w raporcie Operatora, że to zmiana nazw w artefakcie, żeby czytelnicy starych artefaktów nie zgubili się. Nit.
3. Operator w BLOKADACH pisze, że pełny node --test nie był uruchomiony; ja uruchomiłem pełne zestawy (95/95 i 202 pass, 0 fail) po npm ci. Nie jest to defekt; dopisać do raportu Operatora dla pełnej ścieżki dowodowej K4. Nit.

RUNDY: 1/10 (Evaluator)
NASTĘPNY KROK: Operator uzupełnia pomiar czasu przed/po (ustalenie 1) i dopisuje odnotowania z ustaleń 2–3 do 10-operator-r1.md; następnie Evaluator r2 albo Final Control. Commit 75bae73957 nie wymaga zmiany kodu.
DEPLOY/PUSH: NIE WYKONANO
