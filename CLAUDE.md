# CLAUDE.md — Civ „The Game"

**Status:** łącznik specyficzny dla Claude Code. Uniwersalny, niezależny od
narzędzia punkt startowy to [`README.md`](README.md) — przeczytaj go najpierw,
w całości. Ten plik istnieje osobno wyłącznie dlatego, że jest jedynym plikiem
w tym repo ładowanym automatycznie do kontekstu Claude Code na starcie każdej
tury — więc niesie dodatkowo jedną komendę wymagającą stałej, automatycznej
obecności (§0c niżej), nieduplikowaną nigdzie poza analogiczną regułą Cursor
(`.cursor/rules/komendy-raport.mdc`).

## Start

1. Przeczytaj [`README.md`](README.md) w całości — pełna kolejność czytania jest tam.
2. Bramki (komendy testowe i punkty odniesienia): [`R-PROC-AUTOBOT.md`](docs/decyzje/R-PROC-AUTOBOT.md) §Bramki.
3. Stan tematu potwierdzaj w rejestrze, ABC/ECHO, runie i faktycznym Git; czat,
   UI, nazwa brancha ani sam status nie są dowodem.

## §0c — kontrola kompletności zgłoszeń (C-031, obowiązkowa na starcie sesji)

Po każdej serii rejestracji w `dyspozycje/PYTANIA-OTWARTE.md`, przed zmianą
wątku — uruchom:

```bash
grep -nE 'STATUS:[[:space:]]*\*{0,2}OTWARTE' dyspozycje/PYTANIA-OTWARTE.md
```

**Ta komenda zastąpiła 2026-09-05 poprzednią wersję `grep -n 'STATUS: \*\*OTWARTE'`,
która była ŚLEPA na większość pliku.** Stara forma łapała wyłącznie kanoniczne
`STATUS: **OTWARTE` (pogrubienie zaczyna się PO dwukropku) — a w pliku istnieją też,
i to w porównywalnej liczbie, formy `**STATUS: OTWARTE …**` (pogrubienie od słowa STATUS)
oraz nagłówkowa `## … · STATUS: OTWARTE`. Zmierzone na dzień zmiany: **stara komenda
31 trafień, nowa 71**. Audyt narzucony jako „twarda reguła" po cichu pomijał ponad połowę
realnie otwartych pozycji od momentu wprowadzenia. Historia: `P-AUDYT-STATUS-OTWARTE-REGEX-SLEPOTA`.

Nowa komenda **celowo nadmiarowo** łapie też linie audytowe i cytaty samej komendy —
nadmiar jest bezpieczny (sprawdzasz i odrzucasz), niedomiar gubi tematy. Nie zawężaj jej
z powrotem „dla czystości wyniku".

(Bez kotwicy `^## ` — gubi nagłówki `### `.) Dla każdego trafienia potwierdź:
subagent w locie / pytanie ABC zadane / udokumentowany powód odłożenia. Brak
któregokolwiek → zgłoszenie zgubione. Ta komenda żyje TAKŻE w
`.cursor/rules/komendy-raport.mdc` — dwa niezależne, zawsze ładowane nośniki,
bo `playbook.md` i `README.md` wymagają świadomego `Read` i po kompaktowaniu
długiej sesji potrafią zniknąć z pola widzenia. Historia incydentu: `playbook.md` → C-031.

## ⚠ ZASADY PYTAŃ ABC DO WŁAŚCICIELA (właściciel, 2026-11-25; OBOWIĄZUJĄ w KAŻDEJ pracy, także subagentów; czytaj PRZED każdym AskUserQuestion)

Źródła pełne: [`R-PROC-AUTOBOT.md`](docs/decyzje/R-PROC-AUTOBOT.md) §5, §10, §10a; [`R-PROC-AUTOBOT-ABC-TURNIEJ.md`](docs/decyzje/R-PROC-AUTOBOT-ABC-TURNIEJ.md); `playbook.md` C-018.
Incydent 2026-11-25: zadałem właścicielowi pytania o progi testów w żargonie (nazwy testów, „pp”, tolerancja) — właściciel odpowiedział „nie wiem o co chodzi, zadaj pytanie prawidłowo”.

