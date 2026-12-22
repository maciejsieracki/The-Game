# Katalog jednostek (v1.0)

> **Poradnik gracza (Pełny)** · Część X + XIII · dane: `gra/data/units.json`
> Pełne karty Wiki: `docs/encyklopedia/jednostki/` · rekrutacja: Część VII §47

> **WERYFIKACJA 2026-07-23:** `units.json` ma dziś **73** jednostki (nie 50) — roster urósł wraz z podwojeniem cywilizacji do 15 typów (2026-07-21: Harappa, Hetyci, Słowianie, Babilonia, Asyria, Fenicjanie doszły jako w pełni grywalne, plus dodatkowe jednostki żelaza dla części starych typów). Tabela zbiorcza niżej jest **przeliczona na bieżące dane** (Moc/koszt/tech — wiele wartości „Moc" było nieaktualne, patrz przypis pod tabelą); **24 nowe jednostki** (głównie 6 nowych cywilizacji) mają osobną tabelę w sekcji [„Nowe jednostki (2026-07-21+)"](#nowe-jednostki-2026-07-21-i-pozniej---bez-pelnego-opisu-wiki) — bez pełnego opisu prozą/Wiki, bo `docs/encyklopedia/jednostki/` też ich jeszcze nie ma (poza zakresem tej sesji — poradnik dotyczy tylko `docs/PORADNIK-GRACZA/`). **Kusznik** i epoka „Średniowiecze" pozostają nieaktualne (usunięte z gry 2026-07-10) — usunięte z tabeli zbiorczej, sekcja historyczna niżej zostawiona z ostrzeżeniem. **Wojownik celtycki** zmienił nazwę i staty na **Miecznik galijski** (koszt/tech/moc poprawione).

W grze jest **73** jednostki — standardowe (dla wielu cywilizacji), specjalne kulturowe i super-jednostki stolicy. Rekrutacja kosztuje **złoto** (super-jednostki: część nadal **0 ¤**, ale np. **Triari** i **Wojownik germański** mają dziś realny koszt złota — sprawdź kartę [H] przed zakładaniem, że super = darmowe) oraz **Manpower** z puli miasta (Część VII §47.2) — **nie** ludność wprost. Utrzymanie — złoto i żywność co turę.

**Surowiec przy rekrutacji (2026-07-24):** w `units.json` wiele jednostek epoki Brązu (**32** pozycje) i Żelaza (**27** pozycji) ma pole `Surowiec` = **Brąz** lub **Żelazo** + `Surowiec (ilość)` (zwykle **2–3** szt.). Ta ilość jest **realnie odejmowana** z magazynu surowców całego imperium przy rekrutacji — blokada, gdy pula nie starcza, dokładnie ten sam mechanizm dla gracza i AI. Tabela zbiorcza niżej **nie ma** osobnej kolumny „Surowiec" (patrz `units.json` dla wartości per jednostka) — pełny opis mechaniki: Część VII §47.2a.

## Skrót ról bojowych

| Rola | Co robi |
|------|---------|
| Wręcz | Pierwsza linia, walka z bliska |
| Dystans | Atak z bezpiecznej odległości — słaby w zwarciu; zwarty z wrogiem zostaje związany i walczy do śmierci lub rozbicia (zasada zwarcia, patrz „Ruch i cios w bitwie”) |
| Flanka | Szarża z boku, konnica i rydwany |
| Wsparcie | Zwiadowca — widok, mała siła |
| Morska | Walka na morzu |
| Oblężnicza | Mur, brama, wieża — nie do walki polowej |

## Tabela zbiorcza

| Jednostka | Epoka | Rola | Koszt ¤ | Ludność | Tech | Klasa | Moc | Bonus vs Mount % | Wiki |
|-----------|-------|------|---------|---------|------|-------|-----|-------------------|------|
| Wojownik | Kamień | Wręcz | 10 | 1 | — | Standardowa | 27 | 0 | [Wojownik](../encyklopedia/jednostki/wojownik.md) |
| Procarz | Brąz | Dystans | 8 | 1 | — | Standardowa | 12 | 0 | [Procarz](../encyklopedia/jednostki/procarz.md) |
| Oszczepnik | Kamień | Dystans | 6 | 1 | — | Standardowa | 12 | 0 | [Oszczepnik](../encyklopedia/jednostki/oszczepnik.md) |
| Łucznik | Kamień | Dystans | 6 | 1 | Łucznictwo | Standardowa | 17.5 | 0 | [Łucznik](../encyklopedia/jednostki/ucznik.md) |
| Zwiadowca | Kamień | Wsparcie | 8 | 1 | — | Standardowa | 6 | 0 | [Zwiadowca](../encyklopedia/jednostki/zwiadowca.md) |
| Włócznik | Brąz | Wręcz | 16 | 1 | Brązownictwo | Standardowa | 44 | 50 | [Włócznik](../encyklopedia/jednostki/w-ocznik.md) |
| Wojownik z mieczem i tarczą | Brąz | Wręcz | 16 | 1 | Brązownictwo | Standardowa | 39 | 0 | [Wojownik z mieczem i tarczą](../encyklopedia/jednostki/wojownik-z-mieczem-i-tarcza.md) |
| Rydwan (woły) | Brąz | Flanka | 30 | 1 | Koło | Standardowa | 52 | 0 | [Rydwan (woły)](../encyklopedia/jednostki/rydwan-wo-y.md) |
| Konnica | Żelazo | Flanka | 22 | 1 | Sztuka wojenna | Standardowa | 98 | 0 | [Konnica](../encyklopedia/jednostki/konnica.md) |
| Galera | Brąz | Morska | 18 | 1 | Żegluga | Standardowa | 25 | 0 | [Galera](../encyklopedia/jednostki/galera.md) |
| Falanga | Żelazo | Wręcz | 18 | 1 | Hutnictwo żelaza | Specjalna | 58.5 | 50 | [Falanga](../encyklopedia/jednostki/falanga.md) |
| Hieros Lochos (Święty Zastęp) | Żelazo | Wręcz | 0 (super) | 1 | — | Super | 63 | 50 | [Hieros Lochos (Święty Zastęp)](../encyklopedia/jednostki/hieros-lochos-swiety-zastep.md) |
| Hastati | Żelazo | Wręcz | 18 | 1 | Hutnictwo żelaza | Specjalna | 58.5 | 0 | [Hastati](../encyklopedia/jednostki/hastati.md) |
| Triari | Żelazo | Wręcz | 18 (super) | 1 | Hutnictwo żelaza | Specjalna | 62 | 50 | [Triari](../encyklopedia/jednostki/triari.md) |
| Jeździec chiński | Żelazo | Flanka | 28 | 1 | Sztuka wojenna | Specjalna | 45.5 | 0 | [Jeździec chiński](../encyklopedia/jednostki/jezdziec-chinski.md) |
| Hu Ben Wei (Gwardia Tygrysa) | Brąz | Wręcz | 0 (super) | 1 | — | Super | 61 | 0 | [Hu Ben Wei (Gwardia Tygrysa)](../encyklopedia/jednostki/hu-ben-wei-gwardia-tygrysa.md) |
| Impi | Brąz | Wręcz | 16 | 1 | Brązownictwo | Specjalna | 38.5 | 50 | [Impi](../encyklopedia/jednostki/impi.md) |
| Oszczepnik Zulu (Izijula) | Kamień | Dystans | 20 | 1 | — | Specjalna | 16 | 0 | [Oszczepnik Zulu (Izijula)](../encyklopedia/jednostki/oszczepnik-zulu-izijula.md) |
| uThulwana (Białe Tarcze) | Brąz | Wręcz | 0 (super) | 1 | — | Super | 61 | 0 | [uThulwana (Białe Tarcze)](../encyklopedia/jednostki/uthulwana-bia-e-tarcze.md) |
| Wojownik z maczugą (Chaska) | Kamień | Wręcz | 26 | 1 | — | Specjalna | 32 | 0 | [Wojownik z maczugą (Chaska)](../encyklopedia/jednostki/wojownik-z-maczuga-chaska.md) |
| Wojownik z toporem | Brąz | Wręcz | 18 | 1 | Brązownictwo | Specjalna | 32.5 | 0 | [Wojownik z toporem](../encyklopedia/jednostki/wojownik-z-toporem.md) |
| Procarz (Huaracoc) | Brąz | Dystans | 8 | 1 | — | Specjalna | 12 | 0 | [Procarz (Huaracoc)](../encyklopedia/jednostki/procarz-huaracoc.md) |
| Oszczepnik (Estólica) | Kamień | Dystans | 9 | 1 | — | Specjalna | 12 | 0 | [Oszczepnik (Estólica)](../encyklopedia/jednostki/oszczepnik-estolica.md) |
| Królewska Gwardia | Brąz | Wręcz | 0 (super) | 1 | — | Super | 62 | 0 | [Królewska Gwardia](../encyklopedia/jednostki/krolewska-gwardia.md) |
| Rydwan konny | Brąz | Flanka | 28 | 1 | Jeździectwo | Standardowa | 54 | 0 | [Rydwan konny](../encyklopedia/jednostki/rydwan-konny.md) |
| Łucznik egipski | Kamień | Dystans | 14 | 1 | Łucznictwo | Specjalna | 15 | 0 | [Łucznik egipski](../encyklopedia/jednostki/ucznik-egipski.md) |
| Rydwan egipski | Brąz | Flanka | 32 | 1 | Jeździectwo | Specjalna | 53 | 0 | [Rydwan egipski](../encyklopedia/jednostki/rydwan-egipski.md) |
| Wojownik z khopesh | Brąz | Wręcz | 18 | 1 | Brązownictwo | Specjalna | 33.5 | 0 | [Wojownik z khopesh](../encyklopedia/jednostki/wojownik-z-khopesh.md) |
| Medżaj (Gwardia Faraona) | Brąz | Dystans | 0 (super) | 1 | — | Super | 65 | 0 | [Medżaj (Gwardia Faraona)](../encyklopedia/jednostki/medzaj-gwardia-faraona.md) |
| Łucznik sumeryjski | Kamień | Dystans | 9 | 1 | Łucznictwo | Specjalna | 12 | 0 | [Łucznik sumeryjski](../encyklopedia/jednostki/ucznik-sumeryjski.md) |
| Rydwan sumeryjski | Brąz | Flanka | 38 | 1 | Jeździectwo | Specjalna | 54.5 | 0 | [Rydwan sumeryjski](../encyklopedia/jednostki/rydwan-sumeryjski.md) |
| Włócznik sumeryjski | Brąz | Wręcz | 18 | 1 | Brązownictwo | Specjalna | 41 | 50 | [Włócznik sumeryjski](../encyklopedia/jednostki/w-ocznik-sumeryjski.md) |
| Gwardia Królewska Sumeru | Brąz | Wręcz | 0 (super) | 1 | — | Super | 63 | 0 | [Gwardia Królewska Sumeru](../encyklopedia/jednostki/gwardia-krolewska-sumeru.md) |
| Wojownik mykeński | Brąz | Wręcz | 18 | 1 | Brązownictwo | Specjalna | 34.5 | 50 | [Wojownik mykeński](../encyklopedia/jednostki/wojownik-mykenski.md) |
| Rydwan mykeński | Brąz | Flanka | 30 | 1 | Jeździectwo | Specjalna | 52.5 | 0 | [Rydwan mykeński](../encyklopedia/jednostki/rydwan-mykenski.md) |
| Wojownik Sherden | Brąz | Wręcz | 18 | 1 | Brązownictwo | Specjalna | 35.5 | 0 | [Wojownik Sherden](../encyklopedia/jednostki/wojownik-sherden.md) |
| Halabardnik Shang | Brąz | Wręcz | 18 | 1 | Brązownictwo | Specjalna | 36 | 0 | [Halabardnik Shang](../encyklopedia/jednostki/halabardnik-shang.md) |
| Rydwan Shang | Brąz | Flanka | 32 | 1 | Jeździectwo | Specjalna | 58 | 0 | [Rydwan Shang](../encyklopedia/jednostki/rydwan-shang.md) |
| Łucznik akadyjski | Brąz | Dystans | 16 | 1 | Łucznictwo | Specjalna | 15.5 | 0 | [Łucznik akadyjski](../encyklopedia/jednostki/ucznik-akadyjski.md) |
| Miecznik galijski | Żelazo | Wręcz | 14 | 1 | Hutnictwo żelaza | Specjalna | 35 | 0 | [Miecznik galijski](../encyklopedia/jednostki/wojownik-celtycki.md) |
| Gaesatae | Żelazo | Wręcz | 14 | 1 | Obróbka żelaza | Specjalna | 31.5 | 0 | [Gaesatae](../encyklopedia/jednostki/gaesatae.md) |
| Rydwan celtycki | Żelazo | Flanka | 28 | 1 | Hutnictwo żelaza | Specjalna | 53 | 0 | [Rydwan celtycki](../encyklopedia/jednostki/rydwan-celtycki.md) |
| Wojownik germański | Żelazo | Wręcz | 16 (super) | 1 | Obróbka żelaza | Super | 37 | 50 | [Wojownik germański](../encyklopedia/jednostki/wojownik-germanski.md) |
| Berserker germański | Żelazo | Wręcz | 16 | 1 | Obróbka żelaza | Specjalna | 33 | 0 | [Berserker germański](../encyklopedia/jednostki/berserker-germanski.md) |
| Taran | Kamień | Oblężnicza | 14 | 1 | Obróbka drewna | Specjalna | 352.5 | 0 | [Taran](../encyklopedia/jednostki/taran.md) |
| Katapulta | Żelazo | Oblężnicza | 18 | 1 | Oblężnictwo | Specjalna | 128 | 0 | [Katapulta](../encyklopedia/jednostki/katapulta.md) |
| Wieża oblężnicza | Brąz | Oblężnicza | 20 | 1 | Brązownictwo | Specjalna | 451 | 0 | [Wieża oblężnicza](../encyklopedia/jednostki/wieza-obleznicza.md) |
| Wojownik tyrreński | Brąz | Wręcz | 15 | 1 | Brązownictwo | Specjalna | 33.5 | 0 | [Wojownik tyrreński](../encyklopedia/jednostki/wojownik-tyrrenski.md) |
| Wojownik szekelesz | Brąz | Wręcz | 14 | 1 | Brązownictwo | Specjalna | 32 | 50 | [Wojownik szekelesz](../encyklopedia/jednostki/wojownik-szekelesz.md) |

> **Przypis (weryfikacja 2026-07-23):** kolumna **Moc** to `fieldPower` z `units.json` — w poprzedniej wersji katalogu (rev. E) wartości pochodziły ze starszego snapshotu i były średnio o 20–100% niższe niż dziś (globalny rebalans jednostek między sesjami; nie zmiana z 2026-07-23). Opisy per-jednostka niżej (śródtytuły „###") **nie zostały jeszcze przeliczone jeden po drugim** — jeśli liczba w prozie różni się od tabeli powyżej, tabela jest aktualna. **Koszt w Manpower** (osobna pula, nie ludność miasta) — patrz Część VII §47.2; tu podano tylko koszt w złocie.

## Bonus vs Mount +50% — jednostki z włócznią

Decyzja Macieja **SPEAR** (2026-07-23): **każda** jednostka uzbrojona we włócznię/pikę dostaje **+50% obrażeń vs Mount** (kawaleria/rydwany), niezależnie od tego, czy jej `Typ` to `Spearman` czy `Falangite` — kryterium to broń, nie etykieta typu. Stan w danych: **12 jednostek**, wszystkie już na +50 (audyt „niespójne wartości u niektórych Spearmanów" z wieczora 2026-07-23 — **zamknięty**, poprawka `C-BTL-SPEAR` wdrożona tego samego dnia):

| Jednostka | Cywilizacja/kultura | Epoka | Typ |
|-----------|----------------------|-------|-----|
| Włócznik | (uniwersalna) | Brąz | Spearman |
| Włócznik sumeryjski | Sumerowie | Brąz | Spearman |
| Impi | Zulusi | Brąz | Spearman |
| Wojownik mykeński | Grecy | Brąz | Spearman |
| Wojownik szekelesz | Ludy Morza (barbarzyńcy Brązu) | Brąz | Spearman |
| Falanga | Grecy | Żelazo | Falangite |
| Triari | Rzymianie (super, stolica) | Żelazo | Spearman |
| Thorakites | Grecy | Żelazo | Spearman |
| iButho z iklwa | Zulusi | Żelazo | Spearman |
| Mur tarcz (Sargonid) | Sumerowie | Żelazo | Spearman |
| Piechota induska | Harappa | Brąz | Spearman |
| Strażnik bram Harappy | Harappa | Brąz | Spearman |
| Piechota hetycka | Hetyci | Brąz | Spearman |

**Wskazówka:** kontruj konnicę wroga włócznikami, nie mieczem — różnica +50% jest duża w auto-walce i w 3D.

## Nowe jednostki (2026-07-21+) — bez pełnego opisu Wiki

24 jednostki doszły wraz z podwojeniem rosteru cywilizacji do 15 typów (Część XIII §82). Statystyki poniżej są aktualne (`units.json`), ale **nie mają jeszcze** ani śródtytułu „###" z opisem fabularnym, ani karty w `docs/encyklopedia/jednostki/` — regeneracja katalogu (`gen-poradnik-batch.py` / `generate-encyklopedia.cjs`, Część XVII §102.4) to osobne zadanie.

| Jednostka | Cywilizacja | Epoka | Rola | Koszt ¤ | Tech | Klasa | Moc | Bonus vs Mount % |
|-----------|-------------|-------|------|---------|------|-------|-----|-------------------|
| Garnizon Harappy | Harappa | Żelazo | Wręcz | 18 | Hutnictwo żelaza | Specjalna | 30 | 0 |
| Piechota induska | Harappa | Brąz | Wręcz | 18 | Brązownictwo | Specjalna | 28 | 50 |
| Strażnik bram Harappy | Harappa | Brąz | Wręcz | 18 | Brązownictwo | Specjalna | 37 | 50 |
| Gwardia hetycka | Hetyci | Żelazo | Wręcz | 18 | Hutnictwo żelaza | Specjalna | 40 | 0 |
| Piechota hetycka | Hetyci | Brąz | Wręcz | 18 | Brązownictwo | Specjalna | 37 | 50 |
| Rydwan Kapadokijski | Hetyci | Brąz | Flanka | 34 | Jeździectwo | Specjalna | 35 | 0 |
| Drużynnik | Słowianie | Żelazo | Wręcz | 18 | Hutnictwo żelaza | Specjalna | 34.5 | 0 |
| Jeździec z oszczepami | Słowianie | Żelazo | Flanka | 26 | Hutnictwo żelaza | Specjalna | 32.5 | 0 |
| Gwardia Ishtar | Babilonia | Brąz | Wręcz | 18 | Brązownictwo | Specjalna | 39.5 | 0 |
| Piechota neobabilońska | Babilonia | Żelazo | Wręcz | 18 | Hutnictwo żelaza | Specjalna | 31 | 0 |
| Wojownik babiloński | Babilonia | Brąz | Wręcz | 18 | Brązownictwo | Specjalna | 28 | 0 |
| Konnica lancowa asyryjska | Asyria | Żelazo | Flanka | 32 | Hutnictwo żelaza | Specjalna | 39 | 0 |
| Konnica łucznicza asyryjska | Asyria | Żelazo | Flanka | 30 | Hutnictwo żelaza | Specjalna | 27 | 0 |
| Łucznik asyryjski | Asyria | Brąz | Dystans | 14 | Łucznictwo | Specjalna | 17 | 0 |
| Gwardia Tyreńska | Fenicjanie | Żelazo | Wręcz | 18 | Hutnictwo żelaza | Specjalna | 31 | 0 |
| Tyrski miecznik | Fenicjanie | Żelazo | Wręcz | 18 | Hutnictwo żelaza | Specjalna | 28 | 0 |
| Wojownik fenicki | Fenicjanie | Brąz | Wręcz | 18 | Brązownictwo | Specjalna | 23 | 0 |
| Thorakites | Grecja | Żelazo | Wręcz | 16 | Hutnictwo żelaza | Specjalna | 40 | 50 |
| Evocati | Rzym | Żelazo | Wręcz | 0 (super) | Hutnictwo żelaza | Super | 54.5 | 0 |
| iButho z iklwa | Zulu | Żelazo | Wręcz | 16 | Hutnictwo żelaza | Specjalna | 30.5 | 50 |
| Gwardzista z champi | Inkowie | Brąz | Wręcz | 18 | Brązownictwo | Specjalna | 44.5 | 0 |
| Wojownik z żelaznym khopesh | Egipt | Żelazo | Wręcz | 18 | Hutnictwo żelaza | Specjalna | 29.5 | 0 |
| Mur tarcz (Sargonid) | Sumer | Żelazo | Wręcz | 18 | Hutnictwo żelaza | Specjalna | 34 | 50 |
| Soldurii | Celtowie | Żelazo | Wręcz | 18 | Obróbka żelaza | Specjalna | 36 | 0 |

---

## Epoka Kamień (10 jednostek)

### Wojownik

**Wojownik** — wręcz, typ **Swordsman**. Rekrutacja: **10** ¤ i **1** mieszkańców. Utrzymanie **1** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Klasa: **Standardowa**. Moc w polu: **21.5**.


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **1** ¤/t × **10** tur = **10** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/wojownik.md`](../encyklopedia/jednostki/wojownik.md)

### Oszczepnik

**Oszczepnik** — dystans, typ **Distance**. Rekrutacja: **6** ¤ i **1** mieszkańców. Utrzymanie **1** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Klasa: **Standardowa**. Moc w polu: **10**. miotacz oszczepem; NISZA: tani, mocny z bliska; Atak_dyst wyższy niż łucznik; Zasięg=2


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **1** ¤/t × **10** tur = **10** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/oszczepnik.md`](../encyklopedia/jednostki/oszczepnik.md)

### Łucznik

**Łucznik** — dystans, typ **Distance**. Rekrutacja: **6** ¤ i **1** mieszkańców; technologia **Łucznictwo**. Utrzymanie **1** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Klasa: **Standardowa**. Moc w polu: **15**.


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **1** ¤/t × **10** tur = **10** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/ucznik.md`](../encyklopedia/jednostki/ucznik.md)

### Zwiadowca

**Zwiadowca** — wsparcie, typ **Civilian**. Rekrutacja: **8** ¤ i **1** mieszkańców. Utrzymanie **1** ¤/turę, **1** żywności/turę. Ruch na mapie: **6** heksów (wartość bazowa przed tempem świata); widok pola: **10** heksów. Klasa: **Standardowa**. Moc w polu: **3.5**.


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **1** ¤/t × **10** tur = **10** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/zwiadowca.md`](../encyklopedia/jednostki/zwiadowca.md)

### Oszczepnik Zulu (Izijula)

**Oszczepnik Zulu (Izijula)** — dystans, typ **Distance**. Rekrutacja: **20** ¤ i **1** mieszkańców. Utrzymanie **1** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Jednostka **specjalna** cywilizacji **Zulusi**. Moc w polu: **13.5**. jednostka specjalna; MOCNY DYSTANS — fundament siły Zulusów; wyspecjalizowany oszczepnik (assegai/izijula); duży zapas pocisków; Zulusi: brak rydwanów


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **1** ¤/t × **10** tur = **10** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/oszczepnik-zulu-izijula.md`](../encyklopedia/jednostki/oszczepnik-zulu-izijula.md)

### Wojownik z maczugą (Chaska)

**Wojownik z maczugą (Chaska)** — wręcz, typ **Offensive**. Rekrutacja: **26** ¤ i **1** mieszkańców. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **3** heksów. Jednostka **specjalna** cywilizacji **Inkowie**. Moc w polu: **27**. gwiaździsta maczuga, mocna piechota wręcz, bardzo wysokie morale, walczy do śmierci


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/wojownik-z-maczuga-chaska.md`](../encyklopedia/jednostki/wojownik-z-maczuga-chaska.md)

