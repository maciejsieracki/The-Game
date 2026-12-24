# 12-obrona-r1 — R-CLAUDE-D5-I18N-TEKSTY-TECHNICZNE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-TECHNICZNE-20261223
GOAL: uzupełnić K4 literalnie (propozycje A/B/C per klucz, status zgodny z faktem), poprawić liczbę kluczy i pokrycie skanu, odpowiedzieć na zarzuty Evaluatora r1 z dowodami; układ A/B/C zostawić właścicielowi.
RUNDA: 1/5 (Obrona)
BAZA: 44f23369770dac1cb9ca8117af900a492a8b5b06 (commit Operatora r1, claude-wip/d5-teksty-tech)
WORKTREE: /tmp/claude-0/s/978716030049/scratchpad/wt-teksty-tech (gałąź claude-wip/d5-teksty-tech)

## ODPOWIEDZI NA ZARZUTY EVALUATORA r1

**1. PRZYJMUJĘ — K4 bez pozycji per klucz.** Operator dał reguły dla rodzin R2, R3 i R7 zamiast wierszy. Naprawiono:
- Nowy plik `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-TECHNICZNE-20261223/10b-k4-tabela-r1.md` (commit 0f673b364): tabela klucz | plik:linia | PL A/B/C | EN A/B/C dla wszystkich 103 kluczy z `tt-gates/k4-keys.txt`. Oznaczenia „= A” / „= B” przy tekście identycznym.
- Wszystkie 29 kluczy wskazanych przez Evaluatora ma teraz własny wiersz: err-field-power-* (10 kluczy, `ui-errors.ftl:5–15`), k08d-handel-* (12 kluczy, `ui-city3.ftl:143–174`), k08e-karty-b-* (7 kluczy, `ui-city3.ftl:459–498`).
- Wiersze z odwołaniem „jak X” rozwinięto do pełnego tekstu. Przed rozwinięciem sprawdzono, że źródłowe PL i EN są identyczne (skrypt: `mismatches: []`).
- Kontrola: każdy z 103 kluczy ma wiersz (`missing rows: 0`), a placeholdery `{ $… }` z PL źródła występują w wierszach.
- `10-operator-r1.md:74` zmieniono na „K4: SPEŁNIONE po rundzie 1 (Obrona)”. Pozostałe wiersze tego pliku też zaktualizowano (patrz pkt 2).
- Odstępstwo od sugestii: tabelę umieszczono w pliku śledzonym `10b-k4-tabela-r1.md`, a nie w `10-operator-r1.md`. Ten drugi plik jest nieśledzony z założenia (zawiera SHA), więc nie wszedłby do commita. `10-operator-r1.md` odsyła do `10b`.

**2. PRZYJMUJĘ — liczba i pokrycie kluczy snake_case.** Porównanie `tt-gates/k4-scan.txt` z `k4-keys.txt` (`comm`): skan ma 112 unikalnych kluczy, lista 103, więc poza listą są 9 kluczy. Liczba 12 i zdanie „pl i en mają te same klucze i tokeny” były błędne. Klasyfikacja jest w drugiej tabeli `10b-k4-tabela-r1.md`:
- 8 kluczy ma trafienia tylko w EN, a ich teksty są w `locales/en/*.ftl`: `ihdhd-np-chce-handlowac` (ui-diplomacy.ftl:87, „e.g.”), `ihdhd-np-koniec-konfliktu` (:81, „e.g.”), `k04c-kultura-kazda-cywilizacja-ma-religie` (ui-city.ftl:288, „e.g.”), `k04c-porzadek-sz-i-prawo-sa` (:371, „Sz” to skrócona etykieta, EN bez nazwy), `k06b-garnizon-profil-focus-wagi-score` (ui-city2.ftl:274, „e.g.”, „score”), `k08e-karty-b-sz-i-prawo-sa` (ui-city3.ftl:468, jak :371), `k08e-magazyn-auto-wyl-bez-auto` (ui-city3.ftl:542, „end-of-turn”), `kus-wyl-to-miasto-dziedziczy` (ui-city.ftl:83, „e.g.”). Wszystkie to fałszywe trafienia z uzasadnieniem w tabeli.
- 1 klucz, `kcs-zdrowie-dodaje-do-wzrost` (ui-city.ftl:112), trafia skan w pl i en przez „p.p” (punkty procentowe). Fałszywe trafienie, już wymienione przez Operatora.
- Korekta w `10-operator-r1.md`: :82 (wynik skanu), :203 (liczba rodzin i kluczy) i :205 (pełne brzmienia per klucz). Podsumowanie: 112 = 102 kluczy z propozycjami A/B/C + 10 fałszywych trafień (w tym `spr-postep-prog-hint`, bez nazwy z kodu w widocznym tekście).

