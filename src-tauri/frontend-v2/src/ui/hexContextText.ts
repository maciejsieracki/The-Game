/**
 * ui/hexContextText.ts: display texts of the hex context panel data which Rust sends
 * (`get_hex_context`, R-CLAUDE-P4-TOOLTIP-HEKSA-3D-20261231).
 *
 * The data names are Polish, as in the web (`ui/hexContextTooltip.ts` @ `07d2fbd72`); they stay the internal
 * values (icons, deduplication) and are translated only for display. A label with no Fluent key stays as it is.
 */
import { t, tryT } from '../i18n';
import type { HexImprovementLineDto, HexTooltipViewDto, TileYieldDto } from '../viewmodel/types';

/** Resource labels of the data which have a Fluent key with the same Polish text. */
const LABEL_KEYS: Readonly<Record<string, string>> = {
  'Rzeka': 'hex-river',
  'Drewno': 'tile-resource-drewno',
  'Kamień': 'tile-resource-kamien', // i18n-allow: data name sent by the engine
  'Glina': 'tile-resource-glina',
  'Ruda': 'tile-resource-ruda',
  'Ruda żelaza': 'tile-resource-ruda_zelaza', // i18n-allow: data name sent by the engine
  'Ruda cyny': 'tile-resource-ruda_cyny',
  'Sól': 'tile-resource-sol', // i18n-allow: data name sent by the engine
  'Złoto': 'tile-resource-zloto', // i18n-allow: data name sent by the engine
  'Koń': 'tile-resource-kon', // i18n-allow: data name sent by the engine
  'Węgiel': 'stock-resource-wegiel', // i18n-allow: data name sent by the engine
  'Stal': 'stock-resource-stal',
  'Brąz': 'stock-resource-braz', // i18n-allow: data name sent by the engine
  'Żelazo': 'stock-resource-zelazo', // i18n-allow: data name sent by the engine
  'Cegła': 'stock-resource-cegla', // i18n-allow: data name sent by the engine
  'Ceramika': 'stock-resource-ceramika',
};

export function dataLabelText(label: string): string {
  const key = LABEL_KEYS[label];
  return key ? t(key) : label;
}

/** One yield row as Rust sends it: the source and, for an improvement, its key. */
export interface HexContextYieldPartDto {
  kind: 'terrain' | 'forest' | 'river' | 'improvement';
  key?: string;
  delta: TileYieldDto;
}

/** `HexContextView` in `domain/hex_context_view.rs`. */
export interface HexContextDto {
  q: number;
  r: number;
  view: Omit<HexTooltipViewDto, 'yieldParts'> & { yieldParts: HexContextYieldPartDto[] };
  cityName: string | null;
  cityDisplayLabel: string | null;
  cityOwnerLabel: string | null;
  cityPopulation: number | null;
  hexWorkedForMagazyn: boolean;
}

function improvementName(key: string, fallback: string): string {
  return tryT(`tile-improvement-${key}`) ?? fallback;
}

function localizeRow(row: HexImprovementLineDto): HexImprovementLineDto {
  return { ...row, name: improvementName(row.key, row.name), unlockLabels: row.unlockLabels.map(dataLabelText) };
}

/** The view of `buildHexContextTooltipHtml` in the current language. */
export function localizeHexView(view: HexContextDto['view']): HexTooltipViewDto {
  return {
    ...view,
    built: view.built.map(localizeRow),
    implicit: view.implicit.map(localizeRow),
    possible: view.possible.map(localizeRow),
    yieldParts: view.yieldParts.map((part) => ({
      label: part.kind === 'improvement'
        ? t('tile-yield-part-improvement', { name: improvementName(part.key ?? '', part.key ?? '') })
        : t(`tile-yield-part-${part.kind}`),
      delta: part.delta,
    })),
  };
}