### Oszczepnik (Estólica)

**Oszczepnik (Estólica)** — dystans, typ **Distance**. Rekrutacja: **9** ¤ i **1** mieszkańców. Utrzymanie **1** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Jednostka **specjalna** cywilizacji **Inkowie**. Moc w polu: **10**. inkaski oszczepnik (estólica/atlatl); dystans krótki


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **1** ¤/t × **10** tur = **10** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/oszczepnik-estolica.md`](../encyklopedia/jednostki/oszczepnik-estolica.md)

### Łucznik egipski

**Łucznik egipski** — dystans, typ **Distance**. Rekrutacja: **14** ¤ i **1** mieszkańców; technologia **Łucznictwo**. Utrzymanie **1** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Jednostka **specjalna** cywilizacji **Egipt**. Moc w polu: **13.5**. propozycja; jednostka specjalna; łuk kompozytowy (łuk refleksyjny); silniejszy dystans niż standardowy łucznik


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **1** ¤/t × **10** tur = **10** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/ucznik-egipski.md`](../encyklopedia/jednostki/ucznik-egipski.md)

### Łucznik sumeryjski

**Łucznik sumeryjski** — dystans, typ **Distance**. Rekrutacja: **9** ¤ i **1** mieszkańców; technologia **Łucznictwo**. Utrzymanie **1** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Jednostka **specjalna** cywilizacji **Sumerowie**. Moc w polu: **10**. propozycja; jednostka specjalna; łucznik pieszny z łukiem kompozytowym; solidny dystans, fundament armii sumeryjskiej


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **1** ¤/t × **10** tur = **10** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/ucznik-sumeryjski.md`](../encyklopedia/jednostki/ucznik-sumeryjski.md)

### Taran

**Taran** — oblężnicza, typ **Siege**. Rekrutacja: **14** ¤ i **1** mieszkańców. Utrzymanie **1** ¤/turę, **1** żywności/turę. Ruch na mapie: **1** heksów. Klasa: **Specjalna**. Moc w polu: **177.5**. Machina oblężnicza; łamie BRAMĘ i mur (wysokie Przebicie/Uderzenie), słaba vs jednostki; budowana podczas oblężenia (1 tura); niezłomny (machina nie routuje)


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **1** ¤/t × **10** tur = **10** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/taran.md`](../encyklopedia/jednostki/taran.md)

