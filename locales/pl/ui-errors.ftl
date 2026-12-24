# Errors of the front-end controllers (R-CLAUDE-I18N-TEKSTY-UI-B-20261222): the Polish text is the `message`
# of the error in controller/*.ts (checked by controller/localizedError.test.mjs).

# src/controller/fieldPower.ts
err-field-power-fields = fieldPower: { $where } musi mieć dokładnie pola attack, defense, total.
err-field-power-finite = fieldPower: { $where } musi być skończoną liczbą, dostałem { $value }.
err-field-power-not-number = fieldPower: { $where } ma nieliczbowe pole.
err-field-power-not-object = fieldPower: odpowiedź mostu nie jest obiektem.
err-field-power-missing = fieldPower: odpowiedź mostu nie zawiera pola fieldPower (silnik bez GetFieldPower?).
err-field-power-units = fieldPower: pole fieldPower musi mieć dokładnie tablicę units.
err-field-power-count = fieldPower: żądano { $asked } { $askedNum ->
    [one] jednostkę
    [few] jednostki
    [many] jednostek
   *[other] jednostki
  }, silnik zwrócił { $got }.
err-field-power-entry = fieldPower: { $where } musi mieć dokładnie pola unitId i power.
err-field-power-unit-id = fieldPower: { $where }.unitId musi być nieujemną liczbą całkowitą.
err-field-power-order = fieldPower: { $where }.unitId={ $got }, oczekiwano { $expected } (kolejność żądania).
err-field-power-no-entry = fieldPower: brak wpisu dla jednostki { $id }.

# src/controller/foundFirstCity.ts
err-found-city-no-state = Brak stanu sesji.
err-found-city-has-city = Gracz ma już miasto.
err-found-city-no-plan = Sesja nie ma planu startu pierwszego miasta.
err-found-city-no-response-state = Rust zwrócił odpowiedź bez stanu po found_first_city; nie ponawiamy komendy.
err-found-city-generation = Odpowiedź found_first_city należy do innej generacji sesji; nie ponawiamy komendy.
err-found-city-frame = render_session po found_first_city zwrócił ramkę z innej generacji sesji.

# src/controller/saveLoad.ts
err-load-no-save = Brak zapisu do wczytania.
err-save-no-text = Rust zwrócił odpowiedź save_game bez tekstu zapisu; nic nie zapisano.
err-load-no-state = Rust zwrócił odpowiedź load_game bez stanu; nie ponawiamy komendy.
err-load-no-generation = Rust nie zwrócił sessionGeneration po load_game; nie ponawiamy komendy.
err-load-frame = render_session po load_game zwrócił ramkę z innej generacji sesji.