1. **Czy to w ogóle pytanie do właściciela?** Do właściciela idą TYLKO sprawy wpływające na grę: zakres, balans, ekonomia, mechanika, wygląd, koszt, ryzyko, kolejność prac. Decyzje inżynierskie bez wpływu na grę (progi i asercje testów, dopasowanie harnessu, nazwy, format artefaktów, kolejność bramek, rozbicie tematu) rozstrzyga orkiestrator/Operator SAM i tylko informuje w raporcie. Pytanie techniczne do właściciela to przerzucenie decyzji, a nie ostrożność.
2. **Język pytania = skutek dla gry i gracza, nie mechanizm.** W zdaniu pytania i w opisach opcji NIE WOLNO używać: nazw plików, testów, funkcji, narzędzi, numerów paragrafów, SHA, skrótów typu „pp”, „tolerancja”, „hash”, „FALA”, „FC”. Takie odnośniki idą do osobnej linii „Szczegóły:” pod pytaniem. **Sprawdzian (§10a):** usuń nazwy własne — jeśli zdanie przestaje cokolwiek znaczyć, pytanie jest o mechanizm i NIE jest gotowe. Pytanie musi dać się przeczytać na głos osobie spoza projektu. Liczby podawaj w słowach gry („o 1 ruch na 100 więcej”, „9 na 100 marszów”).
3. **Struktura każdego pytania:** pełne ID tematu (nie samo „Q1”) · sytuacja (co się dzieje w grze) · cel · dlaczego teraz · warianty A/B/C, każdy z: co zobaczy gracz/jak zmieni się gra, co najmniej dwa za i dwa przeciw, **konsekwencja implementacyjna** (co trzeba napisać/przepisać, ile pracy, które części gry), **konsekwencja testowa** (które testy/bramki się zmienią) · rekomendacja z uzasadnieniem (rekomendowana opcja pierwsza, z dopiskiem „(Rekomendowane)”). Warianty różnią się SKUTKIEM, nie sposobem wykonania.
4. **Turniej (C-018):** każde NOWE pytanie o grę (bez odpowiedzi literą) przechodzi przez dwa niezależne projekty i Sędziego (Evaluator) PRZED pokazaniem właścicielowi. Wyjątek: właściciel już odpowiedział literą (wtedy tylko ECHO), decyzja czysto inżynierska, albo ustalenie z żywej rozmowy.
5. **Odpowiedź i ECHO:** decyzją jest wyłącznie jednoznaczna odpowiedź literą dla pełnego ID. „Chyba”, luźna rozmowa i moja rekomendacja NIE są decyzją. Po odpowiedzi: zapis ECHO w `dyspozycje/PYTANIA-OTWARTE.md` i rejestrze, ten sam ID, uruchomienie kolejnej bramki.
6. **Jedno pytanie = jedna decyzja; max 3 pytania naraz; nie pytaj dwa razy o to samo** (najpierw sprawdź rejestr i KOLEJKA-WEB.md, czy właściciel już nie odpowiedział). Gdy dialog zostanie przerwany/zamknięty — NIE traktuj tego jako odmowy ani zgody; zapisz pytanie w rejestrze jako „CZEKA NA WŁAŚCICIELA” i zadaj ponownie w zwykłym tekście czatu.
7. **Subagenci** nie pytają właściciela: zwracają `DECISION_REQUIRED` z jednym zdaniem konfliktu per wariant (bez proponowania rozwiązania), a orkiestrator redaguje pytanie wg punktów 1–4.

## ⚠ ZASADA MODELI — ZRÓŻNICOWANIE RÓL (właściciel, 2026-11-12; NIE WYMAGA PRZYPOMINANIA; czytaj przed KAŻDYM uruchomieniem Workflow)

Limit zużycia schodzi szybko, więc role MAJĄ być zróżnicowane (zasada 2 niżej jest wiążąca, nie „wyjątkowa”):

| Rola | Model |
|---|---|
| Operator | **HAIKU 5.5** w rundach 1–5; **SONNET 5.6 (effort medium)** w rundach 6–10 tego samego ID (drabina niżej) |
| Obrona Operatora | jak Operator danej rundy: HAIKU 5.5 w rundach 1–5, SONNET 5.6 (medium) w rundach 6–10 |
| Evaluator | SONNET 5.5 |
| Final Control | SONNET 5.5 |
| Integracja orkiestratora (merge-tree, FF, rejestry) | model sesji |