## Epoka Brąz (31 jednostek)

### Procarz

**Procarz** — dystans, typ **Distance**. Rekrutacja: **8** ¤ i **1** mieszkańców. Utrzymanie **1** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Klasa: **Standardowa**. Moc w polu: **10**. proca; krótki-średni zasięg; standardowa jednostka dystansowa Kamień


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **1** ¤/t × **10** tur = **10** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/procarz.md`](../encyklopedia/jednostki/procarz.md)

### Włócznik

**Włócznik** — wręcz, typ **Spearman**. Rekrutacja: **16** ¤ i **1** mieszkańców; technologia **Brązownictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Klasa: **Standardowa**. Moc w polu: **36**.


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/w-ocznik.md`](../encyklopedia/jednostki/w-ocznik.md)

### Wojownik z mieczem i tarczą

**Wojownik z mieczem i tarczą** — wręcz, typ **Swordsman**. Rekrutacja: **16** ¤ i **1** mieszkańców; technologia **Brązownictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Klasa: **Standardowa**. Moc w polu: **32**.


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/wojownik-z-mieczem-i-tarcza.md`](../encyklopedia/jednostki/wojownik-z-mieczem-i-tarcza.md)

### Rydwan (woły)

**Rydwan (woły)** — flanka, typ **Mount**. Rekrutacja: **30** ¤ i **1** mieszkańców; technologia **Koło**. Utrzymanie **3** ¤/turę, **1** żywności/turę. Ruch na mapie: **3** heksów. Klasa: **Standardowa**. Moc w polu: **40**. wczesny rydwan na wolach


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **3** ¤/t × **10** tur = **30** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/rydwan-wo-y.md`](../encyklopedia/jednostki/rydwan-wo-y.md)

