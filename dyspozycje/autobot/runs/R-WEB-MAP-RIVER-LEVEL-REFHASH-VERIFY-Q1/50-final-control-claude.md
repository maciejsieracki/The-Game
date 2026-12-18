STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-LEVEL-REFHASH-VERIFY-Q1
GOAL: kandydat rzek a6b8974cf gotowy do integracji: odswiezone REF_HASHES + jednorazowy bieg dlugich bramek z surowymi logami.
ZMIANY/COMMIT: kandydat fc9b7c620; `git merge-base --is-ancestor a6b8974cf fc9b7c620` = TAK. Kod poza allowlista: BRAK (jedyny plik poza katalogiem runu: gra/tools/map-gen-hash-identity-test.cjs, 14 linii REF_HASHES; Ziemia 4 konfiguracje bez zmian). Reszta diffu = raporty + r1/pomiary/*.log (6 plikow).
OCENA ZARZUTOW (bez etykiet rol):
  Zarzut 1 (logi nie w repo): ODDALONY po obronie - 6 logow jest w fc9b7c620; hash-verify.log konczy sie HASH-IDENTITY: PASS / EXIT=0; liczby FAIL zgodne z raportem (BASE 6 linii FAIL, kandydat 6, PRE 0, grid 4).
  Zarzut 2 (nowe czerwone map-gen-regression nie zmierzone na bazie): ODDALONY po obronie - zmierzono: PRE b8e312917 EXIT=0 (poprawnosc generatora 0 naruszen), BASE a6b8974cf EXIT=1 (2 twarde naruszenia), te same FAIL co kandydat. Regresja pochodzi z zmiany gestosci rzek w a6b8974cf, nie z REF_HASHES (stale testu hash nie wplywaja na map-gen-regression). Poza zakresem tematu.
TESTY (wlasne, FC):
  - tsc --noEmit w gra/: EXIT 0.
  - map-gen-hash-identity-test.cjs (bez --capture) na fc9b7c620: 20/20 OK, HASH-IDENTITY: PASS, EXIT=0 (surowe wyjscie /tmp/fc/hash.log; pierwszy bieg przerwany limitem 570 s na 12/20, powtorzony nohup).
  - map-gen-regression, river-grid-coverage, world-detail-coast-river: NIE uruchamiane ponownie (10-30 min kazdy); zweryfikowano commitowane surowe logi: map-gen-regression kandydat EXIT=1 (6 linii FAIL, identyczne z BASE), river-grid-coverage 13 PASS/4 FAIL (znane), world-detail EXIT=1 (znany; badMain/badGaps=0), PRE EXIT=0. NIEZMIERZONE przeze mnie ponownie.
  - Poziom maksymalny: hash-identity obejmuje rzDuzo (max) we wszystkich wariantach; pozostale testy ustawiaja poziomy wewnetrznie (rivers=high w map-gen-regression).
BLOKADY: brak blokad dla tego tematu (REF_HASHES poprawne). OSTRZEZENIE: kandydat a6b8974cf wprowadza regresje map-gen-regression (seed=7 pangea 1/335 rzek bez ujscia; seed=123 wyspy 2 sieroty; 2 twarde naruszenia poprawnosci generatora), czerwone na BASE i niewystepujace na PRE. Integracja a6b8974cf do main wymaga decyzji orkiestratora/wlasciciela: akceptacja albo osobny temat naprawy.
RUNDY: 3/5 (operator, obrona, FC). Decyzja wymagana: TAK (akceptacja/naprawa regresji, jezyk gry: na jednej z map "Pangea" jedna rzeka konczy sie bez ujscia do morza, na jednej mapie wysp 2 hexy rzeki sa odciete od sieci).
NASTEPNY KROK: orkiestrator - integracja fc9b7c620 (tylko REF_HASHES + logi) po decyzji ws. regresji; READY_FOR_DEPLOY wystawia orkiestrator.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Regresja map-gen-regression pochodzi z a6b8974cf, nie z tego tematu; sugerowany osobny temat R-WEB-*.
- Logi *.log wymagaja git add -f (.gitignore).
