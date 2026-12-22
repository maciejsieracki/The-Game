# DISPATCH R-CLAUDE-I18N-TEKSTY-UI-B-POPRAWKA-20261222 (nie-3D, dokończenie; SONNET high; zgoda właściciela 2026-12-22 „Ok” na temat naprawczy)
BAZA: kod 28d8e3485 (R-CLAUDE-I18N-TEKSTY-UI-B, LIMIT-5; gałąź rust-port-wip/claude-i18n-ui-b-limit5). Raporty: runs/R-CLAUDE-I18N-TEKSTY-UI-B-20261222 w scratchpad → przeczytaj ustalenia Evaluatora r5 (zawarte niżej).
GOAL: naprawić WYŁĄCZNIE ustalenia Evaluatora r5, PL bajt w bajt bez zmian:
1. P1: entityCards/unitAdapter.ts:141,149,173,196,203,204,290 i cityPanel/k05b-jednostki.ts:108,110,127,138,139 — klucze pól danych wracają do literałów PL ('Klasa' itd.); tłumaczone tylko etykiety.
2. P1: bottomBarHud.ts:243 class="wykonaj" (literał), usunąć nieużywany klucz bbhd-wykonaj.
3. P1: empireDetailPanel.ts:256 data-racje-key="poziom" (literał).
4. Test (wymagany): statyczny zakaz t()/tx()/i18nT() jako klucza danych, klasy, id lub data-* ORAZ render EN vs PL porównujący atrybuty class/id/data-* i sekcje karty jednostki. Codemod nie może tego odtworzyć.
5. P2: nazwy epok przez valueLabel(): scienceHubHud.ts:364, diploListHud.ts:281, victoryScreen.ts:244,256.
Nic więcej — reszta listy B to osobny temat później.
ALLOWLISTA: src-tauri/frontend-v2/src/**, src-tauri/frontend-v2/tools/** (tylko test/guard), locales/** (usunięcie klucza), runs/<ID>/.
BRAMKI: typecheck, test:i18n, node --test, npm run check (niezgodnych 0), verify:repin-render3, vite build, harness:newgame (0 nieoczekiwanych), sonda EN z r5 (klasy/atrybuty EN==PL), diff --check.
