# 11-evaluator-r1 — R-CLAUDE-D5-I18N-CITY-ATTACK-LOCALES-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-CITY-ATTACK-LOCALES-20261224
GOAL: Teksty ataku na miasto są w locales/{pl,en}/ jak wszystkie inne, a osobna ścieżka ładowania (cityAttackText.ts) znika; gracz widzi dokładnie te same teksty.
ZMIANY/COMMIT: oceniany commit 69eed688b87c1ead836be5692f9c9f020fe2d191 (baza 35f34c28a, ancestor potwierdzony). Diff względem bazy: 6 plików (w tym 00-dispatch.md), +73/−33. Zawartość:
- rename 100% src-tauri/frontend-v2/src/i18n/{pl,en}/city-attack.ftl → locales/{pl,en}/city-attack.ftl (treść bez zmian);
- usunięte src-tauri/frontend-v2/src/i18n/cityAttackText.ts;
- src-tauri/frontend-v2/src/controller/cityAttack.ts: import `t` z `../i18n`, 13 wywołań zamiast attackText, parametry bez zmian;
- src-tauri/frontend-v2/src/controller/cityAttack.test.mjs: test kształtu PL/EN na `../../locales/${lang}/city-attack.ftl` (9 kluczy) oraz nowy test STORM_TEXTS (9 kluczy × PL/EN).
Zakres mieści się w allowlisty. gra/, rust-port, silnik i workflow nietknięte. `git diff --check` czysty.

TESTY (ocena przeprowadzona w świeżym worktree --detach 69eed688b, npm ci: 53 pakiety; worktree i .target usunięte po bramkach):
- typecheck: exit 0
- typecheck:harness: exit 0
- check (w tym verify-*): exit 0
- test:i18n: exit 0 (7/7)
- harness:i18n: exit 0, WYNIK: PASS
- harness:i18n:mutate: exit 0
- node --test src/controller/cityAttack.test.mjs: 20/20 pass
- node --test wszystkich *.test.mjs: 666 testów, 665 pass, 1 skipped (także w bazie), 0 fail, exit 0
- cargo test --locked (rust-port/i18n, prywatny CARGO_TARGET_DIR, CARGO_INCREMENTAL=0): 6 passed, exit 0
- git diff --check 35f34c28a..69eed688b: exit 0
- tools/i18n/check-new-code-en.mjs --base 35f34c28a --head 69eed688b --mode error: 34 dodane linie sprawdzone, 0 trafień, exit 0
- Mutacja L4 (kopia pliku, przywrócenie, git diff czysty): usunięcie `storm-siege-off` z locales/en/city-attack.ftl → i18n-parity.test.mjs exit 1 (2 fail), cityAttack.test.mjs exit 1 (2 fail). Test wykrywa usunięcie klucza z EN.
- Porównanie PRZED/PO (niezależnie od operatora): program Node renderuje wzorce z ftl bazowego 35f34c28a (podstawienie { $arg }) i porównuje z tablicą STORM_TEXTS z testu: 9 kluczy, 0 rozbieżności w PL i EN. Zbiór kluczy bazowych jest identyczny ze zbiorem testu.
- Kolizje: `^storm-` występuje tylko w locales/{pl,en}/city-attack.ftl; żadnych zduplikowanych ID między plikami locales/<lang>/.
- Grep po repo (bez dyspozycje, gra-robocza, archiwum, gra): brak `cityAttackText` i `attackText(`; brak odwołań do src/i18n/{pl,en}/city-attack poza komentarzem w teście (patrz ustalenie 1).

KRYTERIA KOŃCA:
- L1: PRAWIE. Pliki w locales/{pl,en}/city-attack.ftl, stare pliki i cityAttackText.ts usunięte. Jedno odwołanie do starej ścieżki zostało w komentarzu testu (ustalenie 1).
- L2: PASS. Wszystkie wywołania używają `t`; parametry bez zmian; test porównuje tekst z kodu bazowego dla 9 kluczy w PL i EN (zweryfikowane programowo).
- L3: PASS. Brak kolizji kluczy. Rust (rust-port/i18n/src/lib.rs) ma jawną listę tylko common.ftl i menu.ftl, także przed zmianą (ui-*.ftl też tam nie ma), a storm-teksty nie są używane przez Rust, więc zmiana listy nie jest wymagana. Front ładuje locales/*/*.ftl glob-em (src/i18n/index.ts:8), więc nowe pliki są w środowisku automatycznie.
- L4: PASS. Test kształtu przepisany na nową ścieżkę, nowy test porównawczy dodany, mutacja EN czerwieni testy (zweryfikowane).
- L5: PASS (opis zgodny z kodem). Stara `attackText` i nowe `t` czytają ten sam globalny język w chwili wywołania (`own.setLanguage(getLanguage())` vs `i18n.language`). `turnSiegeOff` ustawia tekst raz, jak przed zmianą. Zachowanie identyczne przed i po; nie weryfikowałem w przeglądarce (dispatch: bez Tauri, tylko testy jsdom).
- L6: NIE WYKONANO (CI po pushu, poza zakresem agentów).

BLOKADY: brak technicznych. Limit rund nieprzekroczony.

Ustalenia:
1. src-tauri/frontend-v2/src/controller/cityAttack.test.mjs:418 — komentarz wskazuje stare ścieżki „src/i18n/{pl,en}/city-attack.ftl”. L1 wymaga braku innych odwołań do starego miejsca (grep). Oczekiwana poprawka: przeformułować komentarz bez ścieżki, np. „the storm texts as they stood at base 35f34c28a, before the move” (albo usunąć ścieżkę). Uwaga: grep w 10-operator-r1.md użył wzorca z klamrą (`i18n/{pl,en}/`), który nie łapie literalnego zapisu, więc to odwołanie nie zostało wykryte. Wada drobna, nie zmienia zachowania.

Uwagi bez wymaganej zmiany:
- Trailery commita: Co-Authored-By: Claude Haiku 5.5 oraz Claude-Session — zgodne z atrybucją z nagłówka sesji; dispatch podawał ogólny wariant. Nie blokuje.
- 10-operator-r1.md jest nieśledzony (nie w commicie), zgodnie z notą operatora. Ten raport również nie wchodzi do commita.
- Opisy PRZED/PO czasów i liczby testów w 10-operator-r1.md zgadzają się z moimi wynikami (666 testów, 1 skipped także w bazie).

NASTĘPNY KROK: Obrona: poprawka komentarza cityAttack.test.mjs:418 (ustalenie 1), potem Final Control. Bramki po poprawce: node --test src/controller/cityAttack.test.mjs oraz check-new-code-en.

RUNDY: 1/5. Werdykt rundy: PASS-WITH-NOTES. Decyzja właściciela nie jest wymagana.

DEPLOY/PUSH: NIE WYKONANO
