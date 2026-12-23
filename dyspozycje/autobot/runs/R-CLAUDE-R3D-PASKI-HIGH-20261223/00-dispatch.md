# DISPATCH R-CLAUDE-R3D-PASKI-HIGH-20261223 (3D: OPUS low wszystkie etapy)
KONTEKST: wg FONTY-PARYTET (3a2c480d9) i AA-PRESETY największa różnica w ROI jednostek web_compare to pasek zdrowia na tabliczce jednostki, szczególnie w jakości high (MSAA 4x) — paski słabiej widoczne niż w webie.
GOAL: NAJPIERW web (pin 07d2fbd72, unitStatPlate.ts i okolice): geometria paska (pozycja, wysokość, zaokrąglenia, obrys, kolory progów HP, tło), jak sprite jest próbkowany (filtr tekstury, mipmapy, rozmiar canvasu × pixelRatio), render order/depthTest. Porównaj z Rust (sprite tabliczki, sampler, MSAA/resolve, alpha/premultiplied). Napraw przyczynę, nie podkręcaj progów.
DOWÓD: wycinki paska web | Rust | różnica (medium i high) przed/po w runs/<ID>/; MAE/SSIM ROI scen units (medium i high) po ≤ przed dla każdego ROI; run.sh all + krok high rc=0, progi bez zmian.
ALLOWLISTA: rust-port/renderer/src/**, rust-port/renderer/tests/**, rust-port/renderer/tools/web_compare/** (bez zmiany progów), runs/<ID>/. NIE dotykać src-tauri ani .github.
BRAMKI: renderer z gpu i bez, run.sh all + high rc=0, clippy -D warnings, fmt, diff --check. CARGO_TARGET_DIR prywatny, usuwany.
