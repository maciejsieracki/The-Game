# R-WEB-POPULATION-GROWTH-CIV-ERA-BALANCE-Q1 — decyzja właściciela

**Data:** 2026-12-01  
**Status:** ZATWIERDZONE DO WDROŻENIA  
**Zakres:** bonus wzrostu ludności cywilizacji według epoki oraz bonus poziomu trudności dla gracza.

## Zatwierdzona tabela

Wartości są punktami procentowymi dodawanymi do WZROST% miasta na turę.

| Cywilizacje | Kamień | Brąz | Żelazo |
|---|---:|---:|---:|
| Grecy, Rzymianie, Inkowie, Zulusi, Celtowie, Germanie, Hetyci, Słowianie, Babilonia, Asyria, Fenicjanie | +1 | +2 | +3 |
| Egipt, Chińczycy, Harappa, Sumer | +2 | +3 | +4 |

Żadna cywilizacja nie ma ujemnego bonusu wzrostu. Ta tabela zastępuje wcześniejsze wartości `lud_wzrost_proc`; nie należy ich mnożyć przez trudność.

## Bonus trudności gracza

Miasta ludzkich właścicieli, także wszystkich foteli hotseat, otrzymują dodatkowo:

| Trudność | Bonus |
|---|---:|
| Łatwa | +2 p.p. |
| Normalna | +1 p.p. |
| Trudna | 0 p.p. |

Bonus trudności dotyczy tylko ludzkich właścicieli. AI otrzymuje tabelę cywilizacji i epoki bez dodatkowej premii trudności. Nieznane typy właścicieli, w tym państwa-miasta i barbarzyńcy bez wpisu w tabeli, otrzymują 0 p.p. bonusu cywilizacji.

## Granice zmian

- Bonus nalicza się w obliczeniu tempa, a faktyczna zmiana populacji nadal następuje wyłącznie w nakarmionym mieście.
- Limity ludności pozostają bez zmian.
- Pozostałe składniki wzrostu i mechanika wyżywienia pozostają bez zmian.
