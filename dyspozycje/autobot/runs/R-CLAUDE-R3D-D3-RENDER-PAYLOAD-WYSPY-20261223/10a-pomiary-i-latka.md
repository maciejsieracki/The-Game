# Załącznik do 10-operator-r1.md: pomiary

Bajty JSON, mapa 168x120, "przed → po" (przed = koder z bazy 60227c2c4, po = ea0489ce8). Jedna liczba = bez zmian.
Stany "start" i "późna" pochodzą z komend silnika; "późna SYNTETYCZNA" nie jest stanem z gry (opis w raporcie).
"kreator maks." = ląd 80 %, rzeki, złoża i rzeźba na "high", las na "low", epoka Brąz, 8 cywilizacji, 7 miast-państw (62-64 miasta).
**Sprostowanie po Evaluatorze r1:** wiersze "kreator maks." zmierzono ponownie; poprzednie miały 7 cywilizacji, 6 miast-państw, Kamień i las "high". "Po" pochodzi z ostatecznego kodu testów, "przed" z kodera 60227c2c4 uruchomionego w tym samym teście.

| Stan | całość | hexState | rivers | riverEdges | riverRenderPaths | territory | rest |
|---|---|---|---|---|---|---|---|
| Wyspy 7 start | 579 854 → **172 917** | 271 683 → 41 837 | 95 328 → 39 543 | 121 881 → 41 614 | 62 384 → 21 345 | 14 | 28 564 |
| Wyspy 7 późna | 668 365 → **235 038** | 271 683 → 41 837 | 95 328 → 39 543 | 121 881 → 41 614 | 62 384 → 21 345 | 41 007 → 14 617 | 76 082 |
| Wyspy 7 późna SYNTETYCZNA | 2 114 346 → **367 054** | 1 612 393 → 138 760 | 95 328 → 39 543 | 121 881 → 41 614 | 62 384 → 21 345 | 146 131 → 49 563 | 76 229 |
| Wyspy 99 start | 593 736 → **178 361** | 272 924 → 41 921 | 99 777 → 41 768 | 126 643 → 43 605 | 65 997 → 22 672 | 14 | 28 381 |
| Wyspy 99 późna | 682 117 → **240 506** | 272 924 → 41 921 | 99 777 → 41 768 | 126 643 → 43 605 | 65 997 → 22 672 | 40 681 → 14 445 | 76 095 |
| Wyspy 99 późna SYNTETYCZNA | 2 110 476 → **366 746** | 1 609 285 → 137 713 | 99 777 → 41 768 | 126 643 → 43 605 | 65 997 → 22 672 | 132 532 → 44 746 | 76 242 |
| Wyspy 2026 start | 594 848 → **176 549** | 273 939 → 41 987 | 99 528 → 41 157 | 128 129 → 43 662 | 66 169 → 22 660 | 14 | 27 069 |
| Wyspy 2026 późna | 682 909 → **238 692** | 273 939 → 41 987 | 99 528 → 41 157 | 128 129 → 43 662 | 66 169 → 22 660 | 40 344 → 14 426 | 74 800 |
| Wyspy 2026 późna SYNTETYCZNA | 2 116 467 → **367 879** | 1 602 238 → 135 460 | 99 528 → 41 157 | 128 129 → 43 662 | 66 169 → 22 660 | 145 456 → 49 993 | 74 947 |
| Wyspy 13732 start | 613 057 → **183 405** | 279 653 → 42 197 | 104 599 → 43 516 | 134 001 → 45 655 | 65 083 → 22 316 | 14 | 29 707 |
| Wyspy 13732 późna | 700 874 → **245 116** | 279 653 → 42 197 | 104 599 → 43 516 | 134 001 → 45 655 | 65 083 → 22 316 | 40 111 → 14 005 | 77 427 |
| Wyspy 13732 późna SYNTETYCZNA | 2 155 292 → **379 941** | 1 632 227 → 143 396 | 104 599 → 43 516 | 134 001 → 45 655 | 65 083 → 22 316 | 141 808 → 47 484 | 77 574 |
| Wyspy 13732 kreator maks. start | 439 594 → **136 698** | 269 560 → 48 524 | 40 592 → 16 237 | 54 387 → 19 189 | 33 403 → 11 096 | 14 | 41 638 |
| Wyspy 13732 kreator maks. późna | 553 843 → **217 443** | 269 505 → 48 517 | 40 592 → 16 237 | 54 387 → 19 189 | 33 403 → 11 096 | 51 665 → 18 113 | 104 291 |
| Wyspy 13732 kreator maks. późna SYNTETYCZNA | 2 761 776 → **387 816** | 2 351 367 → 176 946 | 40 592 → 16 237 | 54 387 → 19 189 | 33 403 → 11 096 | 177 544 → 59 865 | 104 483 |
| Kontynenty 7 start | 337 974 → **104 936** | 156 299 → 25 359 | 52 361 → 21 599 | 69 234 → 23 680 | 39 303 → 13 521 | 14 | 20 763 |
| Kontynenty 7 późna | 425 969 → **166 802** | 156 243 → 25 352 | 52 361 → 21 599 | 69 234 → 23 680 | 39 303 → 13 521 | 40 561 → 14 383 | 68 267 |
| Kontynenty 7 późna SYNTETYCZNA | 1 333 665 → **264 442** | 963 682 → 89 523 | 52 361 → 21 599 | 69 234 → 23 680 | 39 303 → 13 521 | 140 671 → 47 705 | 68 414 |
| Kontynenty 99 start | 343 937 → **107 247** | 159 429 → 25 812 | 54 107 → 22 412 | 69 712 → 24 443 | 39 792 → 13 683 | 14 | 20 883 |
| Kontynenty 99 późna | 431 039 → **169 064** | 159 396 → 25 805 | 54 107 → 22 412 | 69 712 → 24 443 | 39 792 → 13 683 | 39 654 → 14 343 | 68 378 |
| Kontynenty 99 późna SYNTETYCZNA | 1 334 236 → **267 979** | 967 046 → 92 548 | 54 107 → 22 412 | 69 712 → 24 443 | 39 792 → 13 683 | 135 054 → 46 368 | 68 525 |
| Kontynenty 2026 start | 355 227 → **109 099** | 162 704 → 25 950 | 55 961 → 22 887 | 74 778 → 25 555 | 41 407 → 14 330 | 14 | 20 363 |
| Kontynenty 2026 późna | 443 151 → **171 051** | 162 649 → 25 942 | 55 961 → 22 887 | 74 778 → 25 555 | 41 407 → 14 330 | 40 278 → 14 259 | 68 078 |
| Kontynenty 2026 późna SYNTETYCZNA | 1 345 446 → **265 861** | 968 058 → 88 377 | 55 961 → 22 887 | 74 778 → 25 555 | 41 407 → 14 330 | 137 017 → 46 487 | 68 225 |
| Kontynenty 13732 start | 350 756 → **109 463** | 157 332 → 25 644 | 57 059 → 23 336 | 74 946 → 25 897 | 40 911 → 14 078 | 14 | 20 494 |
| Kontynenty 13732 późna | 439 263 → **171 738** | 157 299 → 25 638 | 57 059 → 23 336 | 74 946 → 25 897 | 40 911 → 14 078 | 40 841 → 14 582 | 68 207 |
| Kontynenty 13732 późna SYNTETYCZNA | 1 347 588 → **268 925** | 965 556 → 89 260 | 57 059 → 23 336 | 74 946 → 25 897 | 40 911 → 14 078 | 140 762 → 48 000 | 68 354 |
| Kontynenty 13732 kreator maks. start | 533 443 → **167 263** | 277 571 → 49 250 | 67 868 → 27 335 | 91 338 → 31 382 | 56 565 → 19 195 | 14 | 40 087 |
| Kontynenty 13732 kreator maks. późna | 648 095 → **248 337** | 277 571 → 49 250 | 67 868 → 27 335 | 91 338 → 31 382 | 56 565 → 19 195 | 52 002 → 18 424 | 102 751 |
| Kontynenty 13732 kreator maks. późna SYNTETYCZNA | 2 864 351 → **421 744** | 2 360 115 → 177 567 | 67 868 → 27 335 | 91 338 → 31 382 | 56 565 → 19 195 | 185 522 → 63 322 | 102 943 |
| Kontynenty 99 kreator maks. start | 578 520 → **180 651** | 282 318 → 48 757 | 79 926 → 31 605 | 108 567 → 37 103 | 67 148 → 22 625 | 14 | 40 547 |
| Kontynenty 99 kreator maks. późna | 692 056 → **261 482** | 282 318 → 48 757 | 79 926 → 31 605 | 108 567 → 37 103 | 67 148 → 22 625 | 50 908 → 18 203 | 103 189 |
| Kontynenty 99 kreator maks. późna SYNTETYCZNA | 2 905 679 → **436 730** | 2 366 979 → 180 777 | 79 926 → 31 605 | 108 567 → 37 103 | 67 148 → 22 625 | 179 678 → 61 239 | 103 381 |
| Pangea 13732 start | 407 910 → **107 483** | 283 485 → 48 723 | 29 881 → 11 142 | 44 040 → 15 612 | 27 847 → 9 349 | 14 | 22 643 |
| Pangea 13732 późna | 495 993 → **169 519** | 283 463 → 48 723 | 29 881 → 11 142 | 44 040 → 15 612 | 27 847 → 9 349 | 40 458 → 14 389 | 70 304 |
| Pangea 13732 późna SYNTETYCZNA | 2 098 025 → **285 649** | 1 774 678 → 128 011 | 29 881 → 11 142 | 44 040 → 15 612 | 27 847 → 9 349 | 151 128 → 51 084 | 70 451 |
| Pangea 13732 kreator maks. start | 454 346 → **137 141** | 271 040 → 48 834 | 42 596 → 15 859 | 63 915 → 22 116 | 40 052 → 13 589 | 14 | 36 729 |
| Pangea 13732 kreator maks. późna | 569 305 → **218 406** | 271 040 → 48 834 | 42 596 → 15 859 | 63 915 → 22 116 | 40 052 → 13 589 | 52 049 → 18 355 | 99 653 |
| Pangea 13732 kreator maks. późna SYNTETYCZNA | 2 771 203 → **381 266** | 2 346 511 → 169 423 | 42 596 → 15 859 | 63 915 → 22 116 | 40 052 → 13 589 | 178 284 → 60 434 | 99 845 |
| Ziemia 13732 start | 141 558 → **47 474** | 82 006 → 13 386 | 12 822 → 5 286 | 16 563 → 6 171 | 11 329 → 3 793 | 14 | 18 824 |
| Ziemia 13732 późna | 229 672 → **109 138** | 81 918 → 13 374 | 12 822 → 5 286 | 16 563 → 6 171 | 11 329 → 3 793 | 40 479 → 13 953 | 66 561 |
| Ziemia 13732 późna SYNTETYCZNA | 774 882 → **189 039** | 544 712 → 65 611 | 12 822 → 5 286 | 16 563 → 6 171 | 11 329 → 3 793 | 122 748 → 41 470 | 66 708 |
| Ziemia 13732 kreator maks. start | 122 620 → **49 578** | 57 543 → 10 455 | 13 147 → 5 423 | 16 767 → 6 261 | 11 545 → 3 821 | 14 | 23 604 |
| Ziemia 13732 kreator maks. późna | 231 819 → **127 565** | 57 432 → 10 443 | 13 147 → 5 423 | 16 767 → 6 261 | 11 545 → 3 821 | 48 596 → 17 285 | 84 332 |
| Ziemia 13732 kreator maks. późna SYNTETYCZNA | 788 061 → **214 375** | 528 436 → 68 384 | 13 147 → 5 423 | 16 767 → 6 261 | 11 545 → 3 821 | 133 648 → 45 968 | 84 518 |
## Poprawka run-mapa-duza.mjs (poza allowlistą, nie zastosowana w commicie)

