/**
 * unitEngineStats.ts — statystyki bojowe jednostki dla WYŚWIETLANIA (karty, tooltipy, miasto).
 *
 * DECYZJA WŁAŚCICIELA (2026-11-14, ABC nr 8 = A): statystyki SILNIKA są kanoniczne.
 * Karta/tooltip pokazują dokładnie to, czym liczy walka. Źródłem jest ten sam odczyt co
 * silnik: `combatUnitFromDef` (game/combat.ts) — NIE duplikujemy mapowania ani domyślnych.
 * Kolumny PL w units.json (`Atak`, `Obrona`, `health`, `Pancerz`, ...) są tylko etykietami
 * legacy i NIE są źródłem wartości na karcie.
 */
import { combatUnitFromDef } from '../game/combat';

export interface UnitEngineStats {
  /** Atak w zwarciu — silnik: meleeAttack. */
  atak: number;
  /** Obrona w zwarciu — silnik: meleeDefence. */
  obrona: number;
  /** Punkty życia (maks.) — silnik: health. */
  hp: number;
  /** Pancerz — silnik: armor (fallback Pancerz). */
  pancerz: number;
  /** Przebicie — silnik: piercing (fallback Przebicie). */
  przebicie: number;
  /** Obrażenia broni — silnik: weaponDamage. */
  obrazeniaBroni: number;
  /** Atak dystansowy — silnik: missileAttack. */
  atakDystansowy: number;
}

/** Wartości bojowe jednostki dokładnie tak, jak czyta je silnik walki. */
export function unitEngineStats(def: Record<string, unknown>): UnitEngineStats {
  const c = combatUnitFromDef(def);
  return {
    atak: c.meleeAttack,
    obrona: c.meleeDefence,
    hp: c.health,
    pancerz: c.armor,
    przebicie: c.piercing,
    obrazeniaBroni: c.weaponDamage,
    atakDystansowy: c.missileAttack,
  };
}

/**
 * Hybryda „jak Hastati” (R-WEB-BATTLE-TEXTS-UI-B6-Q1): rola Wręcz, atak dystansowy > 0
 * i liczba pocisków z danych. Taka jednostka ma dwie rubryki: zasięg wręcz i rzut.
 */
export function isHybridThrower(def: Record<string, unknown>, atakDystansowyEngine: number): boolean {
  const pociski = Number(def['Ilość pocisków']);
  return String(def['Rola (linia)'] ?? '') === 'Wręcz' && atakDystansowyEngine > 0
    && Number.isFinite(pociski) && pociski > 0;
}

/** Liczba pocisków z odmianą: 1 pocisk, 2–4 pociski, 5+ pocisków (12–14 → pocisków). */
export function formatPociski(n: number): string {
  const r10 = n % 10;
  const r100 = n % 100;
  if (n === 1) return `${n} pocisk`;
  if (r10 >= 2 && r10 <= 4 && (r100 < 12 || r100 > 14)) return `${n} pociski`;
  return `${n} pocisków`;
}