### Konnica

**Konnica** — flanka, typ **Mount**. Rekrutacja: **22** ¤ i **1** mieszkańców; technologia **Sztuka wojenna**. Utrzymanie **3** ¤/turę, **1** żywności/turę. Ruch na mapie: **4** heksów. Klasa: **Standardowa**. Moc w polu: **42**. wymaga konia (Uderzenie do potwierdzenia)


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **3** ¤/t × **10** tur = **30** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/konnica.md`](../encyklopedia/jednostki/konnica.md)

### Galera

**Galera** — morska, typ **Swordsman**. Rekrutacja: **18** ¤ i **1** mieszkańców; technologia **Żegluga**. Utrzymanie **3** ¤/turę, **1** żywności/turę. Ruch na mapie: **4** heksów. Klasa: **Standardowa**. Moc w polu: **19**. jednostka morska (Uderzenie do potwierdzenia)


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **3** ¤/t × **10** tur = **30** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/galera.md`](../encyklopedia/jednostki/galera.md)

### Falanga

**Falanga** — wręcz, typ **Falangite**. Rekrutacja: **18** ¤ i **1** mieszkańców; technologia **Brązownictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **1** heksów. Jednostka **specjalna** cywilizacji **Grecka**. Moc w polu: **58.5**. najlepsza Obrona frontalna / anty-szarża


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/falanga.md`](../encyklopedia/jednostki/falanga.md)

### Hieros Lochos (Święty Zastęp)

**Hieros Lochos (Święty Zastęp)** — wręcz, typ **Swordsman**. Rekrutacja: **0** ¤ i **1** mieszkańców. Utrzymanie **0** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Jednostka **super** cywilizacji **Grecka**. Moc w polu: **52.5**. propozycja — do akceptacji; max 1, bezpłatna, stolica, respawn


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **0** ¤/t × **10** tur = **0** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/hieros-lochos-swiety-zastep.md`](../encyklopedia/jednostki/hieros-lochos-swiety-zastep.md)

