STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-JEZYK-DLUG-PLAN-20270101
GOAL: Poz. 243, plan spłaty długu językowego D5: podział trafień D5 raportu strażnika języka na partie do tłumaczenia (tylko raport).
ZMIANY/COMMIT: brak zmian w repo przez Final Control. Stan oceniany: 49f912638fa9e689c2c7f461b72589590eaabc6e (gałąź claude-wip/d5-jdlp). Zakres zmian względem bazy ac5363bd7b (merge-base = baza): 4 pliki, wszystkie w katalogu runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, d5-partie.sh). Poza katalogiem runu: 0 plików. gra/: 0 zmian.
TESTY: patrz tabela K1 poniżej. Bramka języka (tools/i18n/check-new-code-en.mjs) na zakresie zmian: 0 trafień, 0 ostrzeżeń.
BLOKADY: brak blokad technicznych. Zgodnie z poleceniem nie czytano katalogu raportów (10-operator-r1.md, 12-obrona-r1.md); tezy wymagające treści tych plików zweryfikowano wyłącznie przez stan repo, skrypt i bramkę, nie przez tekst raportu. Patrz „Ograniczenia weryfikacji”.
RUNDY: 1/10
NASTĘPNY KROK: integracja orkiestratora nie jest wymagana do zamknięcia tego etapu w tym zakresie; przed integracją potwierdzić (a) treść sekcji 4 i 6 raportu Operatora (tabela partii, wynik bramki, pomiar PO) zgodną z faktycznym stanem, (b) decyzję o partii U09 i o sposobie przypisania D5 (patrz niżej).
DEPLOY/PUSH: NIE WYKONANO

## Werdykt

PASS-WITH-NOTES. Oba zarzuty ważne (1 i 2) i zarzut 3 zostały naprawione w wytworze; stan repo zgadza się z odpowiedziami. Dwie uwagi nie blokują, ale wymagają decyzji (patrz niżej).

## Rozstrzygnięcie zarzutów

1. NAPRAW (z jawnym wyjątkiem U09, do decyzji). Partie przepisane w d5-partie.sh (funkcja batch_of) na 91 partii. Zmierzone: 91 partii, suma trafień 21897 (= D5), suma plików 1227 (= liczba różnych plików D5, więc partie są rozłączne). Największa partia poza U09: H10 = 392 trafienia (poniżej progu ~400). Jedyna partia powyżej 400: U09 = 851 trafień w jednym pliku (src-tauri/frontend-v2/src/ui/empireDetailPanel*). Nie da się jej rozbić po plikach; rozbicie po zakresach linii byłoby decyzją o podziale pojedynczego pliku.
2. NAPRAW (stan faktyczny zweryfikowany; treści sekcji raportu nie czytano). Bramka języka: `node tools/i18n/check-new-code-en.mjs --base ac5363bd7b --head 85dea19c4c` → `new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s) checked; own commits 2`, exit 0. `--base ac5363bd7b --head HEAD` → `new-code-en: 0 hit(s); 0 warning(s); ... own commits 3`, exit 0. Pomiar PO (tryb --report): D5 trafienia 21897, ostrzeżenia 6996, zgodnie z odpowiedzią. Obecność tabeli PO w pliku 10-operator-r1.md nie została sprawdzona (zakaz czytania katalogu raportów).
3. NAPRAW. d5-partie.sh: komentarze (linie 2–6, 14, 18–19, 22–114) i komunikaty wyjścia (linie echo) po angielsku. Grep polskich liter (zbiór ąćęłńóśźżĄĆĘŁŃÓŚŹŻ) w skrypcie: 0 trafień. Skrypt: exit 0. Uwaga: bramka nie skanuje dyspozycje/ (tools/i18n/check-new-code-en.mjs:168, wyłączenie outside-port-scope), więc zgodność skryptu wynika z grepa, nie z bramki. Polskie słowa w wyniku skryptu (komentarz, literał w kodzie, komunikat dla ludzi, nazwa testu) pochodzą z etykiet bramki, nie z tekstu skryptu.

