STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-INTEG-LAKES-ON-RIVERS-FALA992-Q1
GOAL: niezalezny werdykt dla kandydata integracji 27774e07c09dc8b816493bf99cbde7623ffb575d (baza 118dbc683)
ZMIANY/COMMIT: kandydat 27774e07c potomkiem 118dbc683 (merge-base --is-ancestor OK); diff 30 plikow, +1601/-76; kod gry = pliki kandydata LAKES5 + runs/** + map-gen-hash-identity-test; obrona zmienila tylko gra/tools/map-lakes-end-test.cjs (BASE_RIVER 3287/497/f43965fd).
TESTY (wlasne uruchomienie na 27774e07c, surowe wyniki):
 tsc --noEmit exit 0 | logic 213/213 | tech-tree 20/0 | research ALL GREEN | unit-replace 21/21 | combat OK
 map-lakes-no-ships 40/0 | naval-water-access-gate 40/0 | water-access-port-vs-mill ALL PASS | map-lakes-end 25/0 (exit 0) | freshwater-access 37/0
 river-sea-buffer 9/0 | fishing-boats-666 26/0 | trade-sea-bonus-requires-port 30/0 | barbarians 213/0 | map-field-battle 24/0
 map-gen-hash-identity PASS (20 OK, exit 0)
 world-density: 30 pass / 1 fail (rzeki sum low=1066 med=1324 high=1341); main 118dbc683 zmierzone osobno: identycznie 30/1, te same liczby -> znana czerwien, nie regresja
 vite build --outDir poza repo: exit 0
 Zarzut 1 (map-lakes-end czerwony przez stala BASE_RIVER): PRZYJETY i naprawiony; test zielony 25/0; rzeki main = rzeki kandydata (jeziora nie zmieniaja rzek). Test nie jest oslabiony (zmieniona tylko stala bazowa zgodna z pomiarem main).
 Zarzut 2 (naval-water-access-gate nie lapie mutacji isOpenSeaHex): uwaga nieblokujaca; siatka behawioralna = map-lakes-no-ships (40/0). Zgoda z odpowiedzia obrony.
BLOKADY: brak
RUNDY: FC 1/5
NASTEPNY KROK: integracja orkiestratora (READY_FOR_DEPLOY wystawia orkiestrator); deploy tylko za zgoda wlasciciela na fale mapowa.
UWAGI-DLA-ORKIESTRATORA: hash-identity-test i map-lakes-end-test trwaja >280 s (uzywac nohup/dlugiego timeoutu); tabela hash-identity-diff.md pochodzi od Operatora (nie weryfikowalem heks-po-heksie, wzorce potwierdzone testem).
DEPLOY/PUSH: NIE WYKONANO
