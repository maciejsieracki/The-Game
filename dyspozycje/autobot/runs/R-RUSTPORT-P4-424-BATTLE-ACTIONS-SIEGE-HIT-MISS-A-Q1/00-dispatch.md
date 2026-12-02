# #424 · Część A · Autentyczne pudło i kontrolne trafienie

TEMAT: R-RUSTPORT-P4-424-BATTLE-ACTIONS-SIEGE-HIT-MISS-A-Q1
RUNDA: 1/5
DATA: 2026-12-02
DOMAIN: GAME
ŚCIEŻKA: B (odrębne role Codex)
MODEL + EFFORT per rola: Operator, Evaluator, Final Control gpt-5.6-luna high jak w bezpośrednio poprzedzającym dispatchu Codex kolejki Rust.

## WYZWALACZ

Kolejka GOAL priorytetyzuje gotowe zadania 3D. Rozpoznania #418 i #423 wykazały działający producent DTO I5b i brak dowodu autentycznego zdarzenia pudła. Raport #423 `03000f6e73c39da6e8e34660f614f65cc7afd3b1` kwalifikuje #424 A. Wolny slot po #420 A potwierdzony na dc287e5411a1547a474e63bb9e00416fd304275d.

## GOAL

Odtworzyć autentyczne pudło i kontrolne trafienie w przypiętej logice web i produkcyjnej sesji Rust oraz wskazać najmniejszą potwierdzoną różnicę producenta strumienia.

## KRYTERIA KOŃCA — PRAWDA/FAŁSZ

Na przypiętym `07d2fbd72f758705f8e1d59cc4968027ffbafe75` uzyskać autentyczny rozstrzygający rzut poniżej i co najmniej równy `hitPct`. Do odczytu Rust użyć rzeczywistego producenta sesji lub mostu, z odpowiadającymi faktami wejścia i deterministycznym RNG. Dla każdej próby powiązać strzelca, żywy cel, rzut, `Shot`, czas rzeczywistego rozstrzygnięcia i obecność lub brak `Damage`. Udowodnić, że próba przebiegła przez rozstrzygnięcie zamiast zakończyć się przed nim, oraz nie pomylić obcego obrażenia z wybranym pociskiem. Powtórzenie i odczyt zakresu na dokładnych SHA. Podeprzeć wnioski logiem porównania i wypisać tylko ustalone różnice. Naprawę produktu lub konsumenta kwalifikuje osobna część zgodnie z wynikiem.

## ALLOWLISTA — nic poza tym

`dyspozycje/autobot/runs/R-RUSTPORT-P4-424-BATTLE-ACTIONS-SIEGE-HIT-MISS-A-Q1/**` na raporty i odtwarzalne dowody. Pomocnicza sonda poza repo lub w katalogu dowodów. Przypięty web, silnik, klient, renderer, locki, workflow i środowisko produkcyjne pozostają poza allowlistą.

## IZOLACJA

Oddzielny worktree `run-424-a-20261202` od `rust-port/parity-v2` `dc287e5411a1547a474e63bb9e00416fd304275d`. Jedna osoba pisze w danym worktree. Przed Cargo skontrolować jedyny slot i próg dysku właściwy crate. Operator, Evaluator i Final Control pracują sekwencyjnie w temacie.

## REGUŁA PRZECIW SAMOOSZUKIWANIU

Gotowe DTO lub zniknięcie etykiety, brak `Damage` przed rozstrzygnięciem i no-op `_singleBlow` nie dowodzą pudła. Wynik wymaga prawdziwej formuły, zakończenia konkretnego pocisku i dodatniej kontroli trafienia.

## PROCEDURA NAPRAWCZA PRZY FAIL

Evaluator opisuje numerowane braki z konkretnym dowodem. Obrona odpowiada na nie na tym samym ID. Final Control kwalifikuje dalszy krok albo kolejną rundę przy udokumentowanym braku. Maksymalnie pięć rund. Niedostępne środowisko zapisać osobno wraz z poleceniem i wynikiem.

## GRANICE

Tylko pomiar parytetu portu. Zakres #420 dotyczy osi czasu i nie otwiera ponownie implementacji renderera. Zakres #422/Z1 i #410 pozostaje oddzielny.

## OBIEG

Operator → Evaluator → warunkowa Obrona → niezależny Final Control → odczyt raportów na gałęzi roboczej. P11 wymaga osobnej zgody.