### Jeździec chiński

**Jeździec chiński** — flanka, typ **Mount**. Rekrutacja: **28** ¤ i **1** mieszkańców; technologia **Sztuka wojenna**. Utrzymanie **3** ¤/turę, **1** żywności/turę. Ruch na mapie: **4** heksów. Jednostka **specjalna** cywilizacji **Chińczycy**. Moc w polu: **34.5**. jednostka specjalna; chińska konnica szybkiego uderzenia (Xiongnu styl); silniejsza od standardowej konnicy; wymaga Konia i tech Sztuka wojenna


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **3** ¤/t × **10** tur = **30** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/jezdziec-chinski.md`](../encyklopedia/jednostki/jezdziec-chinski.md)

### Hu Ben Wei (Gwardia Tygrysa)

**Hu Ben Wei (Gwardia Tygrysa)** — wręcz, typ **Swordsman**. Rekrutacja: **0** ¤ i **1** mieszkańców. Utrzymanie **0** ¤/turę, **1** żywności/turę. Ruch na mapie: **3** heksów. Jednostka **super** cywilizacji **Chińczycy**. Moc w polu: **51**. propozycja — do akceptacji; max 1, bezpłatna, stolica, respawn


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **0** ¤/t × **10** tur = **0** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/hu-ben-wei-gwardia-tygrysa.md`](../encyklopedia/jednostki/hu-ben-wei-gwardia-tygrysa.md)

### Impi