**3. DO DECYZJI CZŁOWIEKA — układ A/B/C.** Potwierdzam zarzut, że definicji nie ma w repo. Sprawdzenie w commicie 0b8cac86d: słowo „ABC” w repo oznacza format pytań do właściciela (`.cursor/rules/abc-pelna-forma.mdc:9`: „warianty A/B/C, co najmniej dwa za i dwa przeciw oraz rekomendację”; `.claude/skills/civ-autobot/SKILL.md:135–148`). Nie oznacza zestawu wariantów brzmienia tekstów. Robocza definicja z Operatora (`10-operator-r1.md:86–90`) pozostaje tylko propozycją. Dlatego nie rozstrzygam tego sam. Pytanie do właściciela powinno iść przez główny czat orkiestratora (CLAUDE.md, C-043) w pełnej formie ABC, czyli z opcjami za/przeciw i rekomendacją. Ma ono dotyczyć: czy przyjąć definicję A/B/C i które wariantów użyć dla każdego klucza. Do tego czasu locales pozostają bez zmian.

## ZMIANY I COMMIT

- Commit **0f673b364c11e175d757724e5a8242233155b038** (rodzic 44f23369770dac1cb9ca8117af900a492a8b5b06), gałąź claude-wip/d5-teksty-tech, wiadomość po polsku.
- Allowlista: wyłącznie `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-TECHNICZNE-20261223/10b-k4-tabela-r1.md` (nowy, 144 linie). `git add` po nazwie pliku, bez `add -A`.
- `10-operator-r1.md` (nieśledzony, zgodnie z konwencją) zmieniono w pięciu wierszach: :74, :82, :203, :205, :210. Nie wchodzi do commita.
- Bez zmian: locales/, src/, src-tauri/, gra/, WERSJE.md, parity-v2, workflow. Kod i testy z 44f233697 pozostają takie same.
- Attribution: trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zamiast `Claude <noreply@anthropic.com>` z dispatchu. Powód: nagłówek systemowy o atrybucji ma pierwszeństwo przed treścią dispatchu, a dispatch nie jest instrukcją użytkownika. Ta sama decyzja, co w Operatorze r1.

## TESTY

- Bramki techniczne nie były uruchamiane ponownie, bo commit 0f673b364 zmienia tylko plik dokumentacyjny w `runs/`. Kod, testy i locales są identyczne jak w 44f233697, a wyniki Operatora r1 i Evaluatora r1 dotyczą tego samego kodu (typecheck, check, test:i18n, harness:i18n, harness:newgame, node --test 291/291, git diff --check).
- `git diff --cached --check` przed commitem: OK.
- Skrypty kontrolne (w tt-gates, poza repo): pokrycie 103/103 kluczy, placeholdery, identyczność źródeł przy rozwijaniu odwołań „jak X”.
- Cargo: nie uruchamiano (żadna bramka tematu go nie wymaga). Nie było czego czyścić.

## BLOKADY

- Pkt 3: układ A/B/C wymaga decyzji właściciela (patrz wyżej). Nie blokuje zamknięcia zarzutów 1 i 2.
- K5 (przebieg CI na gałęzi): NIE WYKONANO, po pushu przez dział.
- Brak blokad technicznych.

## UWAGI POZA ZAKRESEM K4 (bez zmian w locales)

1. Literówka w źródle: `k04c-kultura-brak-danych-silnika-hak` (locales/pl/ui-city.ftl:334) ma „parametów”. Poprawna forma to „parametrów”. Tabela proponuje ją w A/B/C. Poprawka wymaga osobnej decyzji, bo klucz nie jest na allowliście tematu.
2. Rozbity tekst: `kcs-odejmij-korupcje-dzis-staly` (ui-city.ftl:207) ma otwarty nawias, a `kcs-docelowo-dystans-miasta-cap` (ui-city.ftl:208) zamyka go, bez otwarcia. Tekst jest w dwóch kluczach. Ten sam problem jest w `k08d-handel-odejmij-korupcje-dzis-staly` i `k08d-handel-docelowo-dystans-miasta-cap` (ui-city3.ftl:160–161). Scalenie to decyzja właściciela.

## RUNDY

Obrona w rundzie 1/5. Poprzedni werdykt Evaluatora: FAIL (K4, pkt 1–2). Po tej odpowiedzi K4 i liczba kluczy są spójne z danymi.

## NASTĘPNY KROK

Evaluator r2 (ten sam ID, runda 2/5) weryfikuje commit 0f673b364 i tabelę. Potem Final Control. Pytanie o układ A/B/C idzie osobno do właściciela przez główny czat orkiestratora. Integracja po poz. 27 dopiero po PASS.

DEPLOY/PUSH: NIE WYKONANO