## Tabela K1/K2/K3 (pomiar na 49f912638f)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 polecenie raportu i liczby odtwarzalne | `node tools/i18n/check-new-code-en.mjs --report` → sekcja `== D5 CI-NARZEDZIA-I18N: trafienia 21897, ostrzezenia 6996` | spełnione |
| K1 suma partii = suma trafień D5 | `bash dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-PLAN-20270101/d5-partie.sh` → exit 0, `D5 hits total: 21897`; suma kolumny trafień po 91 partiach = 21897 | spełnione |
| K1 opisane, jak przypisano trafienie do D5 | Reguła w bramce: `DEPARTMENT_DEFAULT` = D5 („regula domyslna”), plus D5 dla `rust-port/engine/tests/` (tools/i18n/check-new-code-en.mjs:1489–1502, 1612). Zmierzone w sekcji D5: 6172 trafienia w rust-port/engine/tests, 7377 w src-tauri/frontend-v2/src/ui, 8348 w innych plikach (wszystkie z reguły domyślnej). | spełnione pod warunkiem, że raport opisuje regułę domyślną (tekst raportu nie sprawdzony) |
| K2 tabela partii: katalog, pliki, trafienia, rodzaj | Skrypt generuje: 91 partii, kolumny partia/trafienia/pliki/rodzaj, tabela rodzaj × partia. Suma plików 1227 = różnych plików. | częściowo: dane zgodne; tabela w raporcie nie sprawdzona |
| K2 partie rozłączne | Przypisanie plik → partia jest funkcją; suma plików per partia = 1227 = różne pliki D5 | spełnione |
| K2 partie małe, jeden temat | Maks. poza U09 = 392 (H10); U09 = 851 w jednym pliku | niespełnione dla U09 (wyjątek jawny, patrz zarzut 1) |
| K2 priorytet z uzasadnieniem | Nie mierzalne skryptem | nie mierzone (tekst raportu) |
| K2 teksty zależne od zachowania oznaczone | Nie mierzalne skryptem | nie mierzone (tekst raportu) |
| K3 brak zmian poza katalogiem runu | `git diff --name-only ac5363bd7b 49f912638f` poza katalogiem runu → 0 plików | spełnione |
| K3 git diff --check czysty | `git diff --check ac5363bd7b 49f912638f` → exit 0 | spełnione |
| Granice: gra/ bez zmian | `git diff --name-only ac5363bd7b 49f912638f -- gra` → 0 | spełnione |
| Bramka języka na zakresie zmian | patrz zarzut 2: 0 trafień, 0 ostrzeżeń (oba zakresy) | spełnione |

## Ograniczenia weryfikacji

- Nie czytano 10-operator-r1.md ani 12-obrona-r1.md (zakaz z poleceń). Nie zweryfikowano: treści sekcji 4 i 6 (tabela partii, priorytety, uzasadnienia, wynik PO w tekście), zgodności BLOKAD z tabelą, oraz tego, czy raport opisuje regułę domyślną D5.
- Nie zmierzono (brak treści): K2 priorytet, K2 oznaczenie tekstów zależnych od zachowania.

## Uwagi do decyzji (nie blokują PASS-WITH-NOTES)

- DO DECYZJI CZŁOWIEKA: partia U09 (851 trafień, 1 plik, src-tauri/frontend-v2/src/ui/empireDetailPanel*). Przekracza próg ~400 z K2. Decyzja, czy rozbijać plik po zakresach linii, czy przyjąć wyjątek.
- DO DECYZJI CZŁOWIEKA: 8348 z 21897 trafień D5 (frontend-v2/src/ui, inne pliki) trafia do D5 wyłącznie przez regułę domyślną bramki. DZIALY.md (dyspozycje/autobot/workflow/DZIALY.md) przypisuje D5 katalogi .github, tools, harnessy, testy silnika i i18n frontu; D2 przypisuje frontend-v2 tylko wywołania 3D. Czy src-tauri/frontend-v2/src/ui należy do D5, czy wymaga osobnego działu, to sprawa właściciela, nie tego etapu.

## Sprzątanie

Tymczasowe worktree fc-JEZYK-DLUG-PLAN-20270101-r1 usunięte (git worktree prune, brak wpisu na liście). Żadnych zmian w repo przez Final Control. Raport zapisany bez commita.