**Impi** — wręcz, typ **Spearman**. Rekrutacja: **16** ¤ i **1** mieszkańców; technologia **Brązownictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **4** heksów. Jednostka **specjalna** cywilizacji **Zulusi**. Moc w polu: **29.5**. jednostka specjalna; szybka piechota włócznicza (iklwa); SŁABSZA w zwarciu ale TAŃSZA — siła Zulusów = łucznicy; Zulusi: brak rydwanów


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/impi.md`](../encyklopedia/jednostki/impi.md)

### uThulwana (Białe Tarcze)

**uThulwana (Białe Tarcze)** — wręcz, typ **Swordsman**. Rekrutacja: **0** ¤ i **1** mieszkańców. Utrzymanie **0** ¤/turę, **1** żywności/turę. Ruch na mapie: **4** heksów. Jednostka **super** cywilizacji **Zulusi**. Moc w polu: **50.5**. propozycja — do akceptacji; max 1, bezpłatna, stolica, respawn


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **0** ¤/t × **10** tur = **0** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/uthulwana-bia-e-tarcze.md`](../encyklopedia/jednostki/uthulwana-bia-e-tarcze.md)

### Wojownik z toporem

**Wojownik z toporem** — wręcz, typ **Offensive**. Rekrutacja: **18** ¤ i **1** mieszkańców; technologia **Brązownictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Jednostka **specjalna** cywilizacji **Inkowie**. Moc w polu: **26.5**. inkaski bojownik z toporem z brązu; zastępuje standardowego wojownika z mieczem


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/wojownik-z-toporem.md`](../encyklopedia/jednostki/wojownik-z-toporem.md)

### Procarz (Huaracoc)

**Procarz (Huaracoc)** — dystans, typ **Distance**. Rekrutacja: **8** ¤ i **1** mieszkańców. Utrzymanie **1** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Jednostka **specjalna** cywilizacji **Inkowie**. Moc w polu: **10**. inkaski procarz (huaraca); krótki-średni zasięg; dystans


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **1** ¤/t × **10** tur = **10** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/procarz-huaracoc.md`](../encyklopedia/jednostki/procarz-huaracoc.md)

### Królewska Gwardia

**Królewska Gwardia** — wręcz, typ **Swordsman**. Rekrutacja: **0** ¤ i **1** mieszkańców. Utrzymanie **0** ¤/turę, **1** żywności/turę. Ruch na mapie: **3** heksów. Jednostka **super** cywilizacji **Inkowie**. Moc w polu: **52**. max 1 sztuka; stacjonuje w stolicy; po utracie stolicy odradza się w nowej; start jako nowa jednostka w Brązie; bezpłatna (Koszt=0)


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **0** ¤/t × **10** tur = **0** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/krolewska-gwardia.md`](../encyklopedia/jednostki/krolewska-gwardia.md)

### Rydwan konny

**Rydwan konny** — flanka, typ **Mount**. Rekrutacja: **28** ¤ i **1** mieszkańców; technologia **Jeździectwo**. Utrzymanie **3** ¤/turę, **1** żywności/turę. Ruch na mapie: **4** heksów. Klasa: **Standardowa**. Moc w polu: **40**. rydwan na koniach; wymaga dostępu do Konia; szybszy od rydwanu na wołach


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **3** ¤/t × **10** tur = **30** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/rydwan-konny.md`](../encyklopedia/jednostki/rydwan-konny.md)

### Rydwan egipski

**Rydwan egipski** — flanka, typ **Mount**. Rekrutacja: **32** ¤ i **1** mieszkańców; technologia **Jeździectwo**. Utrzymanie **3** ¤/turę, **1** żywności/turę. Ruch na mapie: **5** heksów. Jednostka **specjalna** cywilizacji **Egipt**. Moc w polu: **41.5**. propozycja; RYDWAN-ŁUCZNICY — słabszy w zwarciu, silny dystans; załoga: woźnica+łucznik; duży zapas strzał


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **3** ¤/t × **10** tur = **30** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/rydwan-egipski.md`](../encyklopedia/jednostki/rydwan-egipski.md)

### Wojownik z khopesh

**Wojownik z khopesh** — wręcz, typ **Swordsman**. Rekrutacja: **18** ¤ i **1** mieszkańców; technologia **Brązownictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Jednostka **specjalna** cywilizacji **Egipt**. Moc w polu: **27.5**. propozycja; jednostka specjalna; zakrzywiony miecz z brązu (khopesh); lepszy atak wręcz niż standardowy wojownik


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/wojownik-z-khopesh.md`](../encyklopedia/jednostki/wojownik-z-khopesh.md)

### Medżaj (Gwardia Faraona)

**Medżaj (Gwardia Faraona)** — dystans (łucznik), typ **Swordsman**. Rekrutacja: **0** ¤ i **1** mieszkańców. Utrzymanie **0** ¤/turę, **1** żywności/turę. Ruch na mapie: **3** heksów. Jednostka **super** cywilizacji **Egipt**. Moc w polu: **65**. propozycja; max 1, bezpłatna, stolica, respawn; elitarna gwardia faraona (Nubia); łucznik (łuk); w zwarciu krótkie włócznie, pałki i sztylety; rola dystansowa


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **0** ¤/t × **10** tur = **0** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/medzaj-gwardia-faraona.md`](../encyklopedia/jednostki/medzaj-gwardia-faraona.md)

### Rydwan sumeryjski

**Rydwan sumeryjski** — flanka, typ **Mount**. Rekrutacja: **38** ¤ i **1** mieszkańców; technologia **Jeździectwo**. Utrzymanie **3** ¤/turę, **1** żywności/turę. Ruch na mapie: **4** heksów. Jednostka **specjalna** cywilizacji **Sumerowie**. Moc w polu: **40.5**. propozycja; MOCNY i DROGI — jedne z najlepszych rydwanów starożytności; ciężki rydwan bojowy; silne uderzenie szarżą; wytrzymałość Health=95


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **3** ¤/t × **10** tur = **30** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/rydwan-sumeryjski.md`](../encyklopedia/jednostki/rydwan-sumeryjski.md)

### Włócznik sumeryjski

**Włócznik sumeryjski** — wręcz, typ **Spearman**. Rekrutacja: **18** ¤ i **1** mieszkańców; technologia **Brązownictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Jednostka **specjalna** cywilizacji **Sumerowie**. Moc w polu: **31**. propozycja; jednostka specjalna; ciężka piechota włócznicza z brązową tarczą; lepszy pancerz i Obrona niż standardowy włócznik


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/w-ocznik-sumeryjski.md`](../encyklopedia/jednostki/w-ocznik-sumeryjski.md)

### Gwardia Królewska Sumeru

**Gwardia Królewska Sumeru** — wręcz, typ **Swordsman**. Rekrutacja: **0** ¤ i **1** mieszkańców. Utrzymanie **0** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Jednostka **super** cywilizacji **Sumerowie**. Moc w polu: **52.5**. propozycja; max 1, bezpłatna, stolica, respawn; elitarna gwardia królewska (qurubuti); ciężka piechota opancerzona; najsilniejsza jednostka piesza


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **0** ¤/t × **10** tur = **0** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/gwardia-krolewska-sumeru.md`](../encyklopedia/jednostki/gwardia-krolewska-sumeru.md)

