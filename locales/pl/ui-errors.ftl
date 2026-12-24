# Errors of the front-end controllers (R-CLAUDE-I18N-TEKSTY-UI-B-20261222): the English text is the `message`
# of the error in controller/*.ts (a log text, not shown to the player; checked by controller/localizedError.test.mjs).

# src/controller/fieldPower.ts
err-field-power-fields = Siła pola: jednostka nr { $where } musi mieć dokładnie pola: atak, obrona, suma.
err-field-power-finite = Siła pola: wartość siły jednostki nr { $where } musi być skończoną liczbą, dostałem { $value }.
err-field-power-not-number = Siła pola: jednostka nr { $where } ma pole, które nie jest liczbą.
err-field-power-not-object = Siła pola: odpowiedź silnika nie jest obiektem.
err-field-power-missing = Siła pola: odpowiedź silnika nie zawiera danych o sile pola (starsza wersja silnika?).
err-field-power-units = Siła pola: dane muszą mieć dokładnie listę jednostek.
err-field-power-count = Siła pola: żądano { $asked } { $askedNum ->
    [one] jednostkę
    [few] jednostki
    [many] jednostek
   *[other] jednostki
  }, silnik zwrócił { $got }.
err-field-power-entry = Siła pola: jednostka nr { $where } musi mieć dokładnie pola: identyfikator jednostki i siła.
err-field-power-unit-id = Siła pola: jednostka nr { $where }: identyfikator jednostki musi być nieujemną liczbą całkowitą.
err-field-power-order = Siła pola: jednostka nr { $where }: identyfikator jednostki = { $got }, oczekiwano { $expected } (kolejność żądania).
err-field-power-no-entry = Siła pola: brak wpisu dla jednostki { $id }.

# src/controller/foundFirstCity.ts
err-found-city-no-state = Brak stanu sesji.
err-found-city-has-city = Gracz ma już miasto.
err-found-city-no-plan = Sesja nie ma planu startu pierwszego miasta.
err-found-city-no-response-state = Silnik zwrócił odpowiedź bez stanu po zakładaniu pierwszego miasta; nie ponawiamy polecenia.
err-found-city-generation = Odpowiedź na zakładanie pierwszego miasta należy do innej generacji sesji; nie ponawiamy polecenia.
err-found-city-frame = Podgląd po zakładaniu pierwszego miasta zwrócił ramkę z innej generacji sesji.

# src/controller/saveLoad.ts
err-load-no-save = Brak zapisu do wczytania.
err-save-no-text = Silnik zwrócił odpowiedź zapisu gry bez tekstu zapisu; nic nie zapisano.
err-load-no-state = Silnik zwrócił odpowiedź wczytania gry bez stanu; nie ponawiamy polecenia.
err-load-no-generation = Silnik nie zwrócił numeru generacji sesji po wczytaniu gry; nie ponawiamy polecenia.
err-load-frame = Podgląd po wczytaniu gry zwrócił ramkę z innej generacji sesji.
