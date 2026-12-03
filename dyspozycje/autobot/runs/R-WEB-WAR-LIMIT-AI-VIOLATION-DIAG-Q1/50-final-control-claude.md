# R-WEB-WAR-LIMIT-AI-VIOLATION-DIAG-Q1 — Final Control (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-WAR-LIMIT-AI-VIOLATION-DIAG-Q1
GOAL: Ustalić, czy limit wojen AI (1 epoki + 1 naturalna) jest łamany w turach 55–67 na bazie 108246343; wskazać ścieżkę kodu, jeśli tak.
ZMIANY/COMMIT: kandydat cfb5eeb26f9456125258e6dac59a4b42b69bd96c; `git merge-base --is-ancestor 108246343 cfb5eeb26` = TAK (2 commity: 8e18496aa, cfb5eeb26). `git diff --stat` baza..kandydat: 13 plików, 1367 wstawień, wszystkie pod `dyspozycje/autobot/runs/R-WEB-WAR-LIMIT-AI-VIOLATION-DIAG-Q1/`; `git diff --stat ... -- gra` puste (zero zmian w gra/src, gra/data, gra/tools). Allowlista zachowana.
TESTY: Bramki kodu (tsc, 5 bramek) NIE_URUCHOMIONO: kod gra/ identyczny z bazą (diff pusty), brak `node_modules` w środowisku, więc wynik nie niósłby informacji o kandydacie. Własna weryfikacja dowodów: przeliczyłem `evidence/an-war-limit.cjs` na rozpakowanym `seed4242-max-lvl-trudna.jsonl.gz`: wiersze=66, tury 2–67, maxEpAI=1, maxNatAI=1, naruszeniaAI=0, maxNatGracz=1 (zgodne z `analiza-seed4242-max.json` i raportem obrony). Weryfikacja statyczna w gra/src/main.ts na kandydacie: l.14515 `if (!force && !isMe(attackerId) && !warLimitAllowsDeclaration(...)) return;` (bramka pomijana przy force); l.14576 jedyny wołający z `true` (`triggerRebelProtectionWarConsequence`, 'wymuszona_inna'); zgodne z obroną. Dodatkowo sprawdziłem `declareWarAfterTruce` (l.13251): tylko przywraca wojnę pary będącej w rozejmie (setDiploRelation + wpis dziennika), nie tworzy nowej pary; rozejm i tak liczy się do limitu wg `isWarForLimit`, więc to nie jest osobna ścieżka obejścia (ocena z odczytu kodu, bez testu dynamicznego).
OCENA ZARZUTÓW:
1 (ustawienia maksymalne): trafny częściowo, obrona zasadna. Nowy bieg z --diplo-level trudna, --unit-pace wysoki, --culture trudny wykonany i zweryfikowany. Pozostałe (barbarzyńcy, trudność, 14 typów) sztywne w runnerze (l.192/195/198), zmiana runnera poza allowlistą tematu: ODDAL (uwaga), nie FAIL; jawnie NIE_ZMIERZONO w raporcie.
2 (seed 7 słaby): trafny, przyjęty; wniosek ograniczony do seedów 4242 (domyślne i maksymalne) i 7 (domyślne). ODDAL (uwaga).
3 (ścieżka deklaracji niezbadana): trafny, NAPRAWIONY w obronie (analiza statyczna z numerami linii, zweryfikowana przeze mnie).
4 (klasyfikacja ZAMIERZONY WYJĄTEK bez pomiaru): trafny, NAPRAWIONY (klasyfikacja wycofana; na ustawieniach maksymalnych gracz ma maxNatGracz=1).
Brak zarzutu wymagającego NAPRAW; temat jest diagnostyczny, wynik NIE_ODTWORZONO uczciwie zgłoszony z ograniczeniami.
BLOKADY: brak blokad procesowych. Ograniczenia pomiaru (NIE_ZMIERZONO): barbarzyńcy/trudność Trudny, 14 typów cywilizacji, pary w rozejmie niewidoczne w analizie (liczą się do limitu), trzeci seed, dynamiczne potwierdzenie ścieżki force.
RUNDY: 2/5.
NASTĘPNY KROK: integracja orkiestratora (dokumentacja/dowody, bez wpływu na grę).
UWAGI-DLA-ORKIESTRATORA: (1) Kandydat błędu gry, statyczny: wymuszona wojna z ochrony rebeliantów (main.ts l.14515 vs l.14576) omija limit wojen; czy ma respektować limit to decyzja o grze (ABC wg zasad), plus osobny temat z testem scenariuszowym. (2) Analiza `status === 'wojna'` nie widzi par w rozejmie. (3) Runner: brak flag barbarzyńców i trudności. (4) Chromium pada przy wznowieniach, bramka żywności w t.35 przy maksimum.
DEPLOY/PUSH: NIE WYKONANO
