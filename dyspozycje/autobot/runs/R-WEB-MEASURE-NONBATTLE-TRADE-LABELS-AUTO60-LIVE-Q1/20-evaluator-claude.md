# R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1 — raport Evaluatora (runda 4/5)

STATUS: FAIL
DOMAIN: GAME (pomiar)
TEMAT: R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1
GOAL: porównanie bazy 12af28608 z łańcuchem niebitewnym 26724737a w AUTO 60 tur (handel, umowy, wojny, sojusze, czas tury) + render live etykiet (P2) + zapis/wczytanie (P3), na maksymalnych ustawieniach.
ZMIANY-COMMIT: oceniany kandydat 9184d153c (rodzic f9d97307d = origin/main). Allowlista: `git diff --name-only f9d97307d 9184d153c` = wyłącznie pliki pod runs/<ID>/ (0 poza allowlistą), gra/ nietknięta. Uwaga: `git diff 26724737a 9184d153c` pokazuje 60+ plików, bo 26724737a NIE jest przodkiem kandydata (łańcuch niebitewny nie jest w main) — to inna baza, nie naruszenie allowlisty. Operator mierzył bundle z /home/user/vb-*, nie z gita kandydata.

TESTY (własne, odtworzone):
- tsc / 5 bramek referencyjnych / testy tematu: NIE DOTYCZY (zero zmian w gra/; diff względem rodzica to wyłącznie skrypty i wyniki pomiarów). Nie uruchamiano.
- Weryfikacja bundli: vb-base/index.html (17871259 B, md5 f291b39b...) i vb-cand/index.html (17871465 B, md5 7df92b36...) RÓŻNIĄ SIĘ. W kandydacie `teren:"Płytkie morze lub morze"`, w bazie `Wybrzeże lub morze`; wystąpienia `hex.zloze=sol` 6 w bazie, 2 w kandydacie (zgodne z SALTWIKI/SALTKEYTXT). Wniosek: bundle poprawne i różne. Operator napisał „NIE ZWERYFIKOWANO” z powodu grepa bez escapów \uXXXX (fałszywy negatyw).
- Weryfikacja wyników: `diff` analiza.json baza vs kandydat różni się tylko nazwą katalogu; summary.json tylko wallSec (392 vs 353) i katalog. Liczby w raporcie operatora zgadzają się z plikami (59 próbek, sojusz 4-7 w t56, wojny 3/2).
- Pomiaru nie powtarzano (przebieg ok. 6 min na bundle przy obciążonej maszynie; dane surowe zgodne z raportem).

BLOKADY: brak infrastrukturalnych; braki zakresu w zarzutach.
RUNDY: 4/5
NASTĘPNY KROK: Final Control; zalecana kolejna runda zawężona (P2/P3) albo jawne zamknięcie jako pomiar częściowy decyzją orkiestratora.
DEPLOY-PUSH: NIE WYKONANO

## Zarzuty (numerowane)

1. P2 (render live panelu negocjacji: „Sól ×N”/×0, „Ruda miedzi”, „Ruda żelaza”, „Polarny”, „Płytkie morze”, ≤2 PNG) NIE WYKONANO; brak zrzutów w pomiary/ (commit nie zawiera *.png). To główny cel tematu (etykiety), a nie jest zmierzony; decyzja B1 orkiestratora nie wyłączała renderu.
2. P3 (zapis -> wczytanie z ofertą rudy żelaza) NIE WYKONANO. Zmiana klucza rudy żelaza (RUDASPLIT) to ryzyko zgodności zapisów; brak jakiegokolwiek dowodu.
3. P1: liczniki transakcji handlu (łącznie i per surowiec) i umów handlowych AI↔AI / AI↔gracz NIE ZMIERZONO (B1 to dopuściło). Główne oczekiwanie dispatchu (AI bez zmian poza osobnym handlem rudą żelaza) pozostaje niesprawdzone; „bez regresji” dotyczy tylko sojuszy/wojen/dojścia do t60. Nagłówek STATUS: PASS-WITH-NOTES w raporcie operatora zawyża: tabela handlu wymagana kryteriami jest pusta.
4. P1: ustawienia nie na maksimum. summary.json: `readback.settings.diplomacyWarLevel = "latwa"` mimo `--diplo trudna` (run-alliances.cjs l.331 przekazuje diplomacyWarLevel do hooka startGame). Narusza stałą zasadę testowania na maksimum w obu przebiegach. Mapa „Standardowy” zamiast Duży. `aiOffersRejectAttempts=0` — w przebiegach nie było ofert handlu AI do odrzucenia, więc porównanie handlu byłoby i tak nieinformatywne.
5. P1: tylko ziarno 4242, jedna próba na wariant; dispatch wymagał >=2 ziaren (4242 i 7). Ziarno 7 NIE ZMIERZONO. Mediana czasu tury NIE ZMIERZONO; wallSec 392 vs 353 s to jedna próba (raport trafnie nie wyciąga wniosku).
6. Raport op. twierdzi, że nie da się zweryfikować zawartości bundli; weryfikacja jest wykonalna i daje wynik pozytywny (patrz TESTY). Skrypty lane-r4.sh / lanes-r4-seq.sh mają na sztywno ścieżki do innych worktree (wf_651a8a3c-959-1, wf_9db7225a-7c4-1) — wyniki nieodtwarzalne bez przepięcia.
7. Drobne: GOAL/nagłówek nie rozróżnia SHA commita pomiarowego (9184d153c, bez 26724737a) od kandydata gry (26724737a); czytelnik może je pomylić.

Brak zarzutów co do: allowlisty, zmian gra/, osłabionych testów (brak testów w diffie), zgodności liczb z surowymi plikami.

## Podsumowanie
Dowód P1 (ziarno 4242, 60 tur, bundle różne, wyniki dyplomacji identyczne) jest rzetelny i zgodny z surowymi danymi, ale pokrywa mały fragment zakresu i przy dyplomacji „latwa”, nie maksymalnej. P2, P3, liczniki handlu i ziarno 7 nie zostały zmierzone; temat nie spełnia kryteriów dispatchu (tabela handlu, render etykiet, zapis/wczytanie). Werdykt końcowy należy do Final Control.
