STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/ w repo; instrumentacja tylko w kopii poza repo)
TEMAT: R-WEB-MEASURE-COALITION-LOW-TRUST-NATURAL-Q1
GOAL: scenariusz lidera z NATURALNYM zaufaniem AI (bez haka setTrust=0), ziarna 4242 i 7, do t70, plus kontrola pasywna s4242 do t60; progi: kiedy koalicja się zawiązuje, ostrzeżenie, wojna, rozpad, migotanie, histogram zaufania; wniosek o progu 10 i histerezie.
RUNDA: 1/5 (Operator HAIKU 5.5)
BAZA KODU: kandydat ea93fe86d (origin/main 886a4736a + próg zaufania koalicji 10). Kopia poza repo: /home/user/vb-low-src/gra (git archive ea93fe86d gra + patch-diplo-hook.cjs + instrument-v2.patch; `patch --dry-run` OK; npm ci --ignore-scripts; vite build --outDir /home/user/vb-low-out, bez zmian w repo).

## WERDYKT

Przy progu zaufania 10 koalicja AI przeciw graczowi **zawiązuje się i w obu ziarnach** lidera (t28), ostrzega 3 tury przed wojną (t37), wojna wybucha w t40, a koalicja rozpada się w t43 z powodu utraty siły uczestników (warunek „suma sił", nie zaufanie). **Nie zaobserwowano migotania** (0 ponownych zawiązań, 1 zawiązanie i 1 rozpad na ziarno). Kontrola pasywna (gracz bez klonów) s4242 do t60: **0 tur z koalicją** (59/59 tur: powód „lider" = nie spełniony). Próg 10 daje więc koalicję rzadką (tylko gdy gracz jest wyraźnym liderem) i osiągalną (2/2 ziarna).

## TABELA (Trudny, 8 cywilizacji, Standardowa mapa, epoka Brąz, dyplomacja wojen „trudna", Zaufanie NATURALNE)

| Przebieg | Tury | zawiązanie | ostrzeżenie | wojna (kto wypowiedział) | rozpad (powód) | migotania | zaufanie AI→gracz (min / mediana / maks, t5–40 · t41–70) | AI z zaufaniem <10 |
|---|---|---|---|---|---|---|---|---|
| LIDER s4242, naturalne | 70 | t28 [Celtowie 13, Zulusi 19, Inkowie 4] | t37 | t40: Inkowie (4) wypowiedziały; 19 wypadł z uczestników w t40; 13 zablokowany | t43, suma sił 9 254 vs gracz 24 848 (0,37 < 0,8) | 0 (1 zawiązanie, 1 rozpad) | min 3 / med 15 / maks 20–21 · min 0 / med 9 / maks ~19–23 | 3 od t2 (w t40); 4 od t45 |
| LIDER s7, naturalne | 70 | t28 [Zulusi 1, Inkowie 4, Celtowie 16] | t37 | t40: Celtowie (16); t41: Zulusi (1); Inkowie (4) zablokowany | t43, suma sił 10 670 vs gracz 19 110 (0,56 < 0,8) | 0 (1 zawiązanie, 1 rozpad) | min 3 / med 15 / maks 20 · min 0 / med ~9 / maks ~18 | 3 od t2 |
| PASYWNY s4242 (bez klonów), naturalne | 60 | brak | brak | brak | brak | 0 | min 0 (t41) / maks 24 w t60; średnio 3,3 AI <10 | 3–4 |

Źródła: `pomiar/dane/<przebieg>/analiza.json` (formacje, rozpady, dziennik, histogram co 5 tur), `agg.json` (histogram powodów), `coaldbg.jsonl`, `coalstate.jsonl`, `dziennik-koalicji.jsonl`, `seed*.summary.json`.

