STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1
GOAL: ustalić, czy koalicja AI przeciw graczowi-liderowi jest ŻYWA czy MARTWA i który warunek ją blokuje (pomiar instrumentowany, Trudny, 8 cywilizacji, maksimum ustawień). Runda 2/5.
ZMIANY/COMMIT: baza 1852caac6 (origin/main, zawiera pomiar/instrument.patch). Zmiany tylko w runs/R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1/: pomiar/agg-coaldbg.cjs (K0, agregator histogramu powodów), pomiar/harness-coaldbg.patch (przechwyt console [COALDBG] w kopii harnessu), pomiar/dane/seed4242/ (coaldbg.jsonl, summary, wojny-per-tura.json), 10-operator-claude.md. Zero zmian w gra/ w repo. Kopie poza repo: /home/user/vb-meas-src (git archive 1852caac6 gra + instrument.patch + patch-diplo-hook; node_modules dowiązany do vb-meas-cand), bundle /home/user/vb-meas-inst/dist (vite build, EXIT 0, COALDBG obecny w bundlu), harness /home/user/vb-meas-run/coal4242. Commit: patrz sekcja SHA w odpowiedzi operatora.
TESTY:
- Build instrumentowany: vite build do /home/user/vb-meas-inst/dist, BUILD_EXIT 0 (log /home/user/vb-meas-inst-build2.log). COALDBG w bundlu: 1 wystąpienie. Hak diplomacyWarLevel zaaplikowany (patch-diplo-hook.cjs na src/main.ts, anchor unikalny) i zbudowany ponownie.
- Przebieg seed 4242, 100 tur (Trudny/8 cyw. wg harnessu, harness domyślny ?playtest=mapa&civTest=1), 1 Chromium (google-chrome), --every 10: seed4242.summary.json: endTurn 100, stop null, wallSec 2470, aiOffersRejected 40, forcedPeaceAccepted 1, battlesAuto 0, gateActiveTurns 0, bypassApplied 0.
- Histogram powodów nieutworzenia koalicji (agg-coaldbg.cjs, 99 wierszy, tury 2–100): powod „lider” = 99/99. Pozostałe powody (suma_sil, brak_uczestnikow, poziom, wylaczona) = 0.
- Maks. liczba kandydatów z Zaufaniem ≤0: 1 (tura 41). Maks. stosunek dwóch najsilniejszych AI do siły gracza: 165,8 (tura 77) — siła gracza bliska zera w części tur (nieporównywalne; patrz UWAGI).
- Wojny AI↔AI (wojny-per-tura.json): 0 w t10–t30; od t40 aktywne 12–17 wojen AI↔AI (np. t40: 15, t60: 11, t90: 17, t100: 16) przy 0–1 wojnie z graczem; w t80–t100 withPlayer = 0.
- Pamięć wspólnej wojny (sharedWarMemory) i round-trip zapisu/wczytania: NIE ZMIERZONO (patrz BLOKADY).
- Seed 7 (drugi ziarno): NIE ZMIERZONO.
- Scenariusz lidera (przewaga militarna gracza w t30–t40): NIE ZMIERZONO.
BLOKADY:
- Krok 3 (scenariusz lidera) — nie wykonany w tej rundzie: wymaga zmiany harnessu (dodanie jednostek graczowi / hak playtest) i osobnego przebiegu ~40 min; zabrakło limitu czasu rundy. Nie blokada techniczna — do wykonania w rundzie 3.
- Krok 4 (round-trip zapisu) — nie wykonany: wymaga przebiegu do t40+ i wczytania slotu; do rundy 3.
- Seed 7 — nie wykonany (brak czasu, ~40 min na przebieg).
- Dane „maksimum ustawień”: readback nie został wykonany dla diplomacyWarLevel='trudna' i poziomu trudności (harness nie raportuje ustawień startGame). NIE ZWERYFIKOWANO, czy hak startGame przekazał 'trudna'. Poziom trudności wg dispatchu = Trudny; zakładam domyślne ustawienia harnessu.
- Stan koalicji (diploCoalition: uczestnicy, tura ostrzeżenia, rozpad) nie trafia do seed4242.jsonl; jedyne źródło liczników to wiersze [COALDBG] (tylko przy pustym stanie koalicji). Rekordy stanu koalicji per tura wymagają rozszerzenia instrumentu (rundy 3).
- Dysk: ~8 GB wolnego przy starcie; po buildzie i przebiegu zajęte ~1 GB w /home/user/vb-meas-*.
RUNDY: 2/5 (operator r2). Poprzednia runda r1 = FAIL (zakres odmówiony — w tej rundzie wykonano build i przebieg).
WYNIK MERYTORYCZNY (warunki harnessu, gracz pasywny):
- Tabela powodów nieutworzenia koalicji: lider 99/99 tur (100%). Koalicja NIE ZAWIĄZAŁA SIĘ w żadnej turze seed 4242.
- Warunek blokujący: playerIsClearLeader(siła gracza, siły AI) = FALSE w każdej turze. W t2–t16 siła gracza = 92,5, siły wszystkich AI = 92,5 (remis), czyli gracz NIE jest wyraźnie najsilniejszy. Gracz harnessu jest pasywny i nie ma przewagi militarnej — to zgodne z przewidywaniem dispatchu.
- Werdykt TYMCZASOWY: koalicja w tych warunkach jest MARTWA (zablokowana przez bramkę „lider”, nie przez limit sum sił, zaufanie ani poziom). Nie ustalono, czy ŻYWA przy graczu-liderze — to wymaga kroku 3 (rundy 3). Ostateczny werdykt NIE ZMIERZONO.
- Wojny AI↔AI występują od t40 (do 17 jednocześnie), co oznacza, że mechanizm wojen AI działa, ale bez koalicji.
UWAGI-DLA-ORKIESTRATORA:
- Odnotowano (nie działano): w logu dispatchu podano siłę gracza „min po AI” — przy pasywnym graczu siła gracza 0 w części tur powoduje, że stosunek siły w agregacie jest bez sensu (165×); dla kroku 3 trzeba porównywać siły na tej samej skali.
- Harness: console.log z przeglądarki nie był przechwytywany (page.on('console') tylko błędy) — przechwyt dodano w kopii (pomiar/harness-coaldbg.patch). Pierwszy przebieg (przed przechwytem) został przerwany po 41 turach i zastąpiony; jego dane nie są używane.
- Agent-proxy: ciągłe odrzucenia android.clients.google.com:443 (403) — nieistotne dla pomiaru.
NASTĘPNY KROK: runda 3 Operatora: (a) hak przewagi militarnej gracza w t30–t40 w KOPII harnessu (jak w scenariuszu 3), (b) przebieg seed 4242 do t60 z przechwytem COALDBG, (c) round-trip zapisu w t40 (quickSave + loadSlot, porównanie sharedWarMemory/diploCoalition — dodać eksport stanu koalicji do jsonl), (d) seed 7 100 tur, (e) readback diplomacyWarLevel i poziomu trudności w jsonl. Dysk przed startem ≥ 4 GB.
DEPLOY/PUSH: NIE WYKONANO
