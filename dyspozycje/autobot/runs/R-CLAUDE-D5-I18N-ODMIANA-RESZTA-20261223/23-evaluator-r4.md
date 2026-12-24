STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223
GOAL: Wszystkie pozycje z listy pokazują po polsku poprawną formę dla każdej liczby, a liczba na ekranie wygląda dokładnie tak jak dotąd.
RUNDA: 4/5 (ocena Evaluatora r4; oceniany commit c02e91e5396fce44775fa3f91d872d51912c010d; punkt startu dfbb94204; baza 405177390124736a008977205162a0d75717f170)

ZMIANY/COMMIT (ocena; bez zmian w kodzie, bez commitów, bez pusha):
  Zakres: git diff 405177390 → c02e91e53: 75 plików, +3627/−180. Runda 4 (dfbb94204 → c02e91e53): 17 plików, +359/−93.
  Przeczytane w całości: cały diff src/ rundy 4 (k03-cards, k04c-wyzywienie, k04d-zycie, k08e-karty-a, k08e-magazyn, pluralCountSelector.ts – nowy plik), wszystkie locales/{pl,en} rundy 4, hunki i18n-web-divergence.json rundy 4, tools/i18n-plural-odmiana-formatery.test.mjs (nowy, cały).
  Przeczytane fragmentami (nagłówki, struktura, wiersze czterech kluczy osób, testy K1/K3/K4 po nazwach): tools/i18n-plural-odmiana.test.mjs, tools/i18n-plural-call.test.mjs.
  Allowlista: zgodna z dispatchem i dopiskami D4 (locales, src/ui/cityPanel, pluralCountSelector.ts, hud.ts, main.ts, testy, i18n-web-divergence.json, raport). Brak zmian w gra/, Rust, workflow, tools/i18n-parity.exceptions.json, tools/repin-*.json, expected-newgame-diffs.json (w rundzie 4).
  Commit c02e91e53: autor „Claude <noreply@anthropic.com>”, trailery „Co-Authored-By: Claude Haiku 5.5” i „Claude-Session” (zob. zarzut 3).