```diff
--- run-mapa-duza.mjs	2026-12-23 19:01:01.638328669 +0000
+++ wyspy-tmp-harness.mjs	2026-12-23 20:21:11.455206800 +0000
@@ -57,16 +57,17 @@
   const riverHexes = [{ q: 10, r: 10 }, { q: 11, r: 10 }, { q: 12, r: 11 }];
   const map = { width: WIDTH, height: HEIGHT, seed: 1, hexes, rivers: [{ hexes: riverHexes, kind: 'main' }], riverRenderPaths: [riverHexes] };
   // Pełna i kompaktowa odpowiedź `render_session` dla tej mapy (hexState domyślny, mgła: lewa połowa widoczna, reszta nieodkryta).
-  const defaultHex = { nakladka: 'brak', ulepszenie: 'brak', ulepszenia: null, improvementKey: null, zloze: null, villagePresent: false, terraces: false, coveringImprovement: false, roadMask: 0 };
+  const defaultHex = { nakladka: 'brak', ulepszenie: 'brak', ulepszenia: null, improvementKey: null, zloze: null, zlozeUkryte: null, villagePresent: false, terraces: false, coveringImprovement: false, roadMask: 0 };
   const fogState = hexes.map((h) => (h.coord.q < WIDTH / 2 ? 2 : 0));
   const frameRest = { contractVersion: 2, viewer: { ownerId: 0, fogActive: true }, turn: 1, owners: [], cities: [], units: [], stacks: { visibleIds: [], badgeByRepId: [], starvingRepIds: [], goldDeficitRepIds: [], vitalsByRepId: [] }, sieges: [], wonders: [], territory: { byOwner: [] }, overlays: { cultureRange: null, religionRange: null, tradeRoutes: [], okolica: null, workerFields: [], reachable: [], buildHighlight: { kind: 'foundCity', hexes: [] }, selection: null, pathRoute: null }, battle: null };
   const fullResponse = { sessionGeneration: 1, map, frame: { ...frameRest, hexState: hexes.map(() => ({ ...defaultHex })), fog: { state: fogState } } };
   const rle = (values) => { const out = []; for (const v of values) { if (out.length && out[out.length - 2] === v) out[out.length - 1] += 1; else out.push(v, 1); } return out; };
   const dict = [...new Set(hexes.map((h) => h.terenBazowy))];
+  const hexIndex = ({ q, r }) => r * WIDTH + q;
   const compactResponse = {
-    format: 2, sessionGeneration: 1,
-    map: { width: WIDTH, height: HEIGHT, seed: 1, terrain: { dict, runs: rle(hexes.map((h) => dict.indexOf(h.terenBazowy))) }, riverEdges: [], rivers: map.rivers, riverRenderPaths: map.riverRenderPaths },
-    frame: { ...frameRest, hexState: [], fog: rle(fogState) },
+    format: 3, sessionGeneration: 1,
+    map: { width: WIDTH, height: HEIGHT, seed: 1, terrain: { dict, runs: rle(hexes.map((h) => dict.indexOf(h.terenBazowy))) }, riverEdges: { dict: [], hexes: [] }, rivers: map.rivers.map((r) => ({ ...r, hexes: r.hexes.map(hexIndex) })), riverRenderPaths: map.riverRenderPaths.map((p) => p.map(hexIndex)) },
+    frame: { ...frameRest, hexState: { dict: [], hexes: [] }, fog: rle(fogState) },
   };
   const fullBytes = Buffer.byteLength(JSON.stringify(fullResponse));
   const compactBytes = Buffer.byteLength(JSON.stringify(compactResponse));
```
