# R-WEB-BATTLE-SUMMARY-MENU-SAVE-MEASURE-Q1 — Final Control (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-BATTLE-SUMMARY-MENU-SAVE-MEASURE-Q1
GOAL: zmierzyć na żywo widoczność komunikatu i wynik zapisu przy podsumowaniu bitwy (Ctrl+S, Menu→Zapisz) oraz w oknie ataku AI.
ZMIANY/COMMIT: kandydat 57e5bb488 (baza dc4149b7037d5f6e1d639f82aeb4b228c5def46c). `git merge-base --is-ancestor` baza→kandydat: TAK. `git diff --stat` baza..kandydat: 15 plików, +1766, same pliki z allowlisty (gra/tools/battle-summary-save-measure.cjs, runs/<ID>/**); `git diff --name-only` poza allowlistą: puste; zmian w gra/src i gra/data: 0.
TESTY: (a) `node --check gra/tools/battle-summary-save-measure.cjs` = SYNTAX_OK. (b) Przegląd surowego `evidence-r2/result.json` (outcome MEASURED, pageErrors []) i trzech zrzutów (S1 150 ms, S4, S4b) obejrzanych osobiście. (c) tsc i 5 bramek referencyjnych: NIE URUCHOMIONO — kandydat nie zmienia żadnego pliku gra/src ani gra/data (diff pusty), więc wynik jest z konstrukcji identyczny jak na bazie; w worktree brak gra/node_modules (npm ci poza zakresem tematu pomiarowego). (d) Pomiaru na żywo nie powtarzałem (brak buildu); oceniam spójność dowodów.
BLOKADY: brak.
RUNDY: 2/5
NASTĘPNY KROK: integracja orkiestratora (dokumentacja/narzędzie, bez deployu) i pytanie ABC dla #284 wg zasad (tekst/sygnał nad podsumowaniem to decyzja o grze).
DEPLOY/PUSH: NIE WYKONANO

## Ocena zarzutów Evaluatora i odpowiedzi obrony (bez etykiet ról)

1. Werdykt „MYLĄCY” oparty na DOM — ODDAL (uwaga), zarzut zasadny i naprawiony. Zrzut S1 150 ms: widać „Wynik bitwy” i pasek KONTYNUUJ (y 808–860), brak dymka; wg result.json prostokąt dymka [608,841,223,35] leży pod przyciskiem, `elementFromPoint` w jego środku zwraca BUTTON „Kontynuuj” (hint na 150 i 700 ms). Werdykt „NIE WIDAĆ” jest poparty dowodem. Uwaga: z-index dymka 10030 nie gwarantuje widoczności; liczy się faktyczna warstwa wg elementFromPoint.
2. S2 bez zrzutu — ODDAL, naprawione: zrzuty przed/po realnym kliku istnieją (3 pliki S1/S2 mają identyczny MD5 — to ten sam, niezmienny ekran, co jest zgodne z wnioskiem „klik nic nie zmienia”); `menuProbe.reachable=false`, `menuOpenedByRealClick=false`, `saveDialogOpened=false`. Werdykt „NIEWYKONALNE” zasadny.
3. S3 nie po KONTYNUUJ — ODDAL, naprawione: `summaryClosedByKontynuuj: true` (klik myszą), potem Ctrl+S: `savedToSlot: true`, log `[Save] autosave tura=23`.
4. S4 nie jest oknem ataku AI — ODDAL, naprawione z zastrzeżeniem: S4b (hak ustawiający flagę `aiTurnAwaitingBattle`) daje dosłownie „Zapis niedostępny w trakcie ataku — zapisz po rozstrzygnięciu bitwy”, widoczny na zrzucie (prawdziwa kopia dymka u dołu ekranu), `savedToSlot: false`; kontrola z flagą wyłączoną zapisuje. Stan sztuczny (hak), `aiCmdResume` nieodczytywany — jawnie w ograniczeniach obrony.

## Uwagi dodatkowe Final Control

- S4 (okno przedbitewne): zrzut potwierdza, że dymek „Szybki zapis (tura 23)” jest widoczny, ale częściowo nachodzi na linię podpowiedzi okna (czytelność nieidealna; w result.json topIsToastOrInside=false). Nie wpływa na werdykt; informacja dla ewentualnej decyzji o rozmieszczeniu komunikatów.
- Poziom maksymalny: przyjęty zestaw „poziom maksymalny” harnessu (Trudny, koszty Wysoki, kultura/dyplomacja/barbarzyńcy trudni, rzeki Dużo, jakość mapy Wysoka). Suwak puli Pracy nie ruszany; blokada zapisu go nie dotyczy (NIE ZMIERZONO wpływu).
- Podpis commitów w worktree: weryfikacja podpisu zgłasza brak gpg.ssh.allowedSignersFile (konfiguracja środowiska, nie obejście).

## Werdykt tematu (w słowach gry)

Po wygranej bitwie ekran „Wynik bitwy” zasłania komunikat zapisu: Ctrl+S nie zapisuje i gracz nie widzi żadnego sygnału. Menu→Zapisz jest w tym czasie niedostępne (przycisk zasłonięty). Po KONTYNUUJ zapis działa. W oknie ataku AI komunikat jest widoczny i poprawny. Treść „w trakcie bitwy” przy podsumowaniu byłaby myląca, ale dziś w ogóle nie jest widoczna — zmiana treści lub dodanie widocznego sygnału to decyzja właściciela (#284, ABC), nie błąd do poprawy w tej rundzie.

UWAGI-DLA-ORKIESTRATORA: pytanie ABC #284 powinno dotyczyć skutku dla gracza (brak sygnału po Ctrl+S na podsumowaniu), z wariantami: bez zmian / widoczny komunikat nad podsumowaniem / zapis dozwolony przy podsumowaniu.