OCENA KRYTERIÓW (dispatch K1–K8, dopiski D1–D5, punkty W1–W5 rundy 4):
  W1 — ZROBIONE, zgodnie z zapisem. ui/pluralCountSelector.ts:12 zwraca n tylko dla napisu równego String(n), inaczej napis. Cztery wywołania: k04c-wyzywienie.ts:66, k04d-zycie.ts:140, k08e-karty-a.ts:168, k08e-magazyn.ts:124 i :387. Klucze osób w pl: *[other] = „osób” (ui-city.ftl, ui-city3.ftl, tools/i18n-web-divergence.json). Zwykła liczba zachowuje formę z liczby (2 → osoby, 22 → osoby, 5 → osób, 1 → osoba).
  W2 — ZROBIONE jako przywrócenie do bazy (dopuszczone przez dispatch). git diff 405177390 → HEAD dla kcs-gainslots-obywatela-t-gainpeop i k08e-magazyn-gainslots-obywatela-t-gainpeop w pl i en: brak różnic; wywołania k03-cards.ts:88 i k08e-magazyn.ts:70 jak w bazie; wpisy kind:"plural" usunięte. Uzasadnienie merytoryczne przyjęte: fmtDecPl zawsze daje przecinek dziesiętny, więc właściwa forma to dopełniacz l.poj. („obywatela/t”) dla każdej wartości, czyli tekst bazy. Odstępstwo od „55 pozycji” opisane w raporcie operatora; w K1 są 53 klucze.
  W3 — ZROBIONE (sprawdzone i pokryte testami), z drobnym zarzutem 6. session-map-summary: count = t('session-map-count-missing') przy braku tileCount (main.ts:358–362), selektor NaN → *[other] = baza. hd-manpower: recruitCount jest zawsze liczbą ≥ 0 (hud.ts:1523), więc NaN nieosiągalne. edpl-glod: gałąź tylko przy zywnoscKarencjaZaTur > 0 (empireDetailPanel.ts:4144), NaN nieosiągalne.
  W4 — CZĘŚCIOWO. 54 z 55 wierszy tabeli operatora zgadzają się z kodem (napis i selektor to ta sama wartość liczbowa; sprawdziłem wszystkie 55 wywołań Num w src/ przez grep). Pozycja 47 (hd-podsumowanie-summary-surowcow, hud.ts:1230) nie jest zamknięta – zarzut 1.
  W5 — ZROBIONE. Test formatery (tools/i18n-plural-odmiana-formatery.test.mjs) używa prawdziwych formaterów z src/ (formatManpowerK, formatManpowerCompact), oczekiwania wpisane ręcznie (1, 2, 5, 22, 999, 1000, 1234, 1532, 12003, 1500000). K2 pilnuje kształtu w src/. Mutacja potwierdzona (patrz TESTY).
  K1 — ZALICZONE dla 53 kluczy: PL_SAMPLES = 0, 1, 2, 5, 12, 21, 22, 25 i 1.5 (1.5 pomijane tylko dla czterech kluczy osób, fraction: false), oczekiwania ręczne, prawdziwy @fluent/bundle na locales/pl.
  K2 — ZALICZONE (strażnik działa, mutacja czerwieni).
  K3 — ZALICZONE: zapis liczby nie zmieniony (k04c/k04d/k08e wywołania przekazują String(formatera) jak w bazie; pomocnik zmienia tylko argument selektora).
  K4 — ZALICZONE (test en 1/2 dla 53 kluczy zielony, RC 0).
  K5 — ZALICZONE: harness:newgame zielony (zob. TESTY); repin-ui2c: 15 różnic, zgodne z raportem.
  K6 — NIE RAPORTOWANE przez operatora; mój przegląd: zarzut 5 (uzupełnić wiersz w raporcie). Wynik nie blokuje.
  K7 / D3 — ZALICZONE na podstawie zrzutów z Obrony r3 (trzy różne miejsca interfejsu, przed i po); raport operatora r4 twierdzi, że ich nie ma – zarzut 2 (błąd w raporcie, nie w kodzie).
  K8 — NIE WYKONANO (po pushu przez dział), zgodnie z D5. Nie jest zarzutem.
  D1 — ZALICZONE (wpisy plural w i18n-web-divergence.json, nakładka rozwija do webValue).
  D2 — ZALICZONE (bramką jest harness:newgame, 0 nieoczekiwanych).
  D3 — ZALICZONE przez trzy zrzuty z r3 (zob. K7 i zarzut 2).
  D4 — ZALICZONE (allowlista zgodna).
  D5 — CZĘŚCIOWO: nowy commit c02e91e53 niesie trailer z nazwą modelu, D5 wymaga bez nazwy modelu – zarzut 3 (decyzja orkiestratora).