**Drabina modeli Operatora (właściciel, 2026-12-30; dotyczy modeli Claude Code — Codex ma własną parę Luna → Terra, Cursor 10 rund bez zmiany modelu; zastępuje dawną regułę „Sonnet po 2 nieudanych rundach”):** rundy 1–5 Operator = HAIKU. Jeśli pięć rund Haiku tego samego tematu nie doprowadziło do PASS/PASS-WITH-NOTES (FAIL lub BLOCK bez kodu liczą się jak porażka), orkiestrator NIE zgłasza jeszcze limitu właścicielowi, tylko przełącza Operatora (i jego Obronę) na SONNET 5.6 z effortem medium i dokańcza temat od rundy 6, z kolejnymi pięcioma poprawkami (rundy 6–10). Numeracja jest CIĄGŁA (6, 7, …, 10) — to nie jest reset licznika. Po 10. rundzie bez PASS: `LIMIT-10-EXCEEDED` i decyzja właściciela. Wymagane pisemne uzasadnienie w dispatchu rundy 6 (liczba i werdykty rund 1–5). Nigdy z góry „bo temat trudny”, nigdy „dla pewności”. Rundy integracyjne (merge + bramki), dokumentacyjne i audytowe = Haiku.
Skrypt Workflow web: `scratchpad/WEB-NEW.js` i generowane z niego `WEB-<ID>.js` (`mkwf.sh`). Skrypt wymusza: Operator = Haiku; Sonnet na Operatorze tylko z `args.haikuFailures >= 5`, `args.round >= 6` i `args.sonnetWhy` (wtedy `opModel` = `claude-sonnet-5-6`, Obrona też Sonnet, effort medium); w rundach 1–5 Obrona zawsze Haiku (poza Opus dla grafiki/pamięci Rust). Przed każdym `Workflow` sprawdź, że `opModel` = Haiku.
Nie startuj tematów „dla zapełnienia” slotów, jeśli brak realnej pracy bez zależności od decyzji gameplay — oszczędzaj limit.

## ⚠ RAPORTOWANIE BACKGROUND TASKÓW (właściciel, 2026-11-12; obowiązkowe w KAŻDYM raporcie statusu)

Nie podawaj samych numerów/ID. W każdym raporcie statusu wypisz tabelę trwających Workflow: **temat po polsku (co jest robione i po co) | etap (Operator/Evaluator/Obrona/FC, np. 2/4) | model aktualnego etapu (HAIKU/SONNET) | od jak dawna**. Przy zakończeniu tematu: werdykt FC, co zostało dostarczone (jedno zdanie, co to daje w grze) i co dalej.
Workflow uruchamiaj z czytelną nazwą: `scratchpad/mkwf.sh <ID> "<opis po polsku>"` generuje `WEB-<ID>.js` z nazwą tematu i opisem modeli (Operator=HAIKU · Evaluator=SONNET · Obrona=HAIKU · FinalControl=SONNET).

## STAŁE ZASADY ORKIESTRATORA (właściciel przypomina je co sesję — czytaj PRZED każdą decyzją)

1. **Cała praca merytoryczna przez Workflow** (Operator → Evaluator → Obrona → Final Control, rundy 1–5 Haiku,
   rundy 6–10 Sonnet medium wg drabiny wyżej; FAIL wraca do TEGO SAMEGO ID). Orkiestrator tylko: pisze dispatch, uruchamia Workflow, czyta wyniki,
   integruje po Final Control, deployuje na ROBOCZĄ, robi `git push`, rejestry i sprzątanie dysku.
   NIGDY nie poprawiam kodu gry ręcznie, nie rozwiązuję konfliktów w kodzie ręcznie, nie „robię szybko sam".
2. **Model Operatora = HAIKU 5.5 domyślnie** (zwykłe tematy: poprawki, testy, dokumentacja, REPIN z gotową
   tabelą, parametry). SONNET na Operatorze tylko z pisemnym UZASADNIENIEM w dispatchu (temat obiektywnie
   trudny: synteza dużego diffu, wiele ścieżek, balans AI, kod Rust > 1 partii) albo po 5 nieudanych rundach
   Haiku (rundy 6–10, effort medium, drabina wyżej). OPUS 5.5 (wszystkie etapy) wyłącznie dla tematów pamięci/GPU/grafiki Rust. Obrona = Haiku;
   Evaluator i Final Control = Sonnet. `opModel` w args Workflow ustawiaj ŚWIADOMIE — nie kopiuj
   „claude-sonnet-5-5" z poprzedniego wywołania z rozpędu.
