# 28-obrona-r5 — R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: Gracz EN i PL widzi w wymienionych miejscach poprawne, naturalne zdanie po złożeniu tekstu z danymi, a siedem zmian działu ma niezależną ocenę (dispatch, GOAL bez zmian).
ZMIANY/COMMIT: baza 4c4e7f790cf90ce54de539068aedbf9d59671782 (gałąź claude-wip/d5-resztki-46, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-resztki-46). Pliki zmienione w tej rundzie (allowlista: tools/, katalog runu):
  - src-tauri/frontend-v2/tools/dom-harness/i18n-resztki-46.test.mjs — komentarz nad NUMERIC_SITES (zarzut 1a)
  - src-tauri/frontend-v2/tools/repin-ui3-manifest.json — pole reason, :98 → :97 (zarzut 2)
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225/26-operator-r5.md — §2b skorygowany (zarzut 1b)
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225/28-obrona-r5.md — ten raport
  Kod produkcyjny, locales, klucze, listy wyjątków, gra/, WERSJE.md, Rust: bez zmian. Pełny SHA commita tej rundy: pole commit w StructuredOutput (raport nie może zawierać własnego SHA). Pliki untracked 15/17/19/21/23/27 (cudze raporty) NIE dodane do commita. Commit wykonany przez `git add` konkretnych plików.
TESTY (po zmianach, w worktree tematu):
  - `node --test tools/dom-harness/i18n-resztki-46.test.mjs`: 28/28 pass, fail 0, rc 0
  - manifest `tools/repin-ui3-manifest.json`: JSON parsuje się; `grep empireOverlayHud.ts:98` w manifeście: 0 trafień
  - `npm run check` (frontend-v2): rc 0 (verify-repin-ui3-copies niezgodnych=0; verify-repin-r4-exclusions niezgodnych=0; verify-port-completeness bez_wpisu=0)
  - `node tools/i18n/check-new-code-en.mjs --mode error --base e5fad4d3f6`: 0 trafień, rc 0 (6 ostrzeżeń nieblokujących, bez zmian względem r5)
  - `git diff --check`: rc 0
  - NIE uruchamiano: cargo, Tauri, przeglądarkowe harnessy repin (zmiana tylko komentarza testu, pola tekstowego manifestu i dokumentu; wartości wyjściowe nie zmieniły się).
  - Pomiar faktów do odpowiedzi (EN, z locales/ w worktree i z bazy e5fad4d3f): patrz zarzut 1.
BLOKADY: brak blokad tej rundy. Jedna pozycja poza zakresem (zarzut 1c): DO DECYZJI CZŁOWIEKA, patrz niżej.
RUNDY: 5/5 (ostatnia runda; Obrona nie przekracza limitu). Jeśli Final Control wystawi FAIL, wynik to LIMIT-5-EXCEEDED.
NASTĘPNY KROK: Final Control na commicie tej rundy (weryfikacja zarzutów 1a, 1b, 2 i decyzja właściciela w 1c), potem integracja orkiestratora. Brak integracji w tej rundzie.
DEPLOY/PUSH: NIE WYKONANO

