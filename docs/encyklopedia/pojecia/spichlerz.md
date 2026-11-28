# Spichlerz (mechanika państwa)

## Metadane

| id | `spichlerz-mech` |
| tytuł | Spichlerz — zapasy i wzrost |
| kategoria | Miasto i społeczeństwo |
| poradnik_ref | Część VI §39 · budynek → `budynki/spichlerz.md` |

---

## Wiki‑S

**Spichlerz** zmienia dwie rzeczy: po awansie ludności zostaje **50% bufora** wzrostu (bez niego → **0%**), oraz żywność z suwaka **wojsko** trafia do **zapasów państwa** (format **X / 100×liczba Spichlerzy** na pasku mapy).

---

## Wiki‑M

### Bez Spichlerza w imperium

- Bufor wzrostu **zeruje się** po +1 mieszkaniec.  
- Udział suwaka na wojsko **przepada** co turę (nie magazynujesz).  
- Rekrutacja **nigdy** nie jest blokowana brakiem zapasów.

### Ze Spichlerzem (≥1 w imperium)

- Po awansie zostaje **50%** bufora (normal).  
- Zapasy państwa rosną z produkcji (suwak żywności **30% wojsko** domyślnie).  
- Pojemność: **100 × N** Spichlerzy (normal).  
- Wojsko przy zapasach **&lt;0**: od **3. kolejnej tury** z ujemnym zapasem **−8%** max HP/t (Normalny; Łatwy −6%, Trudny −10%). Osłabienie ×0,75 w walce działa już od pierwszej tury.

### Skarbiec nie poniżej zera po turze (od tury 1)

Skarbiec państwa (złoto) nie może zakończyć tury poniżej zera (decyzja właściciela 2026-11-13, wariant A). Żywność tego nie dotyczy (R-WEB-STARVATION-IMPL-Q44A, Q42=C): zapas żywności poniżej zera nie blokuje tury gracza, tylko daje głód wojska. Zasady:
- **Od tury 1**: blokada „Zakończ turę” liczy się z prognozy po zakończeniu tury (nie ze stanu obecnego). Brak wyjątku tur 1–10 dla gracza (R-WEB-ECON-END-TURN-GATE-PROJECTION-ONLY-FROM-TURN1-Q1). Równoważenie AI nie zostało zmienione w tym temacie.
- **Gracz**: blokada „Zakończ turę” zależy wyłącznie od prognozy **skarbca** PO reakcji automatu zarządzania. Żywność nie blokuje końca tury gracza; Auto-Żywienie nadal obniża racje miast przed końcem tury, ale nie decyduje o blokadzie. Gdy prognoza skarbca jest poniżej zera i gracz ma realną niewykorzystaną dźwignię (podatek, rozwiązanie jednostki), przycisk jest zablokowany, a tooltip podaje prognozę „po zakończeniu tury” i dźwignie — także wtedy, gdy samo użycie dźwigni nie wystarczy (wynik niesie wtedy flagę „niewystarczające”). Tooltip podaje też najmniejsze podniesienie podatku (kroki 10 pkt %, kosztem Nauki), przy którym skarbiec po turze wyjdzie co najmniej na zero; dla pieniędzy nie ma żadnego automatu. Gdy żadnej dźwigni nie ma, tura nie jest blokowana (brak zakleszczenia). Stan obecny ujemny przy prognozie ≥ 0 nie blokuje tury.
- **AI**: plan równoważenia (najpierw tańsze środki, bez eliminacji cywilizacji, `planAiBalance` w `no-negative-stocks.ts`) jest wywoływany przed końcem tury przez `decideAiOwnerBalance` (`main.ts`, `nnsAiPreTickBalance`) od tury 1 (`NNS_AI_BALANCE_TURN_MIN = 1`).

Kod: `gra/src/game/no-negative-stocks.ts`, `main.ts` (`nnsGateForPlayer`, `decideEndTurnGate`).

### SP1–SP6 (Maciej 2026-07-01)

| ID | Ustalenie |
|----|-----------|
| SP1 | Model hybrydowy zatwierdzony |
| SP2 | 50% bufora po wzroście |
| SP3 | Wystarczy **1** Spichlerz w imperium |
| SP4 | Nazwa UI: **Spichlerz** |
| SP5 | Domyślnie suwak **70/30** rozwój/wojsko |
| SP6 | (playtest sign-off) |

---

## Przykład liczbowy

**Miasto A:** pop **3**, bufor **66/68** (próg = 20 + 3×16 = **68**). Suwak żywności **70% rozwój / 30% wojsko**. Miasto produkuje **12 żywności/t**.

- Na rozwój: 12 × 0,7 = **8,4** → bufor  
- Na wojsko: 12 × 0,3 = **3,6** → 📦 tylko **ze Spichlerzem**

**Awans 3→4 (BEZ Spichlerza):** bufor 68→**0**. Tracisz postęp; 3,6 żywności/t na wojsko **przepada**.

**Awans 3→4 (ZE Spichlerzem):** bufor 68→**34** (50%). Wojsko: **3,6/t** → zapasy (np. 45/100 → 48,6/100).

**Drugi Spichlerz:** limit **200** (100×2). Przy nadprodukcji **+15/t** na wojsko, pełny magazyn w **~10 tur** — potem nadwyżka przepada (planuj konsumpcję wojska).

**Koszt budynku:** 20 pracy, +2 żywności/t poz.1 — budowa ok. **2 tury** przy 10 pracy/t na budynki.

---

## Poradnik‑L

→ `docs/PORADNIK-GRACZA/06-miasto-spoleczenstwo.md` §39 · karta budynku: `encyklopedia/budynki/spichlerz.md`

---

Zobacz też: [Osłabienie w bitwie — głód wojska i deficyt złota](oslabienie-glod-deficyt.md).