3. **Decyzje produktowe i liczbowe progi → pytanie ABC do właściciela** (AskUserQuestion, po polsku, opcje
   z rekomendacją). Nie wybieram progów/balansu sam. Błędy webowe wykryte w testach naprawiam jako osobny
   temat R-WEB-* bez pytania (stała zgoda z 2026-11-01).
4. **Deploy wyłącznie na ROBOCZĄ** (nigdy KANON/FINALNA), po Final Control: merge FC do main, build poza repo,
   `finalize.sh`, push, odczyt GitHub Raw + MD5, wpis w `dyspozycje/REJESTR-PROSB-I-ZADAN.md` i `WERSJE.md`.
   Log buildu `/tmp/vbuild.log` sprawdzaj pod kątem BIEŻĄCEGO merge'a (stary log daje fałszywe BUILD_DONE).
5a. **Po KAŻDYM wykonanym kroku: `git push` i sprzątanie** (właściciel, 2026-11-08, wiążące): po zakończeniu tematu/integracji/deployu
   najpierw `refs/keep/<ID>-fc` + gałąź `*-wip/*`, `git push` dokumentacji, usunięcie worktree (`git worktree remove --force`),
   `node_modules`/`target`/`/tmp` tematu, sprawdzenie `df -h /` — DOPIERO POTEM start kolejnego tematu. Do 4 tematów naraz.
   Dla web wolne ≥ 4 GB przed startem (FC/Evaluator tworzą świeże worktree ~0,6–1 GB; przy 0 GB workflow pada).
   Integrując kod: sprawdź `git merge-base --is-ancestor <kod operatora> <SHA do integracji>` i `git diff --stat` (incydent 2026-11-08: merge FC z rodzicem `main` zamiast kodu operatora).
5. **Dysk jest wąskim gardłem**: sprzątaj worktree zakończonych tematów (po zapisaniu `refs/keep/<ID>-fc` i
   push gałęzi `*-wip/*`), nie startuj nowego tematu z kodem Rust przy < 8 GB wolnego, web przy < 4 GB.
6. **Dispatch zapisany i wypchnięty PRZED uruchomieniem Workflow**; kolejne rundy jako dopisek w
   `00-dispatch.md` z BAZĄ (SHA/gałąź FC). Raport końcowy: STATUS/DOMAIN/TEMAT/GOAL/ZMIANY-COMMIT/TESTY/
   BLOKADY/RUNDY/NASTĘPNY KROK/DEPLOY-PUSH.