### Wojownik mykeński

**Wojownik mykeński** — wręcz, typ **Swordsman**. Rekrutacja: **18** ¤ i **1** mieszkańców; technologia **Brązownictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Jednostka **specjalna** cywilizacji **Grecka**. Moc w polu: **27.5**. NOWA; jednostka specjalna mykeńska; tarcza wieżowa/ósemkowa + hełm z kłów dzika + długa włócznia, brąz; piechota uderzeniowa epoki brązu


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/wojownik-mykenski.md`](../encyklopedia/jednostki/wojownik-mykenski.md)

### Rydwan mykeński

**Rydwan mykeński** — flanka, typ **Mount**. Rekrutacja: **30** ¤ i **1** mieszkańców; technologia **Jeździectwo**. Utrzymanie **3** ¤/turę, **1** żywności/turę. Ruch na mapie: **4** heksów. Jednostka **specjalna** cywilizacji **Grecka**. Moc w polu: **39.5**. NOWA; mykeński rydwan bojowy na 2 konie; załoga woźnica + wojownik z włócznią; mobilna flanka epoki brązu


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **3** ¤/t × **10** tur = **30** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/rydwan-mykenski.md`](../encyklopedia/jednostki/rydwan-mykenski.md)

### Wojownik Sherden

**Wojownik Sherden** — wręcz, typ **Swordsman**. Rekrutacja: **18** ¤ i **1** mieszkańców; technologia **Brązownictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Klasa: **Specjalna**. Moc w polu: **28.5**. NOWA; Ludy Morza (region śródziemnomorski); rogaty hełm + okrągła tarcza + prosty miecz z brązu; najemna piechota uderzeniowa


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/wojownik-sherden.md`](../encyklopedia/jednostki/wojownik-sherden.md)

### Halabardnik Shang

**Halabardnik Shang** — wręcz, typ **Swordsman**. Rekrutacja: **18** ¤ i **1** mieszkańców; technologia **Brązownictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Jednostka **specjalna** cywilizacji **Chińczycy**. Moc w polu: **30**. NOWA; chiński halabardnik dynastii Shang; sztylet-topór (ge) osadzony na drzewcu; lamelarny pancerz lakier-czerwony + chiński hełm; broń drzewcowa wręcz


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/halabardnik-shang.md`](../encyklopedia/jednostki/halabardnik-shang.md)

### Rydwan Shang

**Rydwan Shang** — flanka, typ **Mount**. Rekrutacja: **32** ¤ i **1** mieszkańców; technologia **Jeździectwo**. Utrzymanie **3** ¤/turę, **1** żywności/turę. Ruch na mapie: **4** heksów. Jednostka **specjalna** cywilizacji **Chińczycy**. Moc w polu: **43**. NOWA; ciężki rydwan dynastii Shang na 2 konie; załoga 3 (woźnica + halabardnik ge + łucznik); platforma dowodzenia


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **3** ¤/t × **10** tur = **30** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/rydwan-shang.md`](../encyklopedia/jednostki/rydwan-shang.md)

### Łucznik akadyjski

**Łucznik akadyjski** — dystans, typ **Distance**. Rekrutacja: **16** ¤ i **1** mieszkańców; technologia **Łucznictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Jednostka **specjalna** cywilizacji **Sumerowie**. Moc w polu: **13.5**. NOWA; łucznik akadyjski z łukiem kompozytowym; hełm stożkowy + szata; silny dystans imperium akadyjskiego


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/ucznik-akadyjski.md`](../encyklopedia/jednostki/ucznik-akadyjski.md)

### Wieża oblężnicza

**Wieża oblężnicza** — oblężnicza, typ **Siege**. Rekrutacja: **20** ¤ i **1** mieszkańców; technologia **Brązownictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **1** heksów. Klasa: **Specjalna**. Moc w polu: **226**. Machina oblężnicza; umożliwia piechocie wejście NA MUR (pomost przez blanki), sama nie atakuje; osłona; budowana podczas oblężenia (1 tura); niezłomny


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/wieza-obleznicza.md`](../encyklopedia/jednostki/wieza-obleznicza.md)

### Wojownik tyrreński

**Wojownik tyrreński** — wręcz, typ **Offensive**. Rekrutacja: **15** ¤ i **1** mieszkańców; technologia **Brązownictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Jednostka **specjalna** cywilizacji **Rzymska**. Moc w polu: **27.5**. Lud Morza z Italii (Tursza/Teresz, przodkowie Etrusków); abordazowy przelamujacy — TOPOR/tasak + okragla tarcza; broda, spiczasty helm, medalion


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/wojownik-tyrrenski.md`](../encyklopedia/jednostki/wojownik-tyrrenski.md)

### Wojownik szekelesz

**Wojownik szekelesz** — wręcz, typ **Spearman**. Rekrutacja: **14** ¤ i **1** mieszkańców; technologia **Brązownictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Jednostka **specjalna** cywilizacji **Rzymska**. Moc w polu: **25**. Lud Morza z poludniowej Italii (Szekelesz); wlocznia + okragla tarcza, helm z opaska/fredzlami


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/wojownik-szekelesz.md`](../encyklopedia/jednostki/wojownik-szekelesz.md)

## Epoka Żelazo (8 jednostek)

### Hastati

**Hastati** — wręcz, typ **Swordsman**. Rekrutacja: **18** ¤ i **1** mieszkańców; technologia **Brązownictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Jednostka **specjalna** cywilizacji **Rzymska**. Moc w polu: **58.5**. silna zbalansowana piechota; pilum — 2 rzuty przed zwarciem

**Zasięg wręcz:** 1 heks · **Rzut:** siła 6, 2 pociski; po wyczerpaniu pocisków walczy wręcz.


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/hastati.md`](../encyklopedia/jednostki/hastati.md)

### Triari