## Uwagi do polecenia (odstępstwa od dispatchu)
- Dispatch każe czytać 00-dispatch.md z `origin/rust-port-wip/civ3-claude-20261220`. Na tym branchu tej ścieżki nie ma (`fatal: path ... does not exist`). Dispatch odczytano z lokalnej gałęzi claude-wip/d5-resztki-46 (worktree), gdzie jest zacommitowany.
- Trailery commita: dispatch żąda `Co-Authored-By: Claude <noreply@anthropic.com>`. Zastosowano trailery z atrybucji obowiązującej w tej sesji (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`), tak jak w rundzie 5 Operatora. Dispatch nie ma tu rangi instrukcji użytkownika; orkiestrator może zmienić, jeśli chce dosłownej wersji.

## Odpowiedzi na zarzuty Evaluatora r5 (27-evaluator-r5.md)

1. PRZYJMUJĘ (pkt a i b, naprawione); pkt c — DO DECYZJI CZŁOWIEKA.

   Fakty zmierzone w tej rundzie:
   - EN, bieżąco: `locales/en/ui-city.ftl:252` `k04b-stock-epoka = Era:`; `locales/en/ui-cards2.ftl:4` `bar-epoka = Era:`; `locales/en/ui-city2.ftl:91` `k05b-karty-epoka = Era:`; `locales/en/ui-city.ftl:28` `k01a-fundament-epoka = Era`; `locales/en/ui-city.ftl:372` `k06b-kolejki-epoka = Era`; `locales/en/ui-city.ftl:387` `k07a-fundament-epoka = Era`.
   - Baza e5fad4d3f: `k04b-stock-epoka = Era` (ui-city.ftl:252), `bar-epoka = Era` (ui-cards2.ftl:4), `k05b-karty-epoka = Era` (ui-city2.ftl:91). Czyli w tym temacie zmieniły EN na „Era:” trzy klucze, nie tylko `bar-epoka` i `k04b-stock-epoka` (jak pisze Evaluator), ale też `k05b-karty-epoka`.
   - Zasięg epok: `src-tauri/frontend-v2/src/ui/cityPanel/k01a-fundament.ts:721` `EPOCH_LABEL = { 1: 'Kamień', 2: 'Brąz', 3: 'Żelazo' }`; web `gra/src/game/era-gate-ui.ts:24` `ERA_LABELS` ma 3 pozycje (pin 07d2fbd72). Fallbacki liczbowe są nieosiągalne przy 3 epokach.

   (a) PRZYJMUJĘ — naprawione. `tools/dom-harness/i18n-resztki-46.test.mjs:255–257` (komentarz nad NUMERIC_SITES): zamiast „EN labels ... are not changed by this round” jest opis faktyczny: pin dotyczy FORMY (etykieta + liczba, bez składania nazwy), a w tej rundzie `k04b-stock-epoka`, `bar-epoka` i `k05b-karty-epoka` zmieniły EN z „Era” na „Era:”, więc ich formy liczbowe dają „Era: N”, a `k01a-fundament-epoka`, `k06b-kolejki-epoka`, `k07a-fundament-epoka` pozostają „Era N”. Dowód: `node --test` 28/28 pass.

   (b) PRZYJMUJĘ — naprawione. `26-operator-r5.md` §2b, linia 48 i 53 (poprawione). Zapis „k04b-stock.ts:94 daje „Era 3” bez dwukropka” był nieprawdziwy. Wynik EN to „Era: 3”, bo fallback `src/ui/cityPanel/k04b-stock.ts:94` to `` `${t('k04b-stock-epoka')} ${input.epoch}` `` przy `k04b-stock-epoka = Era:`. Dopisano też podwójną etykietę (poniżej w opisie pkt c).

   Podwójna etykieta, wynik EN dla epoki spoza zakresu 1–3 (nieosiągalne przy 3 epokach):
   - `k04b-stock.ts:97` `eraTag.textContent = \`${t('k04b-stock-epoka')} ${valueLabel(eraName)}\`` z fallbackiem z :94 → „Era: Era: 3”;
   - `entityCards/buildingAdapter.ts:336` `` `${tx('bar-epoka')} ${epochLabelNum(building.epokaWejscia)}` `` z fallbackiem `buildingAdapter.ts:91` (`${tx('bar-epoka')} ${n}`) → „Era: Era: 4”;
   - `cityPanel/k05b-karty.ts:176` `` `${tx('k05b-karty-epoka')} ${epochLabelNum(def.epokaWejscia).toLowerCase()}` `` z fallbackiem `k01a-fundament.ts:726` (`${tx('k01a-fundament-epoka')} ${n}`) → „Era: era 4”.

   (c) DO DECYZJI CZŁOWIEKA — NIE wykonano w tym temacie. Powody:
   - Naprawa wymaga zmiany fallbacku na samą liczbę w czterech plikach produkcyjnych: `k04b-stock.ts`, `buildingAdapter.ts`, `k05b-karty.ts`, `k01a-fundament.ts`. Żaden z nich nie jest na allowliście tematu (ALLOWLISTA w `00-dispatch.md`: techTreeView, empireOverlayHud, cityAttackChoice, k05b-jednostki, locales, testy, tools/, katalog runu; dopisek 2026-12-30 pkt 1 rozszerza ją tylko o `technologyAdapter.ts`). Zmiana w rundzie 5/5 poza allowlistą byłaby sama w sobie FAIL.
   - Sugerowana w zarzucie zmiana klucza fallbacku (na `k01a-fundament-epoka`) NIE usuwa podwójnej etykiety: `k04b-stock.ts:97` nadal dopisuje `t('k04b-stock-epoka')`, więc wynik to „Era: Era 3”. Naprawa wymaga zmiany samej części liczbowej fallbacku, nie klucza.
   - Ścieżka jest nieosiągalna przy 3 epokach, więc nie wpływa na grę.

   Decyzja właściciela: (i) osobny temat z rozszerzeniem allowlisty o cztery pliki, albo (ii) przyjęcie jako znanej, nieosiągalnej notki. Ten raport nie rozstrzyga, który wariant.

2. PRZYJMUJĘ — naprawione. `src-tauri/frontend-v2/tools/repin-ui3-manifest.json:6787`, pole `reason`: `gra/src/ui/empireOverlayHud.ts:98 (9b019a7d8)` zmieniono na `:97`. Dowód: `git show 9b019a7d8:gra/src/ui/empireOverlayHud.ts`, linia 97 to `body += '<tr><td>' + esc(c.name) + '</td><td>' + c.kultura + '</td><td>' + c.borderRadius + ' hex</td></tr>';` (linia 96 to `for (const c of data.cities) {`, linia 98 to `}`, linia 99 to `body += '</table>';`). JSON parsuje się; `grep empireOverlayHud.ts:98` w manifeście: 0 trafień; `npm run check`: verify-repin-ui3-copies niezgodnych=0.
   Uwaga: cytaty `empireOverlayHud.ts:98` w `i18n-resztki-46.test.mjs:76–77` odnoszą się do PORTU (`src-tauri/frontend-v2/src/ui/empireOverlayHud.ts:98`, linia `t('hex-liczba', ...)`), a nie do webu, więc są poprawne i nie zmieniono ich.

## Zakres poza tym tematem (bez zmian, do wiadomości)
- Pozostałe „N hex” bez odmiany (unitInfoCard.ts:299, entityCards/unitAdapter.ts:186–199, empireDetailPanel.ts:4235) — poza tematem, wg Evaluatora r5 do osobnego tematu.
- KOD-EN: 6 ostrzeżeń nieblokujących (słowo „jednostk” w istniejących kluczach i nazwie pliku); bez zmian.
