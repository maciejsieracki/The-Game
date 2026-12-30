# TABELA DTO -> DOM (frontend-v2), CZĘŚĆ 1 — runda 3 obrony (krok 3(a) dispatchu r3)

Zakres: pięć plików wskazanych w 18-operator-r3.md jako pierwsze do pokrycia. Sinki zebrane grepem
po `textContent|innerHTML|title|fillText|innerText` w `src-tauri/frontend-v2/src`, odczyt linii kontekstu.
To NIE jest pełna tabela (cały `frontend-v2/src` ma setki sinków); pozostałe pliki — w rundzie 4.

Legenda tłumaczenia: `t()` / `tx()` = klucz i18n; `valueLabel` = etykieta przez mapę; `esc()` = escape HTML
bez tłumaczenia; `brak` = surowy tekst z pola odpowiedzi; `?` = źródło wartości nieprzeczytane w tej rundzie.

| Plik:linia | Sink | Wyrażenie / pole | Tłumaczenie | Uwagi |
|---|---|---|---|---|
| ui/cityListHud.ts:173 | textContent | `c.name` | brak | pole nazwy miasta z odpowiedzi |
| ui/cityListHud.ts:174 | title | `c.name` | brak | jak wyżej |
| ui/cityListHud.ts:156 | title | `t('clhd-wejdz-do-miasta') + c.name` | t() + brak | część stała przez klucz |
| ui/cityListHud.ts:179 | innerHTML | `sideListBadgeHtml(b.text, b.variant)` | ? | czy `sideListBadgeHtml` escapuje `b.text` — nieprzeczytane |
| ui/cityListHud.ts:186 | innerHTML | `String(c.population)` + `t('clhd-mieszk')` | t() + liczba | |
| ui/cityListHud.ts:196 | textContent | `c.productionName` | brak | wstawiane tylko gdy `c.productionName !== undefined` (linia 189) |
| ui/cityPanel/k05b-karty.ts:123 | innerHTML | `def.nazwa` | brak | surowy tekst bez esc w szablonie |
| ui/cityPanel/k05b-karty.ts:126 | textContent | `def.kategoria` | brak | |
| ui/cityPanel/k05b-karty.ts:161 | textContent | `'⛰️ ' + accessReq` | ? | źródło `accessReq` nieprzeczytane |
| ui/cityPanel/k05b-karty.ts:176 | innerHTML | `tx('k05b-karty-epoka')` + `epochLabelNum(def.epokaWejscia)` | tx() + ? | `epochLabelNum` nieprzeczytane |
| ui/cityPanel/k05b-karty.ts:186 | textContent | `tx('k05b-karty-max-makspoziom-poz', {maksPoziom})` lub `tx('k05b-karty-bez-upgrade')` | tx() | |
| ui/cityPanel/k05b-karty.ts:200 | innerHTML | `opts.item.koszt` + `tury(e)` | brak (koszt), tury() ? | |
| ui/cityPanel/k08c-podzial.ts:51 | innerHTML | `valueLabel(PULA_LBL_PELNA)` + `pctU` | valueLabel + liczba | |
| ui/cityPanel/k08c-podzial.ts:63 | innerHTML | `t('k08c-podzial-budynki')` | t() | |
| ui/cityPanel/k08c-podzial.ts:66 | innerHTML | `valueLabel(PULA_LBL)` | valueLabel | |
| ui/cityPanel/k08c-podzial.ts:80 | title | `podzialTip` | ? | źródło nieprzeczytane |
| ui/cityPanel/k08c-podzial.ts:90 | textContent | `t('k08c-podzial-tylko-podglad-miasto-rywala')` | t() | |
| ui/wikiHubHud.ts:427 | textContent | `` `← ${t('whhd-lista')}` `` | t() | |
| ui/wikiHubHud.ts:434 | textContent | `detailTitle` | ? | źródło nieprzeczytane |
| ui/wikiHubHud.ts:449 | textContent | `o.label` | ? | źródło nieprzeczytane |
| ui/wikiHubHud.ts:462 | innerHTML | `markdownToHtml(detailMd)` | ? | escape w `markdownToHtml` nieprzeczytany |
| ui/wikiHubHud.ts:489 | innerHTML | `esc(ch.title)` | esc() | bez tłumaczenia |
| ui/wikiHubHud.ts:498 | innerHTML | `t('whhd-brak-wynikow-wyszukiwania')` | t() | |
| ui/wikiHubHud.ts:504 | textContent | `cat` | ? | źródło nieprzeczytane |
| ui/wikiHubHud.ts:509 | innerHTML | `esc(e.title)` | esc() | bez tłumaczenia |
| ui/diplomacyTradeBasket.ts:2588 | textContent | warunkowe, `schedule` | ? | gałęzie nieprzeczytane |
| ui/diplomacyTradeBasket.ts:2691 | textContent | `'+' + d` | brak | `d` źródło nieprzeczytane |
| ui/diplomacyTradeBasket.ts:2696 | textContent | `tx('dtbt-krok', {n})` | tx() | |
| ui/diplomacyTradeBasket.ts:2785 | textContent | `tx('dtbt-wymiana-co-ture-przez')` + `next` + `tx('dtbt-tur')` | tx() + ? | `next` nieprzeczytane |

Podsumowanie części 1: 33 sinki; z tego `brak` 7, `t()/tx()/valueLabel/esc()` 16, `?` 10 (do przeczytania w rundzie 4).
Żaden wiersz tej tabeli nie rozstrzyga werdyktu wpisów z SPIS.md — tabela jest krokiem 3(a), nie krokiem 3(c).
