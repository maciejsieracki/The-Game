// i18n-panels-catalog.ts — instalacja katalogu statycznego dla harnessu `harness:i18n` (R-CLAUDE-D5-I18N-TEST-PL-EN-20261223, runda 3).
// Moduły `src/ui/cityPanel/*` (np. `k01a-fundament.ts` → `uiParams.ts`) czytają `staticCatalog()` NA POZIOMIE MODUŁU
// (ZAŁOŻENIE P5.2-Z1: katalog zainstalowany przed ewaluacją). W aplikacji katalog pochodzi z Rust (`createNewGameCatalogReader`).
// W jsdom instalujemy wyłącznie sekcję `uiParams` z TEGO SAMEGO pliku, z którego Rust ją wypełnia
// (`rust-port/engine/src/bridge.rs`: `include_str!("../data/ui-params.json")`).
//
// Ten moduł MUSI być PIERWSZYM importem `i18n-panels-entry.ts`: ESM ewaluuje zależności w kolejności importów,
// więc instalacja następuje przed modułami paneli. Harness kopiowany przez `mutate-i18n-panels.mjs` musi zawierać
// ten plik oraz `rust-port/engine/data/ui-params.json` (ścieżka względna `../../../../`).
import { installStaticCatalog } from '../../src/controller/staticCatalog.ts';
import { MOCK_STATIC_CATALOG } from '../../src/controller/mockCatalog.ts';
import uiParams from '../../../../rust-port/engine/data/ui-params.json';

// Sekcja `uiParams` = prawdziwa (ui-params.json). Reszta = MOCK_STATIC_CATALOG: kreator nowej gry (newGameFlow.ts) czyta
// `constants` NA POZIOMIE MODUŁU (brak prawdziwego katalogu Rust w jsdom). Wartości MOCK nie są tekstami UI.
// Runda 5 (FC r4 F2): etykiety magazynu dla panelu imperium (staticCatalog().labels.stockResourceLabels, empireDetailPanel.ts:62).
// Wartości jak w DTO magazynu (building-cost-params.json); sekcja MOCK zostaje bez zmian poza tym kluczem.
const STOCK_LABELS_PL = { braz: 'Brąz', zelazo: 'Żelazo' };
installStaticCatalog({ ...MOCK_STATIC_CATALOG, labels: { ...MOCK_STATIC_CATALOG.labels, stockResourceLabels: STOCK_LABELS_PL }, uiParams } as never);