Powody nieutworzenia (histogram `agg.json`): LIDER s4242: lider 26, ok 15, suma_sil 20, brak_uczestnikow 8; LIDER s7: lider 26, ok 15, suma_sil 28; PASYWNY: lider 59 (stosunek gracza do najsilniejszej AI 0,009–0,544).

## ODPOWIEDZI NA PUNKTY GOAL

(1) Zawiązanie: t28 w obu ziarnach, zaraz po pierwszym spełnieniu warunku lidera (stosunek gracza do najsilniejszej AI ≥1,28 — po klonach od t27/28). Ostrzeżenie w dzienniku gracza t37 (3 tury przed wojną t40) — zmierzone w obu ziarnach i w dzienniku (`coalition-warn-37`). Wojna od t40: w obu ziarnach wypowiedziało tylko 1–2 z 3 uczestników (zob. tabelę). Rozpad t43 w obu ziarnach, powód „suma_sil" (siła uczestników spadła poniżej 80% siły gracza po wojnie AI z graczem).

(2) Kontrola pasywna s4242 do t60: koalicja 0 tur (bramka lidera nie przechodzi: gracz ma ~0,5% do ~54% siły najsilniejszej AI). Zgodne z oczekiwaniem: bramka lidera działa.

(3) Migotanie: **0 zdarzeń** (brak ponownego zawiązania tej samej pary po rozpadzie w tych przebiegach). Zaufanie AI→gracz nie oscyluje wokół 10 w sposób powodujący wejścia/wyjścia: u uczestników po wybuchu wojny spada do 0 i zostaje tam, a w fazie przed wojną (t5–t40) trzech AI ma zaufanie 3–9,5 stale (nie „przeskakuje" progu). Histereza (rozpad ≥15): **nie uzasadniona na tych danych** — rozpad nie był spowodowany zaufaniem, a 2 przebiegi nie pokazują migotania, więc nie ma danych do jej kalibracji. Jeśli właściciel chce histerezy jako zabezpieczenia, to jest to decyzja ostrożnościowa, nie wniosek z pomiaru.

(4) Wniosek o progu 10: „sensownie rzadka, ale osiągalna" — potwierdzone na 2 ziarnach (koalicja powstaje, gdy gracz jest liderem; nie powstaje w grze pasywnej). Trzy AI spełniają warunek zaufania <10 już od t2, więc to nie zaufanie ogranicza zawiązanie, lecz warunek lidera (ratio ≥1,2 wobec każdej AI) i warunek „suma sił" przy rozpadzie.

## HISTOGRAM ZAUFANIA (zakres z analiza.json, pełne wartości co 5 tur w pliku)

Zaufanie AI→gracz: na starcie 3–20 (7 AI), 3 AI poniżej 10 od tury 2. Po wybuchu wojny (t41) uczestnicy wchodzą na 0, mediana spada do ~9. Maksimum rośnie do ~19–28 w miarę jak AI, których nie dotyczy wojna, poprawia relacje. Przy kontroli pasywnej to samo: 3–4 AI poniżej 10.

## SETTINGS, READBACK I ZASADA TESTOWANIA (maksimum)

- Trudny = difficulty `hard` (readback w summary: `difficulty: hard`), dyplomacja wojen `trudna` (readback `diplomacyWarLevel: trudna`; hak startGame w kopii przez patch-diplo-hook.cjs), 8 właścicieli (gracz + 7 AI), Standardowa mapa, epoka Brąz (limit uczestników koalicji = 3), koszt jednostek `normalny` (NIE ZMIERZONO na „wysoki" — nie wpływa na warunki koalicji).
- Maksimum przyjęte: Trudny, dyplomacja „trudna", 8 cywilizacji (zgodnie z dispatchem i baseline).
- Scenariusz lidera: od t28 klony najlepszej jednostki gracza (`--boost-turn 28 --boost-n 5`, `--ratio-target 1.35 --ratio-min 1.28`), bez haka setTrust (ZAUFANIE NATURALNE — spełnia wymóg). Dosypki skarbca/spichlerza z harnessu (`gateActiveTurns` 0 w lider s4242/s7; w kontroli pasywnej 1 tura i 1 dosypka w t56).

## TESTY / POMIARY

- Build: `vite build` z `gra/` skopiowanego do `/home/user/vb-low-src` (poza repo i poza /tmp), bundle `/home/user/vb-low-out`. Brak `npm run build` w repo.
- Przebiegi live Chromium (1 naraz, `--disable-gpu --no-sandbox --disable-dev-shm-usage`): lider s4242 (557 s, 70 tur), lider s7 (70 tur), kontrola pasywna s4242 (60 tur). Wszystkie `stop: null` (zakończone), zero blokad końca tury.
- Agregacja: `agg-coaldbg.cjs` (surowe liczby z coaldbg.jsonl) + `analiza.cjs` (formacje/rozpady/histogram z tych samych plików).
- Testów jednostkowych gra/ nie uruchamiano (zero zmian w repo).

## NIE ZMIERZONO (jawnie)

- Tylko 2 ziarna lidera (4242, 7) i 1 kontrola pasywna; brak kolejnych ziaren i brak przebiegów 100-turowych.
- Scenariusz lidera jest sztuczny (klony jednostek), więc wnioski o częstości w zwykłej grze są ograniczone do tego, że gracz musi być liderem.
- Nie zmierzono wariantu z progiem innym niż 10 ani histerezy (nie ma danych o migotaniu do kalibracji).
- Nie zmierzono pokoju/rozejmu jako przyczyny rozpadu; nie zmierzono automatycznych sojuszy AI↔AI w tym scenariuszu (poza zapisem `sojusze` w coaldbg).
- Drobna rozbieżność w logu: `coaldbg` w t40 (s4242) wpisuje `wypowiedz: [13,4]`, a `coalstate` (utrwalony stan) `wypowiedzieli: [4]`. W raporcie użyto `coalstate` i dziennika gracza („Inkowie wypowiedziało wojnę"); pole `wypowiedz` w coaldbg traktować jako nie w pełni jednoznaczne.
- Przyczyna wypadnięcia 19 z uczestników w t40 (s4242) nie została zweryfikowana ponad zapis `pairOk` z poprzednich pomiarów.

## ZMIANY/COMMIT

Wyłącznie `dyspozycje/autobot/runs/R-WEB-MEASURE-COALITION-LOW-TRUST-NATURAL-Q1/`:
- `10-operator-claude.md` (ten raport);
- `pomiar/analiza.cjs`, `pomiar/agg-coaldbg.cjs` (analiza), `pomiar/uruchom-trzy-przebiegi.sh` (łańcuch uruchomień; ścieżki bezwzględne do kopii poza repo — kopia źródła: `git archive ea93fe86d gra` + patch-diplo-hook.cjs + instrument-v2.patch z gałęzi autobot-wip/ALLY3MEAS-r3);
- `pomiar/dane/<lider-s4242|lider-s7|passive-s4242>/` (coaldbg.jsonl, coalstate.jsonl, dziennik-koalicji.jsonl, seed*.summary.json, agg.json, analiza.json).
Brak zmian w `gra/`. Commit po podpisie (ZASADA PODPISU): zob. wynik commita w sekcji DEPLOY/PUSH.

## BLOKADY

brak

## RUNDY

1/5

## NASTĘPNY KROK

Evaluator (SONNET): weryfikacja liczb z `pomiar/dane/*/analiza.json` i `agg.json` oraz rozbieżności `wypowiedz` vs `wypowiedzieli` w t40. Decyzja właściciela (poza tym tematem): czy próg 10 przyjąć jako docelowy, a histerezę pozostawić do decyzji po większej liczbie ziaren (pytanie ABC wg zasad, bez mechanizmów w pytaniu).

## DEPLOY/PUSH

NIE WYKONANO
