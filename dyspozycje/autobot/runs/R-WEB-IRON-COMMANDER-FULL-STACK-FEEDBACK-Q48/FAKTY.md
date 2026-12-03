# FAKTY — R-WEB-IRON-COMMANDER-FULL-STACK-FEEDBACK-Q48 (generał w stolicy przy pełnym stosie jednostek)

Źródła (jedyne): raporty R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1 (Q1) i R-WEB-IRON-COMMANDER-BIRTH-SIDE-Q2 (Q2) w katalogu dyspozycje/autobot/runs na gałęzi dispatchów; pomiary w żywej grze (Chromium, epoka Żelaza, Praca 100). Wszystkie liczby to pomiary z żywej gry na wersji po FALI 952.

## Zgłoszenie właściciela (stan faktyczny)
Właściciel zgłosił, że w epoce Żelaza nie da się zwerbować drugiego generała. W żywej grze tego przypadku NIE odtworzono: przy normalnym stosie zakup 2. i 3. generała przechodzi (limit w Żelazie to 3 generałów żywych lub zamówionych), także po zapisie i wczytaniu; czwarty jest odrzucany.

## Jedyne zmierzone obejście: pełny stos jednostek na polu stolicy
- Limit jednostek na jednym polu (stosie) to 500. Generał rodzi się na polu stolicy, a zakup generała jest możliwy tylko w stolicy.
- Gdy stos w stolicy ma już 500 jednostek PRZED zakupem: zakup jest odrzucany z komunikatem „Armia nie może mieć więcej niż 500 jednostek”.
- Gdy stos ma miejsce w chwili zakupu, ale zapełni się przed narodzinami (zmierzono przy stosie około 499–500 po zakupie): zakup jest PRZYJĘTY (opłata pobrana), ale generał nie rodzi się przez co najmniej 4 tury i gracz nie dostaje żadnego komunikatu o czekaniu. Według komentarza w kodzie (temat R-WEB-ARMY-STACK-LIMIT-Q1) wstrzymanie narodzin przy pełnym stosie jest zamierzone.
- Przycisk „Rekrutuj” pozostaje aktywny także wtedy, gdy zakup zostanie odrzucony.
- Moment narodzin generała po zakupie: 1–2 tury po zakupie (niedeterminizm w zakresie tury 2–3).

## Czego nie zmierzono
- Jak często stos 500 jednostek na polu stolicy zdarza się w typowej partii.
- Wygląd i odczucie w grze (zrzuty obejrzane tylko częściowo: 2 z 15).
- Oblężenie stolicy z realnym oblegającym; blokada końca tury po narodzinach jednostki w stolicy (komunikat „Konnica — osobno, wróciła na …”); poziom maksymalny ustawień.

## Trzy możliwe kierunki (różnią się SKUTKIEM dla gracza)
**A — pokazać komunikat i stan przycisku:** gdy stos w stolicy jest pełny lub zapełnia się, przycisk „Rekrutuj” pokazuje przyczynę, a po zakupie gracz widzi komunikat, że generał czeka na wolne miejsce w stolicy. Narodziny zostają wstrzymane do zwolnienia miejsca.
**B — nie pozwalać na zakup, gdy w stolicy nie będzie miejsca:** zakup odrzucany z jasnym komunikatem od razu, bez pobrania opłaty i bez czekania; zakup możliwy dopiero po zwolnieniu miejsca.
**C — generał rodzi się na sąsiednim wolnym polu obok stolicy, gdy stos jest pełny:** zmiana zasady narodzin; generał nie czeka, ale pojawia się poza stolicą.