7. **Rust: ZAWSZE co najmniej 4 operatorów równolegle** (właściciel, 2026-11-08: „wykorzystuj całe dostępne
   zasoby"), każdy na **HAIKU 5.5** (zasada 2). Gdy kolejka jest krótsza niż 4 — dopisz tematy z planu
   (`PLAN-PORT-RUST-TAURI-20261020.md` §0c, `REPIN-DELTA-5*.md`) i rozpisz dispatche; nie czekaj na zwolnienie
   „limitu 2 worktree" (to stara reguła). Dysk godzi się przez: worktree `--no-checkout` + `git sparse-checkout`
   (tylko `rust-port`, `dyspozycje`), zasoby weba przez `git show`, `CARGO_INCREMENTAL=0
   CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0`, `CARGO_TARGET_DIR` w worktree i jego usuwanie po
   każdej bramce, tematy dokumentacyjne (bez `cargo`) liczą się do czterech. Przy < 2 GB wolnego wstrzymaj
   NOWE starty, nie kończące się rundy.
8. **Komunikacja z właścicielem po polsku**, krótko, uczciwie: NIE_ZMIERZONO tam, gdzie nie zmierzono;
   żadnych zapewnień bez dowodu (SHA, liczby, MD5).

9. **TRYB AUTONOMICZNY (właściciel, 2026-11-25: „pracuj autonomicznie, a wszystkie tematy z tasków zakończysz”):** bez ponownego pytania prowadź kolejkę z TaskList (poza #56 „PÓŹNIEJ”) aż do końca. Po KAŻDYM zakończonym temacie: integracja po FC (i deploy na ROBOCZĄ, jeśli zmiana dotyka gra/src) → wpis w rejestrze → `git push` → sprzątanie dysku (worktree, `node_modules`, `/tmp`, `df -h /`) → DOPIERO POTEM start kolejnego tematu z kolejki, tak by działały 4 sloty (wolne sloty dopełniaj od razu, nie czekaj na heartbeat). Pytanie do właściciela tylko wg „ZASAD PYTAŃ ABC”; w tym czasie nie blokuj pracy — zapisz „CZEKA NA WŁAŚCICIELA” i rób dalej.

10. **PRIORYTET PRAC (właściciel, 2026-11-25: „w pierwszej kolejności powinieneś robić modyfikacje, naprawianie błędów, a nie testy”):** przy wyborze następnego tematu KOLEJNOŚĆ jest: (1) zmiany w grze i naprawy błędów gry (R-WEB-* z gra/src i gra/data, wdrażane jako FALE na ROBOCZĄ); (2) pomiary potrzebne do decyzji o grze; (3) dług testowy i higiena testów — DOPIERO gdy nie ma tematu z punktu 1 i 2 gotowego do startu bez decyzji właściciela. Nie zapełniaj wolnych slotów dla samego zapełnienia tematami testowymi; zamiast tego szukaj kandydatów błędów gry w raportach (kandydaci BŁĄD-GRY, regresje kierunkowe pomiarów, zgłoszenia właściciela) i zakładaj z nich tematy naprawcze (decyzje o grze → pytanie wg ZASAD ABC).

## Bariery krytyczne

- Każdy temat ma pełne ID, `GOAL`, kryteria końca, allowlistę i izolowany worktree.
- Obowiązuje obieg:
  `Operator GPT-5.6 Luna High → Evaluator GPT-5.6 Luna High → Final Control GPT-5.6 Luna High → integracja orkiestratora GPT-5.6 Luna Medium → READY_FOR_DEPLOY`.
- `FAIL`, techniczny `BLOCK`, `TIMEOUT`, `INFRA` i `ZWIS` wracają do Operatora,
  następnie do Evaluatora i Final Control, zawsze z tym samym ID. ABC pauzuje
  tylko temat wymagający decyzji właściciela.
- Właściciel komunikuje się wyłącznie w głównym czacie orkiestratora (C-043).
  Subagenci są kanałami technicznymi.
- Operator, Evaluator i Final Control nie integrują, nie deployują i nie pushują.
  Deploy/push wymaga osobnej autoryzacji po `READY_FOR_DEPLOY`.
- Nie zmieniaj `gra/` ani `gra/`-zależnych artefaktów przy paczce dokumentacyjnej.
  Przed zapisem sprawdź allowlistę, `git status`, diff i `git diff --check`.
- Pełna lista granic, których naruszenie oznacza natychmiastowy `FAIL` niezależnie
  od jakości reszty pracy (m.in. zakaz `npm run build`/`dev` w `gra/`, zakaz
  `git add -A`, zakaz aktualizacji `WERSJE.md` przed deployem, wymóg realnej
  weryfikacji w przeglądarce dla tematów wizualnych):
  [`R-PROC-AUTOBOT.md`](docs/decyzje/R-PROC-AUTOBOT.md) §9.
- Raport `PASS`, nazwa gałęzi, commit ani status w UI **nie są dowodem
  zakończenia** — dowodem jest faktyczny stan w `main` z zielonymi bramkami
  (§1b tamże).

## Minimalny kontrakt raportu

Każdy etap zapisuje w `dyspozycje/autobot/runs/<ID>/`:

```text
STATUS: PASS | PASS-WITH-NOTES | FAIL | BLOCK | TIMEOUT | INFRA | LIMIT-10-EXCEEDED | DECISION_REQUIRED | INTEGRATION_PENDING
DOMAIN: GAME | PROCESS | INFRA | INFORMATIONAL
TEMAT: <pełne ID>
GOAL: <cel końcowy>
ZMIANY/COMMIT: <allowlista, artefakt, SHA albo brak zmian>
TESTY: <dokładne wyniki albo powód pominięcia>
BLOKADY: <jawna lista albo brak>
RUNDY: <nr tej rundy>/<10 (1–5 Haiku, 6–10 Sonnet 5.6 medium); po limicie także liczba zużytych rund, ostatni werdykt i decyzja wymagana>
NASTĘPNY KROK: <kolejna bramka>
DEPLOY/PUSH: WYKONANO albo NIE WYKONANO
```

`READY_FOR_DEPLOY` może wystawić wyłącznie orkiestrator po Final Control i faktycznej
integracji. Historyczne routingi i snapshoty są tylko w
[`docs/archiwum-procesu/`](docs/archiwum-procesu/).
