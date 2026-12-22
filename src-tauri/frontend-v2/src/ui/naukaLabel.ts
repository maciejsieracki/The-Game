/** Etykieta tekstowa zamiast mikroskopu (🔬) przy zasobie Nauka. */

import { t } from '../i18n'; // i18n-overlay
export const NAUKA_WORD = 'Nauka';

/** Górny pasek zasobów panelu miasta (.civ-v-res-icon). */
export function naukaResWordHtml(): string {
  return `<span class="civ-v-res-word-nauka">${/*=NAUKA_WORD*/t('nk-word')}</span>`;
}

/** HUD mapy (.civ-hud .res .ic). */
export function naukaHudWordHtml(): string {
  return `<span class="ic-word-nauka">${/*=NAUKA_WORD*/t('nk-word')}</span>`;
}

/** Jednostka kosztu badania technologii. */
export function naukaCostSuffix(): string {
  return t('nk-cost-suffix');
}
