# DISPATCH R-CLAUDE-R3D-CIENIE-DACHY-20261222 (3D: OPUS low wszystkie etapy)
GOAL: rozdzielenie etykiet/siatek ciało vs dach w modelach miast i ulepszeń, aby flagi cieni były jak web (pin 07d2fbd72: dachy tylko castShadow, ciało cast+receive — sprawdź dokładnie w gra/src renderer miast/ulepszeń). Uzupełnić tabelę WEB_SHADOW_FLAGS. Test: flagi per część jak web + regresja pikselowa mapy świata poza dachami.
ALLOWLISTA: rust-port/renderer/src/**, rust-port/renderer/tests/**, runs/<ID>/.
ZROBIONE: CIENIE-MGLA-B/C (WEB_SHADOW_FLAGS, ShadowMapCache), BITWA-A..E.
CARGO_TARGET_DIR prywatny, usuwany po bramce. Nowy kod po angielsku.
BRAMKI: renderer z gpu i bez, clippy, fmt, diff --check. Bez natywnego uruchomienia.
