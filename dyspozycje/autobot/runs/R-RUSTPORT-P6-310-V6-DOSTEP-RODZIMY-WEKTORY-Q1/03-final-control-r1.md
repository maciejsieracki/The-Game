# #310 V6 · Final Control r1/5 · wektory natywnego dostępu

**Werdykt: PASS — spełniono bramki wektorów WEB; brak zarzutów (`[]`).** Kontrola dispatchu `55e099b2e1cd4ee44991ed5a07e8f3c5125a9eeb`, pakietu pomiarów `1cb0119b7e75b58d97649f12b0db928a07b0f56b` i kompletu do kontroli `1e7d937bf3b586c3f5acd5df937086aabcfde35c`. Repo `The-Game` pozostało bez zmian. Nie uruchamiano Cargo ani Rust.

## Niezależne odtworzenie

Skopiowałem oba skrypty do `final/replay/` i uruchomiłem je na Node `v24.22.3` przeciw lokalnemu repozytorium. Oba czyste przebiegi zakończyły się kodem `0`. Skrypty odczytują pliki przez `git show` z WEB pinu `07d2fbd72f758705f8e1d59cc4968027ffbafe75`; JSON-y odtwarzają źródłowe blob SHA-1 i SHA-256 z tego pinu. Kontrole wersji lokalnych plików Operatora potwierdziły, że wszystkie sześć artefaktów (dwa skrypty, dwa JSON-y i dwa logi) mają identyczne Git blob SHA-1 jak pliki w pakiecie `1cb0119b7e75b58d97649f12b0db928a07b0f56b`.

Odtworzone JSON-y i stdout odpowiadają pakietowi Operatora po normalizacji jedynej różnicy: stack trace mutanta zawiera ścieżkę kopii pod `final/replay/`. Macierz i log macierzy są bajtowo identyczne. Wektor i log terytorialny po normalizacji ścieżki są identyczne. Rust pin `dc287e5411a1547a474e63bb9e00416fd304275d` pozostaje referencją do statycznego porównania; żaden test Rust nie został wykonany.

## Bramki i wyniki

- **Pięć kluczy — dodatnie i niezależne ujemne przypadki: PASS.** `braz` 1+/3−; `zelazo` 1+/4−; `cegla` 1+/2−; `zloto` 1+/2−; `kon` 1+/2−. Wszystkie dodatnie zwróciły `true`, ujemne `false`. Przypadki uwzględniają wymagane regułą budynki, złoże/stock i własność ulepszeń. Wyniki są zapisane w `final/replay/resource-matrix-vectors.json`.
- **Przypięte progi i rzeczywista granica terytorium: PASS.** Skrypt pobiera min/cap z WEB pinu: 5/15. Przy ownerze 0 o populacji 5.99 promień 5 i kopalnia złota na `(6,0)` należy do rywala w `(12,0)`, więc dostęp ownera 0 jest `false`. Po zmianie populacji ownera na 6 promień wynosi 6; remis rozstrzygany jest na rzecz pierwszego miasta, kopalnia staje się własna, dostęp wynosi `true`. To jest test wyniku dostępu przez prawdziwe funkcje pinu, nie sam test promienia.
- **Mutant filtra właściciela: PASS.** Pominięcie filtra terytorialnego nieprawidłowo ujawnia kopalnię rywala przy 5.99 i łamie asercję `D310-V6-MUTANT-OWNER-FILTER`. Oczekiwany kod procesu mutanta to `1`; uzyskano `1`. Stack trace wskazuje `final/replay/probe-gold-territory.mjs:135:10` i podaje `true !== false`. Proces kontrolny z poprawną funkcją zakończył się kodem `0`.
- **Źródło i zakres twierdzeń: PASS.** WEB funkcja dostępu jest odtwarzana z pinu; nie stwierdzam na tej podstawie parytetu helpera Rust, pełnego adaptera stanu sesji, przywracania ułamkowej populacji ani zwykłego tyku #304. To są późniejsze, oddzielne bramki.

Raport Evaluatora z kompletu `1e7d937bf3b586c3f5acd5df937086aabcfde35c` zgłasza `[]`; niezależne odtworzenie potwierdza jego ustalenia. Nie ma podstaw do NAPRAW ani dodatkowej rundy.

## Własne artefakty replay

Skrypty i wygenerowane wyniki znajdują się w `final/replay/`. SHA-256 skryptów to `9478d499aefb27e73a0a7616990c71ae771dd052d7a6c70afaf8ee43deb216e3` (terytorium) i `a622015097fa214b4e5bed58ff02786761a42590995402fe59de2134ea9217b9` (macierz). SHA-256 logów/JSON-ów: `bdfd4f8c5728ca9b29cc098c0b8775b4e78553c59608f71c7b05e6a6c0a4325a` (terytorium, po lokalnej zmianie ścieżki stack trace) oraz `a22e50a08dffaaa2aec9b85549ec4027a3f12880327f2e379a79f8cc9bb5ab66` (macierz).
