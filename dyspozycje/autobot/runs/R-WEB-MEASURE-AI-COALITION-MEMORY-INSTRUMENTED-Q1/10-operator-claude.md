STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1
GOAL: Ustalić, czy koalicja AI przeciw graczowi-liderowi jest ŻYWA (zawiązuje się w sensownych warunkach) czy MARTWA, i który warunek ją blokuje. Ta runda: analiza statyczna kodu kandydata ca94c35bf + test jednostkowy; pomiary live NIE ZMIERZONO.

ZMIANY/COMMIT: tylko ten raport (brak zmian w gra/). Kandydat ca94c35bf (origin/main) użyty jako baza analizy. Instrumentacja, bundle i przebiegi live NIE WYKONANE w tej rundzie (patrz BLOKADY).

TESTY:
- node gra/tools/diplomacy-coalition-test.cjs: 28 PASS / 0 FAIL (exit 0), na ca94c35bf.
- NIE ZMIERZONO: instrument.patch, build kopii poza repo (/home/user/vb-meas-inst), przebiegi 100 tur na ziarnach 4242 i 7, scenariusz lidera (t30-t40), round-trip zapis/wczytanie. Powód: zakres pomiaru live (2 x 100 tur, Chromium, dysk ~8 GB, load ~6.7) nie mieści się w tej rundzie; nie wykonano częściowo, żeby nie podawać niepełnych liczb jako wyniku.

ANALIZA STATYCZNA — warunki powstania koalicji (źródła: gra/src/game/diplomacy-coalition.ts, gra/data/diplomacy-coalition-params.json, gra/src/main.ts tickDiploCoalition ok. L12871, gra/data/diplomacy-military-strength-params.json):
Parametry: poziomy normal/hard; progSumySilProc=80; oknoWojenTur=40; ostrzezenieTur=3 (ostrzeżenie od tury 37); minUczestnikow=2; limit uczestników wg epoki GRACZA: kamień 2, brąz 3, żelazo 4. progPrzewagiProc=20 (lider: siła gracza >= 1,2 x siła każdej AI).
Bramki w kolejności (decideCoalition), z powodem zwracanym w histogramie:
1. 'wylaczona' — flaga aktywna=true (brak blokady).
2. 'poziom' — tylko normal/hard (easy wyklucza; maksimum = Trudny, zgodnie z zasadą testowania).
3. 'lider' — gracz musi mieć przewagę 'A' (>= 1,2 x) nad KAŻDĄ AI. Najtrudniejsza bramka dla gracza pasywnego.
4. 'brak_uczestnikow' — kandydat: AI bez sojuszu z graczem, bez pokoju/rozejmu (także blokady pokoju), Zaufanie do gracza <= 0 ORAZ relacja zerowa (brak aktywnych umów z graczem). Liczba kandydatów z Zaufaniem <= 0 NIE ZMIERZONO — to kluczowa niewiadoma.
5. 'suma_sil' — suma sił uczestników (najsilniejsi, w limicie epoki) musi przekroczyć 80% siły gracza.
6. 'ok' — tworzy koalicję; ostrzeżenie w turze 37, wypowiedzenia od tury 40, sojusze koalicyjne między uczestnikami.
Rozpad (planCoalitionTick, gałąź trwającej koalicji): flaga/poziom wyłączone; uczestnicy poniżej 2 po pokoju lub Zaufaniu > 0; utrata przewagi lidera; suma sił <= 80%.

Wniosek statyczny: koalicja jest osiągalna tylko przy KONIUNKCJI: gracz >= 1,2 x każdej AI (bramka 'lider') ORAZ co najmniej dwie AI z Zaufaniem <= 0 i zerowymi stosunkami z graczem ORAZ ich suma sił > 80% gracza. Gracz pasywny (harness) zwykle nie spełnia pierwszego warunku, więc w typowej partii histogram powodów powinien być zdominowany przez 'lider' (przewidywanie, NIE ZMIERZONO).

Uwaga do weryfikacji (niepotwierdzona, do sprawdzenia w pomiarze): playerSila w tickDiploCoalition jest minimum po parach diploMilitarySideOf(me,o), a siła kandydata to diploMilitarySideOf(o,me) — dwie różne strony pary; warto potwierdzić, że porównanie lidera jest symetryczne.

BLOKADY:
- Pomiar live (instrumentacja, 2 ziarna x 100 tur na Trudnym, 8 cywilizacji, scenariusz lidera, round-trip) — NIE ZMIERZONO w tej rundzie.
- Werdykt ŻYWA/MARTWA — NIE ZMIERZONO empirycznie; dotyczy tylko analizy statycznej powyżej (wynik zależy od Zaufania AI i przewagi gracza, których nie zmierzono).

RUNDY: 1/5
NASTĘPNY KROK: runda 2 — instrumentacja w kopii źródeł poza repo (git archive ca94c35bf do /home/user/vb-meas-inst), histogram powodów z planCoalitionTick, pomiar Zaufania AI <= 0 i stosunku sił gracz/AI w t1-t40 na ziarnie 4242, potem scenariusz lidera i round-trip.
DEPLOY/PUSH: NIE WYKONANO
