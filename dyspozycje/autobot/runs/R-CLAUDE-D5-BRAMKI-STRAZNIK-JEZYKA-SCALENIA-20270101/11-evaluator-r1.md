STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-STRAZNIK-JEZYKA-SCALENIA-20270101
GOAL: Poz. 202: strażnik języka (tools/i18n/check-new-code-en.mjs) w bramkach przed pushem (tools/bramki-przed-push) liczy też linie wniesione scaleniem z gałęzi claude-*, tak jak CI (--unlinted-ref).
ZMIANY/COMMIT: fedee335319c5a8d80cecdb5a7314e7f999fc8b3 (claude-wip/d5-sjsc, baza eea53b98c5). Diff kodu: tylko tools/bramki-przed-push.map.json (+1 flaga --unlinted-ref w polecenia i18n-kod-en, opis zaktualizowany) i tools/bramki-przed-push.test.mjs (+16 linii, test K-SJSC). Zakres mieści się w allowliście (tools/bramki-przed-push*). Plik 00-dispatch.md w commicie to dispatch, nie zmiana kodu. Brak zmian w gra/, WERSJE.md, tools/i18n/**. git diff --check czysto.
TESTY:
- node --test tools/*.test.mjs: 803 pass, 0 fail (świeży worktree --detach na fedee335).
- node --test tools/bramki-przed-push.test.mjs: 85 pass, 0 fail.
- node --test tools/i18n/check-new-code-en.test.mjs: 126 pass, 0 fail.
- Mutacja K3: przywrócenie tools/bramki-przed-push.map.json z eea53b98c5 -> test K-SJSC czerwony (1 fail). Po przywróceniu kopii pliku: zielony (1 pass); git status czysto.
- K1 (odtworzenie w klonie scratch, nie w repo): gałąź claude-tmp z linią polską w nowym kodzie (tools/sjsc/probe.mjs:1, "zażółć") scalona do work3 (baza origin/rust-port-wip/civ3-claude-20261220), po czym commit własny na wierzchu scalenia. Zakres: zero base, fallback = civ3 tip, --push, --check-merged-side (argumenty bramki):
  - bramka PRZED zmianą (bez --unlinted-ref): exit 0, "merged-in not counted 1", 0 trafień;
  - bramka PO zmianie (z --unlinted-ref): exit 1, 1 trafienie w tools/sjsc/probe.mjs:1 (komentarz z polskim znakiem).
  - Odpowiednik CI (--base civ3 tip, --own-branch, --push): PRZED flagą exit 0; PO flagą exit 1, 1 trafienie. To jest zachowanie CI z code-language.yml (CI ma już --unlinted-ref).
- Własny zakres commita (eea53b..fedee335, gate z --unlinted-ref, --own-branch claude-wip/d5-sjsc, --push): exit 0, 0 trafień, 16 linii in-scope w 1 pliku.
- Jeden sprawdzony przypadek (scalenie będące HEAD-em) nie rozróżnia przed/po: --check-merged-side już sprawdza drugą stronę scalenia głowy względem wip, więc bramka czerwieni także bez flagi. Różnica pojawia się, gdy scalenie z claude-* jest w zakresie, ale nie jest głową (patrz K1 wyżej).

KRYTERIA:
- K1: spełnione (odtworzone powyżej; różnica przed/po po stronie bramki: zielona -> czerwona, zgodnie z CI).
- K2: spełnione dla trzech flag z code-language.yml: --mode error, --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*', --unlinted-ref 'refs/remotes/origin/rust-port-wip/claude-*' - zgodne (zweryfikowane w kodzie CI, nie zgadywane). Progi i znaczenie strażnika bez zmian. Różnice, które pozostają, są zamierzone i opisane w nagłówku tools/i18n/check-new-code-en.mjs: bramka lokalna nie przekazuje --own-branch (nie zna własnej gałęzi), przekazuje --check-merged-side (CI go nie przekazuje), a --base to zero (nowa gałąź; CI podaje poprzedni tip). Nie są to defekty tej zmiany.
- K3: spełnione (mutacja czerwieni, node --test zielony, git diff --check czysto).

BLOKADY: brak. Nie uruchomiono natywnej aplikacji Tauri, nie użyto cargo (zmiana tylko JS/JSON). Nie wykonano npm ci (niepotrzebne do testów tools/).
UWAGI (nie wymagają poprawki w tym temacie):
1. Test K-SJSC porównuje wyłącznie --mode, --base-candidate i --unlinted-ref. Nie pilnuje --fallback-base ani --own-branch; to zgodne z zakresem K2 ("argumenty" w kryterium dotyczą tu trzech flag), ale przyszła rozbieżność w tych dwóch nie zostanie złapana.
2. Opis K1 w dispatchu ("scalenie gałęzi claude-*") nie rozróżnia przed/po, jeśli scalenie jest głową pusha (wtedy łapie je --check-merged-side). Raport wykonawcy powinien podać scenariusz z commitem po scaleniu, żeby dowód był czytelny.
3. Pliki w run dir wt-sjsc i w repo głównym: w /home/user/The-Game nie zmieniano plików śledzonych. Ten raport jest jedynym nowym plikiem (untracked).

RUNDY: 1/10
NASTĘPNY KROK: Final Control (bez poprawek kodu). Integracja i ewentualny push wyłącznie po osobnej autoryzacji właściciela.
DEPLOY/PUSH: NIE WYKONANO