TESTY (świeży worktree na c02e91e53 w /tmp/claude-0/s/978716030049/scratchpad/eval--ODMIANA-RESZTA-20261223-r4; npm ci w src-tauri/frontend-v2 RC 0; logi w /tmp/claude-0/s/978716030049/scratchpad/eval-r4-logs/):
  - node --test wszystkich 47 plików *.test.mjs (find src tools, przepis z frontend-v2.yml): 370 testów, 370 pass, 0 fail, RC 0. Zgodne z raportem operatora.
  - npm run check: RC 0.
  - npm run test:i18n: RC 0.
  - npm run harness:i18n: RC 0.
  - npm run typecheck:harness: RC 0.
  - npm run harness:i18n:mutate: RC 0.
  - npm run typecheck: RC 0.
  - npm run harness:newgame (Chromium z /opt/pw-browsers, Playwright z /opt/node-tools): RC 0; oczekiwane=139 (ODMIANA_LICZEBNIKA=12), known_bug=6, nieoczekiwane=0, nieaktualne=0.
  - repin-ui2c z web pin 9b019a7d (--web-dir): różnic=15, PIX odmiany: panel-praca@1280x720, panel-praca@360x640, panel-armia@1280x720 (zgodne z raportem), RC 1 (exit = różnice > 0, jak na bazie).
  - Mutacja K2: cofnięcie pluralCountSelector w jednej linii k04c-wyzywienie.ts:66 (osobRazem → w.ludnoscAbsolutna). node --test tools/i18n-plural-call.test.mjs tools/i18n-plural-odmiana-formatery.test.mjs → RC 1, czerwone: „K2” i „K2 mutacja (W1/W5)”. Plik przywrócony z kopii; git diff pusty.
  - git diff --check (dfbb94204 → HEAD oraz 405177390 → HEAD): czysto.
  - Nie uruchomiono przeze mnie: harness:mapa-duza, repin-ui3b/ui3c/ui3d (wyniki 37/40/0 z raportu operatora, niepotwierdzone), K8 (CI).
  - Cargo: nie dotyczy (brak zmian w Rust), CARGO_TARGET_DIR nie powstał.

