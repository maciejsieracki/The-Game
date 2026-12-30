# TABELA DTO -> DOM (frontend-v2), CZĘŚĆ 1 — runda 3 obrony (krok 3(a) dispatchu r3)

Zakres: pięć plików wskazanych w 18-operator-r3.md jako pierwsze do pokrycia. Sinki zebrane grepem
po `textContent|innerHTML|title|fillText|innerText` w `src-tauri/frontend-v2/src`, odczyt linii kontekstu.
To NIE jest pełna tabela (cały `frontend-v2/src` ma setki sinków); pozostałe pliki — w rundach następnych (zob. WERDYKTY-R4 / 22-operator-r4.md).

Legenda tłumaczenia: `t()` / `tx()` = klucz i18n; `valueLabel` = etykieta przez mapę; `esc()` = escape HTML
bez tłumaczenia; `brak` = surowy tekst z pola odpowiedzi; `?` = źródło wartości nieprzeczytane w tej rundzie.

| Plik:linia | Sink | Wyrażenie / pole | Tłumaczenie | Uwagi |
|---|---|---|---|---|
| ui/cityListHud.ts:173 | textContent | `c.name` | brak | pole nazwy miasta z odpowiedzi |
| ui/cityListHud.ts:174 | title | `c.name` | brak | jak wyżej |
| ui/cityListHud.ts:156 | title | `t('clhd-wejdz-do-miasta') + c.name` | t() + brak | część stała przez klucz |
| ui/cityListHud.ts:179 | innerHTML | `sideListBadgeHtml(b.text, b.variant)` | t() | `b.text` z `t('clhd-stolica')` / `t('clhd-kolejka-pusta')` (cityListHud.ts:166-167); `sideListBadgeHtml` (sideListHud.css.ts:98) NIE escapuje, ale wejście jest stałym kluczem i18n |
| ui/cityListHud.ts:186 | innerHTML | `String(c.population)` + `t('clhd-mieszk')` | t() + liczba | |
| ui/cityListHud.ts:196 | textContent | `c.productionName` | brak | wstawiane tylko gdy `c.productionName !== undefined` (linia 189) |
| ui/cityPanel/k05b-karty.ts:123 | innerHTML | `def.nazwa` | brak | surowy tekst bez esc w szablonie |
| ui/cityPanel/k05b-karty.ts:126 | textContent | `def.kategoria` | brak | |
| ui/cityPanel/k05b-karty.ts:161 | textContent | `'⛰️ ' + accessReq` | brak | `accessReq = String(def.wymagania)` (k05b-karty.ts:151), pole DTO `wymagania` bez tłumaczenia |
| ui/cityPanel/k05b-karty.ts:176 | innerHTML | `tx('k05b-karty-epoka')` + `epochLabelNum(def.epokaWejscia)` | tx() + valueLabel | `epochLabelNum` (ui/cityPanel/k01a-fundament.ts:725) = `valueLabel(EPOCH_LABEL[n])`, fallback `tx('k01a-fundament-epoka')` |
| ui/cityPanel/k05b-karty.ts:186 | textContent | `tx('k05b-karty-max-makspoziom-poz', {maksPoziom})` lub `tx('k05b-karty-bez-upgrade')` | tx() | |
| ui/cityPanel/k05b-karty.ts:200 | innerHTML | `opts.item.koszt` + `tury(e)` | brak (koszt), valueLabel (tury) | `tury` (k01a-fundament.ts:76) = `valueLabel('tura'/'tury')`; `koszt` to liczba |
| ui/cityPanel/k08c-podzial.ts:51 | innerHTML | `valueLabel(PULA_LBL_PELNA)` + `pctU` | valueLabel + liczba | |
| ui/cityPanel/k08c-podzial.ts:63 | innerHTML | `t('k08c-podzial-budynki')` | t() | |
| ui/cityPanel/k08c-podzial.ts:66 | innerHTML | `valueLabel(PULA_LBL)` | valueLabel | |
| ui/cityPanel/k08c-podzial.ts:80 | title | `podzialTip` | t() | `podzialTip` = `t('k08c-podzial-podzial-przyrostu-pracy-tego', …)` (k08c-podzial.ts:45) |
| ui/cityPanel/k08c-podzial.ts:90 | textContent | `t('k08c-podzial-tylko-podglad-miasto-rywala')` | t() | |
| ui/wikiHubHud.ts:427 | textContent | `` `← ${t('whhd-lista')}` `` | t() | |
| ui/wikiHubHud.ts:434 | textContent | `detailTitle` | brak | `detailTitle = ch.title` (wikiHubHud.ts:380) lub `entry.title` (:390), pola DTO encyklopedii |
| ui/wikiHubHud.ts:449 | textContent | `o.label` | t() | etykiety `t('whhd-skrot')`, `t('whhd-haslo')`, `t('whhd-pelny')` (wikiHubHud.ts:441-443) |
| ui/wikiHubHud.ts:462 | innerHTML | `markdownToHtml(detailMd)` | esc() | `markdownToHtml` (ui/markdownLite.ts:43) najpierw wywołuje `esc(s)` (markdownLite.ts:5-10, `& < >`); treść = pola DTO `content`/`wikiS`/`historia`, bez tłumaczenia |
| ui/wikiHubHud.ts:489 | innerHTML | `esc(ch.title)` | esc() | bez tłumaczenia |
| ui/wikiHubHud.ts:498 | innerHTML | `t('whhd-brak-wynikow-wyszukiwania')` | t() | |
| ui/wikiHubHud.ts:504 | textContent | `cat` | brak | klucz grupy = `e.category` (wikiHubHud.ts:369), pole DTO `category` |
| ui/wikiHubHud.ts:509 | innerHTML | `esc(e.title)` | esc() | bez tłumaczenia |
| ui/diplomacyTradeBasket.ts:2588 | textContent | warunkowe, `schedule` | tx() | obie gałęzie: `tx('dtbt-wymiana-co-ture-bezterminowo')` lub `tx('dtbt-wymiana-co-ture-przez')` + `dealTurns` (liczba) + `tx('dtbt-tur')` |
| ui/diplomacyTradeBasket.ts:2691 | textContent | `'+' + d` | liczba (nie tekst DTO) | `d = krok * mults[i]` (diplomacyTradeBasket.ts:2689), liczba z UI, bez tekstu z odpowiedzi |
| ui/diplomacyTradeBasket.ts:2696 | textContent | `tx('dtbt-krok', {n})` | tx() | |
| ui/diplomacyTradeBasket.ts:2785 | textContent | `tx('dtbt-wymiana-co-ture-przez')` + `next` + `tx('dtbt-tur')` | tx() + liczba | `next` = clamp liczby z inputu (diplomacyTradeBasket.ts:2777), bez tekstu z odpowiedzi |

Podsumowanie części 1 (runda 4): 29 sinków (wierszy tabeli); wszystkie 10 pozycji `?` z rundy 3 rozstrzygnięto odczytem kodu (oznaczenie w tabeli zamiast `?`). Zakres pozostaje częściowy: pozostałe ~160 plików z sinkami w `frontend-v2/src` NIE są jeszcze w tabeli.
Żaden wiersz tej tabeli nie rozstrzyga werdyktu wpisów z SPIS.md — tabela jest krokiem 3(a), nie krokiem 3(c).