**Triari** — wręcz, typ **Swordsman**. Rekrutacja: **0** ¤ i **1** mieszkańców. Utrzymanie **0** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Jednostka **super** cywilizacji **Rzymska**. Moc w polu: **51.5**. propozycja — do akceptacji; max 1, bezpłatna, stolica, respawn


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **0** ¤/t × **10** tur = **0** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/triari.md`](../encyklopedia/jednostki/triari.md)

### Miecznik galijski

> **[Zmiana nazwy 2026-07-23]** dawniej „Wojownik celtycki" w tym katalogu — `units.json` dziś nie ma jednostki o tej nazwie; najbliższy odpowiednik (piechota mieczowa Celtów w Żelazie, zastępuje „Wojownik z mieczem i tarczą") to **Miecznik galijski**, staty poniżej z bieżących danych.

**Miecznik galijski** — wręcz, typ **Swordsman**. Rekrutacja: **14** ¤ i **1** mieszkańców (koszt Manpower osobno, Część VII §47.2); technologia **Hutnictwo żelaza**. Utrzymanie **1** ¤/turę, **1** żywności/turę. Ruch na mapie: **3** heksów. Jednostka **specjalna** cywilizacji **Celtowie**. Moc w polu: **35**. Ofensywna piechota galijska; długi miecz + szarża; uzupełnienie linii Celtów (uzasadnienie z `units.json` „Uwagi").


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/wojownik-celtycki.md`](../encyklopedia/jednostki/wojownik-celtycki.md)

### Gaesatae

**Gaesatae** — wręcz, typ **Swordsman**. Rekrutacja: **14** ¤ i **1** mieszkańców; technologia **Brązownictwo**. Utrzymanie **1** ¤/turę, **1** żywności/turę. Ruch na mapie: **3** heksów. Jednostka **specjalna** cywilizacji **Celtowie**. Moc w polu: **31.5**. NOWA; nadzy celtyccy wojownicy szturmowi; walczą prawie nago z torciem; najpierw rzucają oszczepami (gaesa), potem walczą długim mieczem z dużą tarczą; bez pancerza; berserk-szarża, bardzo wysokie morale, niemal zerowa obrona

**Zasięg wręcz:** 1 heks · **Rzut:** siła 4, 4 pociski; po wyczerpaniu pocisków walczy wręcz.


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **1** ¤/t × **10** tur = **10** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/gaesatae.md`](../encyklopedia/jednostki/gaesatae.md)

### Rydwan celtycki

**Rydwan celtycki** — flanka, typ **Mount**. Rekrutacja: **28** ¤ i **1** mieszkańców; technologia **Jeździectwo**. Utrzymanie **3** ¤/turę, **1** żywności/turę. Ruch na mapie: **4** heksów. Jednostka **specjalna** cywilizacji **Celtowie**. Moc w polu: **40**. NOWA; lekki celtycki rydwan bojowy na 2 konie; woźnica + wojownik z oszczepami/mieczem; szybka harcownicza flanka


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **3** ¤/t × **10** tur = **30** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/rydwan-celtycki.md`](../encyklopedia/jednostki/rydwan-celtycki.md)

### Wojownik germański

**Wojownik germański** — wręcz, typ **Swordsman**. Rekrutacja: **16** ¤ i **1** mieszkańców; technologia **Brązownictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **3** heksów. Jednostka **specjalna** cywilizacji **Germanie**. Moc w polu: **37**. NOWA; germański wojownik z frameą (krótka włócznia do pchnięcia i rzutu) + okrągła/heksagonalna tarcza drewniano-skórzana; futrzany płaszcz, mało/brak pancerza; walka w lesie i zasadzki

**Zasięg wręcz:** 1 heks · **Rzut:** siła 4, 4 pociski; po wyczerpaniu pocisków walczy wręcz.


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/wojownik-germanski.md`](../encyklopedia/jednostki/wojownik-germanski.md)

### Berserker germański

**Berserker germański** — wręcz, typ **Swordsman**. Rekrutacja: **16** ¤ i **1** mieszkańców; technologia **Brązownictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **3** heksów. Jednostka **specjalna** cywilizacji **Germanie**. Moc w polu: **27**. NOWA; germański berserk; obnażona pierś, skóra wilka/niedźwiedzia (łeb zwierzęcia na głowie), topór lub miecz, bez tarczy; szał bojowy (+Atak, −Obrona)


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/berserker-germanski.md`](../encyklopedia/jednostki/berserker-germanski.md)

### Katapulta

**Katapulta** — oblężnicza, typ **Siege**. Rekrutacja: **18** ¤ i **1** mieszkańców; technologia **Oblężnictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **1** heksów. Klasa: **Specjalna**. Moc w polu: **67.5**. Machina oblężnicza dystansowa (Żelazo); burzy mur/bramę z dystansu; budowana w Warsztacie obleżniczym w mieście (maWarsztatOblezniczy), dołączana do armii przed oblężeniem — NIE in-siege; niezłomny


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/katapulta.md`](../encyklopedia/jednostki/katapulta.md)

## Epoka Średniowiecze (1 jednostek)

> **[NIEAKTUALNE — brak w units.json, 2026-07-23]** Sekcja opisuje jednostkę **Kusznik** i epokę „Średniowiecze" — żadne z nich nie istnieje w dzisiejszych danych gry (`gra/data/units.json` ma tylko epoki Kamień/Brąz/Żelazo; Kusznik usunięty 2026-07-10, patrz `dyspozycje/DRZEWKO-TECH-FIX.md`). Treść poniżej zostawiona bez zmian jako zapis historyczny.

### Kusznik

**Kusznik** — dystans, typ **Distance**. Rekrutacja: **20** ¤ i **1** mieszkańców; technologia **Brązownictwo**. Utrzymanie **2** ¤/turę, **1** żywności/turę. Ruch na mapie: **2** heksów. Jednostka **standardowa** cywilizacji **Chińczycy**. Moc w polu: **16.5**. jednostka specjalna (lepsza piechota dystansowa); na razie informacyjny


### Przykład liczbowy

Koszt **20** pracy przy **7** pracy/t na budynki (70%) → **~2** tury budowy.
Bonus **+2 żywność** — przy **4** polach w okolicy suma skalowana liniowo z przypisaniem pól.
Utrzymanie **2** ¤/t × **10** tur = **20** ¤ — uwzględnij w bilansie skarbca.
→ [`docs/encyklopedia/jednostki/_archiwum/kusznik.md`](../encyklopedia/jednostki/_archiwum/kusznik.md)

---

*Wygenerowano z `units.json` · zweryfikowano ręcznie 2026-07-23 (73 jednostki, Bonus vs Mount, Miecznik galijski) · dopisano 2026-07-24: wzmianka o realnym poborze Surowca (Brąz/Żelazo) z magazynu państwa przy rekrutacji, patrz Część VII §47.2a · pierwotnie rev. E · 2026-07-03*