ZARZUTY (numerowane; kolejność wg wagi):
  1. [W4, poz. 47, ważne] src-tauri/frontend-v2/src/ui/hud.ts:1230 — `summaryNum: Number(summary)` przy `summary = s.surowceSummary` (hud.ts:1228). Producent weba (gra/src/main.ts:18770, pin 405177390) daje wyłącznie „${ok}/${total}” albo „—”; Number takiego napisu zawsze daje NaN, więc wynik to *[other] = „surowców magazynowanych”, identyczny z bazą. Nie ma regresji widocznej dla użytkownika, ale wada wzorca W4 (napis ≠ String(liczby sterującej)) nie jest zamknięta. Raport operatora (22-operator-r4.md, sekcja POZOSTAŁOŚĆ) podaje blokadę „zmiana wymaga manifestu PORT-D, poza zakresem” i przykład „03” – oba błędne: tools/repin-ui3-manifest.json (wpis PORT-D src/ui/hud.ts, ok. wiersz 6092) jest w allowliscie jako wpis wynikły z tych zmian, a „03” nie jest osiągalne. Oczekiwana poprawka: `summaryNum: pluralCountSelector(Number(summary), summary)` (dla „x/y” i „—” daje napis → *[other], czyli ten sam tekst) z importem pomocnika, plus aktualizacja wpisu PORT-D w tools/repin-ui3-manifest.json i zielony verify-repin-ui3-copies; następnie poprawić wiersz 47 i sekcję POZOSTAŁOŚĆ w raporcie. Alternatywa (tylko jeśli orkiestrator uzna za niewartą zmiany): jawny wpis w raporcie, że pozycja jest zgodna z bazą z powodu nieosiągalności liczby.
  2. [raport, K7/D3, ważne dla zamknięcia] 22-operator-r4.md, sekcja BLOKADY 1 i wiersz K7 w „WYNIKI”: raport twierdzi, że trzeciego zrzutu nie ma i zostały dwa ekrany. To nieprawda. Zrzuty kreatora z Obrony r3 istnieją (sprawdzone ls): PO (port, a9121eb66): /tmp/claude-0/s/978716030049/scratchpad/k7c/png/k3-cyw-profil-rozwiniety-port-1280x720.png oraz …/k7c/png/k3-cyw-profil-rozwiniety-port-360x640.png; PRZED (web, pin 86d510c66): …/k7c/png/k3-cyw-profil-rozwiniety-web-1280x720.png oraz …-web-360x640.png; PRZED (baza 405177390): …/k7c/png-base/k3-cyw-profil-rozwiniety-port-1280x720.png oraz …-port-360x640.png. Ekran zawiera ng-matrix-note („93 wskaźniki”, forma few), którego W1/W2 nie dotykają. Oczekiwana poprawka: Obrona r4 koryguje raport – K7/D3 zamknięte trzema miejscami (armia, praca, kreator) z pełnymi ścieżkami powyżej, usuwa „NIE wykonano” i blokadę 1 w tej części.
  3. [atrybucja, decyzja orkiestratora, nie zarzut kodu] commit c02e91e53 niesie „Co-Authored-By: Claude Haiku 5.5” i „Claude-Session”. D5 (dopisek działu, runda 3 i 4) wymaga: „nowe commity bez nazwy modelu”. Raport 22 cytuje D5 jako wymóg trailera „Claude <noreply@anthropic.com>”, co nie jest tym, co D5 mówi. Konflikt z przypomnieniem atrybucji sesji – zarzut z r3 (19-evaluator-r3.md, zarzut 2) nadal nierozstrzygnięty. Nie przepisywać historii w tej rundzie; orkiestrator decyduje, czy kolejny commit ma wariant bez nazwy modelu.
  4. [nit, latent] src-tauri/frontend-v2/src/ui/pluralCountSelector.ts:12 — `shown === String(n) ? n : shown` przekazuje do Fluent ułamek (np. 1.5 dla n < 1000, bo formatManpowerK zwraca String(n)), a wtedy kategoria pl to other i cztery klucze osób dają „osób” zamiast poprawnego „osoby” z bazy. Obecnie nieosiągalne: cityLudnoscAbsolutna = clampLudki(liczba całkowita) × ludekNaLudka (gra/data/epoka-ludnosc-manpower.json, same całkowite 10000…4800000), więc argument nigdy nie jest ułamkiem. Oczekiwana poprawka (opcjonalna): dla nie-całkowitego n zwracać napis (wtedy *[other] nadal daje „osób” – więc właściwie potrzebny drugi wariant klucza albo zostawienie bazy), albo zapisać w raporcie prawdziwe założenie („argument jest zawsze całkowity, bo …”) zamiast „formatery zwracają całkowite lub skrót”. Test fraction: false opiera się na tym założeniu.
  5. [nit, raport] 22-operator-r4.md: brak wyniku K6 (przegląd locales/pl grepem „{ $x } litera”). Mój grep po locales/pl nie pokazuje nowych błędnych form liczebnikowych; trafienia to etykiety tekstowe (np. ui-city.ftl:190 „Σ { $daninaLblGen } pól”), jak w r3. Oczekiwana poprawka: dopisać wynik K6 do raportu (lista pozostałych = 0 z powodem).
  6. [nit, kod i test] src/ui/hud.ts:1527 — `recruitCountNum: recruitCount ?? Number.NaN` jest martwym kodem, bo recruitCount (hud.ts:1523) jest zawsze liczbą; test W3 w i18n-plural-odmiana-formatery.test.mjs podaje argumenty ręcznie, nie przez hud.ts. Test session-map-summary też podaje argumenty ręcznie, nie przez main.ts:358. Oczekiwana poprawka: usunąć `?? Number.NaN` albo zostawić z komentarzem; opcjonalnie test wołający prawdziwe wyrażenie z hud.ts / main.ts.

BLOKADY:
  1. Brak blokady technicznej. Gates zielone (zob. TESTY), w tym harness:newgame.
  2. Zarzut 1 (W4 poz. 47) to wada w zakresie tematu, do zamknięcia w Obronie r4 (albo jawne uzasadnienie w raporcie).
  3. K8 (CI na gałęzi): NIE WYKONANO, po pushu przez dział (D5).

RUNDY: 4/5 (ocena r4 wykonana; zostaje 1 runda; po Obronie r4 jeszcze Evaluator r4-bis lub Final Control z tym samym ID, zgodnie z obiegiem).
NASTĘPNY KROK: Obrona r4 (zarzut 1 i 2 obowiązkowo; 4–6 zalecane; 3 do rozstrzygnięcia orkiestratora). Potem Final Control. Operator, Evaluator i Final Control nie integrują i nie pushują.
DEPLOY/PUSH: NIE WYKONANO
