# 14 — Obrona r1, korekta zarzutów 2 i 10 (Operator, wywołanie 2)

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D6-STAN-ROZGRYWKA-20261223
GOAL: zarzuty 2 i 10 zamknięte w `13-plan-zbiorczy.md` z dowodem; plik 13 jest jedynym źródłem kolejności i decyzji.

## Odpowiedzi

**Zarzut 2 (G3 i repin): PRZYJMUJĘ.**
- Dowód: `git show 31fb0ac5:dyspozycje/rust-port/REJESTR-RUST.md:4196` to G3 w sekcji „ECHO G — DATA-ID”: „wektory webowe bez regeneracji — warstwa tłumacząca nazwa PL→id w harnessie testów”. Tekst dotyczy tłumaczenia nazw, nie repinu danych.
- Repin do `07d2fbd72` ma precedens w repo: `bac05bbd` (DATA-REPIN-BUDYNKI-B, „pin 07d2fbd72”), który dodał też `gen-budynki-b-vectors.mjs`. Regeneracja wektorów przy repinie jest więc praktykowana, a nie decyzją właściciela.
- Zmiany w 13: DEC-6 usunięta z §3 (linia 104); 16a, 16b, 17a, 17b, 19g odblokowane (§2b linie 69–70, §2c linie 93–100); wiersz G3 w §5 (linia 134) poprawiony.
- Zastrzeżenia: 16a musi odnowić hash `dataFnv.units` w `tests/p6_1d_civ_bonuses.rs:161` (wpisano w zakres 16a). Jeśli właściciel czyta „bez regeneracji” jako zasadę ogólną, obejmuje też 17b i wtedy wraca jako DEC.

**Zarzut 10 (kolizja numerów): PRZYJMUJĘ.**
- Decyzje zapisane jako DEC-1…DEC-9 (bez DEC-6); w §3 dziewięć wierszy `| DEC-n |`.
- Działy zapisane jako „dział Dn” (10 wystąpień, linie 45, 46, 48, 71, 73, 74, 123–127). Legenda działów w nagłówku, linia 7.
- Przepisane zależności w §2a, §2b, §2c i §4 (np. linie 45, 49, 57, 66, 97, 123).
- Kontrola: `grep -n '\bD[1-9]\b'` na 13 zwraca tylko legendę (linia 7), nagłówek i odwołanie do „D7” w uwadze (linia 104). Żadne odwołanie do decyzji nie zostało „goła Dn”.

**Znalezisko poza zarzutami:** widoczność gracza (B4-E, 10a §3 pkt 5) odsyła do „D7”, a DEC-7 dotyczy EKON-A. Odsyłacz był błędny. W 13 oznaczono to jako „bez DEC”, do decyzji orkiestratora (linie 49, 104).

## Zakres poza korektą (NIE_POPRAWIANO)
- 10a–10c i 12 nadal zawierają stare „D6/D7/D8 w 13” (np. 10c:111, 10b:133, 10b:140, 12:32–34). Są historyczne i nie należały do zarzutów 2 i 10. Legenda w 13 (linia 7) to wyjaśnia.

## Dowody i testy
- Cargo: NIE URUCHAMIANO. Temat tylko do odczytu, a zmiany są w dokumentach.
- `git diff --check`: czysto (rc=0).
- Zakres diffu: tylko katalog runu (`13-plan-zbiorczy.md`, nowy `14-obrona-r1.md`).
- Kopia sprzed zmian: `/tmp/claude-0/s/681008379446/scratchpad/13-backup-pre-r1.md`.
- NIE_ZMIERZONO: testy silnika, bieg aplikacji, odnowienie hasha w 16a (poza tym tematem).

ZMIANY/COMMIT: `13-plan-zbiorczy.md` (zmodyfikowany), `14-obrona-r1.md` (nowy); SHA w wyniku git log tego commita.
TESTY: `git diff --check` rc=0; zakres diffu tylko katalog runu.
BLOKADY: brak.
RUNDY: 1/5 (obrona, wywołanie 2 w tej samej rundzie).
NASTĘPNY KROK: Evaluator r2 sprawdza korekty 13 (zarzuty 2 i 10) i wskazane odwołania; potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
MODEL: claude-haiku-5-5 (effort: high)
