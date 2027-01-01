STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SKRYPT-W-REPO-20270101
GOAL: Poz. 209: jeden skrypt w repo uruchamiający lokalnie te same bramki co CI, z opisem w README narzędzi; K1 inwentarz, K2 pokrycie jobów CI z testem negatywnym, K3 testy zielone.
ZMIANY/COMMIT: commit 2f9a42d552 na gałęzi claude-wip/d5-bsr (baza f2b1d45a04, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bsr). Allowlista zachowana (tools/** i katalog runu). Pliki: tools/README.md (nowy), tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs. Bez gra/, bez .github, bez progów. Raport niescommitowany (untracked, w katalogu runu).

Inwentarz (K1):
- tools/bramki-przed-push.mjs i tools/bramki-dlugie.mjs już uruchamiają bramki z mapy. Mapa tools/bramki-przed-push.map.json ma sekcję workflowy (lokalne bramki, rozbieznosci z powodem, tylkoCI). Nic nie dublowano; nowy skrypt nie powstał.
- Jedyna luka znaleziona w mapie: tools-testy.yml, krok "Run every tools test file" miał lokalnie tylko tekstową uwagę (lokalne: []).
- Wniosek: poz. 209 zrealizowana przez uzupełnienie istniejącego skryptu, nie przez nowy skrypt.

Zmiany:
- Nowa bramka tools-testy-wszystkie (szybka: false): kazdy plik tools/**/*.test.mjs w osobnym procesie node, jak krok CI. Liczniki zerowych i pominietych testow oraz zgodnosc z indeksem git zostaja tylko w CI; wynik bramki to mowi w linii UWAGA-BRAMKI.
- Regula w mapie: tools/**/*.test.mjs, tools/**/*.mjs, tools/**/*.json, .github/workflows/tools-testy.yml -> tools-testy-wszystkie.
- tools-testy.yml: lokalne = [tools-testy-wszystkie]; rozbieznosci: petla "node --test \"$file\"" (run-logged.sh, liczniki) i "node tools/fixtures-generatory.mjs" (Playwright 1.56.1, Chromium 141, pin z FIXTURES_PIN_TOKEN, tylko CI). Tekst tylkoCI uaktualniony.
- Test K2 negative control w bramki-przed-push.test.mjs: dopisany krok node --test w tools-testy.yml bez bramki lub rozbieznosci jest zglaszany; prawdziwy workflow nie. Przed dodaniem rozbieznosci ten sam test czerwienial przy prawdziwym pliku (tools-testy.yml, job tools-testy i fixtures-generatory), co potwierdza, ze kontrola dziala.
- tools/README.md: opis obu skryptow, opcje (--plan, --pelne, --wszystkie, --bez-dlugich, --tylko, --bramka), kody wyjscia, opis mapy i testow, tabela job CI -> bramki lokalne (wygenerowana z mapy) z liczba rozbieznosci i czescia tylko CI.

TESTY (pomiar PRZED -> PO, te same warunki, 4 rdzenie, obciazenie w trakcie innych tematow):
- node --test tools/bramki-przed-push.test.mjs: PRZED 87/87 zielone -> PO 88/88 zielone (nowy test K2 tools-testy).
- node --test tools/bramki-dlugie.test.mjs: 11/11 zielone (bez zmian).
- node --test tools/*.test.mjs: PRZED 805/805, real 45.2 s, user 24.2 s, sys 8.4 s -> PO 806/806, real 39.4 s, user 23.7 s, sys 7.9 s. Zero skipped, zero fail.
- node tools/bramki-dlugie.mjs --bramka tools-testy-wszystkie: ZIELONA, real 72.6 s, user 37.7 s, sys 14.2 s, EXIT 0.
- node tools/bramki-przed-push.mjs --plan --base HEAD: tools-testy-wszystkie wybrana dla zmian w tools/ (NIE URUCHOMIONO, dluga).
- node tools/i18n/check-new-code-en.mjs --base f2b1d45a04: 0 trafien, 22 dodanych linii w 1 pliku, mode=error. Polskie znaki wystapily tylko w tools/README.md; .md jest poza zakresem tej bramki (SCOPE_EXTENSIONS).
- git diff --check f2b1d45a04 HEAD: czysto (exit 0).
- Cargo: nie uruchamiano (zmiany tylko w tools/), CARGO_TARGET_DIR nie powstal, nic do usuniecia. npm ci: nie potrzebne.
- Nie uruchamiano natywnej aplikacji Tauri. gra/ nie dotknieta; web tylko przez git show (nie uzywano).

BLOKADY: brak.

UWAGI:
- Bramka tools-testy-wszystkie nie sprawdza licznikow zerowych i pominietych testow ani zgodnosci z indeksem git; to zostaje tylko w CI i jest zapisane w mapie i w wyniku bramki.
- Krok fixtures-generatory w tools-testy.yml nie ma lokalnej bramki (wymaga Playwright i pinow); zapisane jako rozbieznosc z powodem, nie jako pokryte.
- Pomiary czasu: obciazenie hosta zmienne (inne tematy na tych samych 4 rdzeniach); porownuj real/user, nie pojedyncze liczby.

RUNDY: 1/10
NASTEPNY KROK: Evaluator (niezalezna weryfikacja commita 2f9a42d552 i testow), potem Final Control; integracja po FC przez orkiestratora. Bez push, merge i PR.
DEPLOY/PUSH: NIE WYKONANO
