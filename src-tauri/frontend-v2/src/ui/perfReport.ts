/**
 * perfReport.ts — trwały raport czasów mapy: auto-download, localStorage, chip HUD (FALA 159).
 */
import type {
  MapGenPhaseTimingsDto as MapGenPhaseTimings,
  SceneBuildTimingsDto as SceneBuildTimings,
  PerfDiagnosticsDto,
} from '../viewmodel/types';
import { staticCatalog } from '../controller/staticCatalog';
import { perfDiagnostics } from '../controller/diagnostics';
import { t } from '../i18n'; // i18n-overlay
import { currentLocale } from '../i18n/locale'; // i18n-overlay

// P5.2 (D-UI-7, rozstrzygnięcie tymczasowe: tylko typy/struktura, bez sond WebGL): stan, który web
// czytał z `buildInfo.ts` i `map/riverGenSwitch.ts`, dostarcza powłoka (`PerfDiagnosticsDto`);
// etykiety faz — `StaticCatalogDto.constants.mapGenPhaseLabels`.
const getRiverGenEnabled = (): boolean => perfDiagnostics().riverGenEnabled;
const getRiverGenPhase = (): PerfDiagnosticsDto['riverGenPhase'] => perfDiagnostics().riverGenPhase;

export const PERF_REPORT_STORAGE_KEY = 'civ-last-perf-report';
export const PERF_REPORT_FILENAME_KEY = 'civ-last-perf-filename';

const CHIP_ID = 'civ-perf-chip';
const MODAL_ID = 'civ-perf-modal';
const STYLE_ID = 'civ-perf-hud-css';

/** Jedna linia podziału post-scene (FALA 163 — 9 podkroków doStartGame). */
export interface PostSceneStepMs {
  label: string;
  ms: number;
}

export interface PerfReportPersistOptions {
  mapGen?: MapGenPhaseTimings;
  scene?: SceneBuildTimings;
  rozmiarLabel?: string;
  ksztaltLabel?: string;
  typLabel?: string;
  error?: string;
  /** Czas przekazania mapy z workera (structured clone) ponad sumę faz mapGen — ms. */
  mapGenHandoffMs?: number;
  /** Wszystko między końcem buildScene a hide overlay (init gry, renderery, mgła…) — ms. */
  postSceneMs?: number;
  /** Podkroki post-scene (ms każdego z 9) — wskazuje winowajcę bez F12. */
  postSceneSteps?: PostSceneStepMs[];
  /** Wall-clock od showMapLoadingOverlay do hide — ms. */
  wallClockMs?: number;
}

function emptySceneTimings(): SceneBuildTimings {
  return {
    hexes: 0, coast: 0, overlays: 0, rivers: 0, tail: 0, total: 0,
    hexCount: 0, overlayTotal: 0, riverStage: 0,
  };
}

function slugLabel(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || t('prr-file-unknown');
}

function formatTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

export function buildPerfReportFilename(opts: PerfReportPersistOptions): string {
  const roz = slugLabel(opts.rozmiarLabel ?? t('prr-file-size-default'));
  const ksz = slugLabel(opts.ksztaltLabel ?? opts.typLabel ?? t('prr-file-shape-default'));
  return `civ-perf-${roz}-${ksz}-${formatTimestamp()}.txt`;
}

export function buildPerfReportText(opts: PerfReportPersistOptions): string {
  const s = opts.scene ?? emptySceneTimings();
  const gen = opts.mapGen;
  const lines: string[] = [];

  lines.push(t('prr-title'));
  lines.push(`${t('prr-date', { value: new Date().toLocaleString(currentLocale()) })}`);

  const metaParts: string[] = [];
  if (opts.rozmiarLabel) metaParts.push(`${t('prr-meta-size', { label: opts.rozmiarLabel })}`);
  const ksztalt = opts.ksztaltLabel ?? opts.typLabel;
  if (ksztalt) metaParts.push(`${t('prr-meta-shape', { label: ksztalt })}`);
  if (metaParts.length) lines.push(metaParts.join(' · '));
  if (s.hexCount > 0) {
    lines.push(`${t('prr-hexes-line', { hexes: String(s.hexCount), overlays: String(s.overlayTotal) })}`);
  }

  if (opts.error) {
    lines.push('');
    lines.push(`${t('prr-error', { error: opts.error })}`);
  }

  lines.push('');
  lines.push(t('prr-gen-head'));
  if (!getRiverGenEnabled()) {
    lines.push(t('prr-river-off'));
  } else if (getRiverGenPhase() === 'main') {
    lines.push(t('prr-river-main'));
  } else if (getRiverGenPhase() === 'main+medium') {
    lines.push(t('prr-river-main-medium'));
  }
  if (gen) {
    for (const [k, label] of Object.entries(staticCatalog().constants.mapGenPhaseLabels) as [keyof MapGenPhaseTimings, string][]) {
      if (k !== 'total') lines.push(`  ${label}: ${gen[k]} ms`);
    }
    lines.push(`  ${t('prr-sum', { ms: String(gen.total) })}`);
  } else {
    lines.push(t('prr-no-data'));
  }

  lines.push('');
  lines.push(t('prr-scene-head'));
  lines.push(`  ${t('prr-scene-hexes', { ms: String(s.hexes) })}`);
  lines.push(`  ${t('prr-scene-coast', { ms: String(s.coast) })}`);
  lines.push(`  ${t('prr-scene-overlays', { ms: String(s.overlays) })}`);
  lines.push(`  ${t('prr-scene-rivers', { ms: String(s.rivers) })}`);
  lines.push(`  ${t('prr-scene-tail', { ms: String(s.tail) })}`);
  lines.push(`  ${t('prr-sum', { ms: String(s.total) })}`);

  const d = s.detail;
  if (d) {
    const h = d.heksy;
    lines.push('');
    lines.push(t('prr-hexes-detail-head'));
    lines.push(`  ${t('prr-hexes-alloc', { alloc: String(h.alokacja), prisms: String(h.pryzmy), relief: String(h.instancjeReliefu) })}`);
    lines.push(`  ${t('prr-hexes-loop', { styled: String(h.styledWPetli), coast: String(h.brzegWPetli), desert: String(h.pustynia), fin: String(h.finalizacja) })}`);
    const n = d.nakladki;
    lines.push('');
    lines.push(t('prr-overlays-detail-head'));
    lines.push(`  ${t('prr-ov-a', { merge: String(n.scalMerge), instances: String(n.instancjePlazaWydmy) })}`
      + ` ${t('prr-ov-b', { collapsed: String(n.scalMergeCollapsed ?? 0), skipMerged: String(n.scalMergeSkippedMerged ?? 0) })}`
      + ` ${t('prr-ov-c', { skipLight: String(n.scalMergeSkippedLight ?? 0) })}`);
  }

  lines.push('');
  lines.push(`${t('prr-sum-all', { ms: String((gen?.total ?? 0) + s.total) })}`);

  const handoff = opts.mapGenHandoffMs ?? 0;
  const postScene = opts.postSceneMs ?? 0;
  const wall = opts.wallClockMs ?? 0;
  if (handoff > 0 || postScene > 0 || wall > 0) {
    lines.push('');
    lines.push(t('prr-post-head'));
    if (handoff > 0) lines.push(`  ${t('prr-handoff', { ms: String(handoff) })}`);
    if (postScene > 0) lines.push(`  ${t('prr-post-scene', { ms: String(postScene) })}`);
    if (wall > 0) lines.push(`  ${t('prr-wall', { ms: String(wall) })}`);
    const measured = (gen?.total ?? 0) + s.total + handoff + postScene;
    if (wall > 0 && wall > measured + 50) {
      lines.push(`  ${t('prr-unmeasured', { ms: String(wall - measured) })}`);
    }
  }

  const steps = opts.postSceneSteps;
  if (steps?.length) {
    lines.push('');
    lines.push(t('prr-steps-head'));
    for (const st of steps) {
      lines.push(`  ${st.label}: ${st.ms} ms`);
    }
    const sumSteps = steps.reduce((a, st) => a + st.ms, 0);
    lines.push(`  ${t('prr-sum-steps', { ms: String(sumSteps) })}`);
  }

  lines.push('');
  lines.push(`${t('prr-build-stamp', { stamp: perfDiagnostics().buildStamp })}`);

  return lines.join('\n');
}

export function downloadTextFile(text: string, filename: string): void {
  try {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 200);
  } catch (err) {
    console.warn('[civ-perf] download failed', err);
  }
}

export function persistPerfReport(opts: PerfReportPersistOptions): { text: string; filename: string } {
  const text = buildPerfReportText(opts);
  const filename = buildPerfReportFilename(opts);
  try {
    localStorage.setItem(PERF_REPORT_STORAGE_KEY, text);
    localStorage.setItem(PERF_REPORT_FILENAME_KEY, filename);
  } catch (err) {
    console.warn('[civ-perf] localStorage failed', err);
  }
  downloadTextFile(text, filename);
  ensurePerfReportChip();
  return { text, filename };
}

function ensureStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
.civ-perf-chip{
  position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));
  z-index:2500000;padding:6px 12px;
  font:11px/1.3 system-ui,sans-serif;
  color:#f5c542;background:rgba(12,14,18,.88);
  border:1px solid #f5c542;border-radius:16px;
  cursor:pointer;pointer-events:auto;
  box-shadow:0 2px 10px rgba(0,0,0,.35);
}
.civ-perf-chip:hover{background:rgba(24,28,36,.95);}
.civ-perf-modal-backdrop{
  position:fixed;inset:0;z-index:2600000;
  background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;
  padding:16px;box-sizing:border-box;
}
.civ-perf-modal{
  max-width:min(560px,96vw);max-height:min(80vh,640px);
  background:#111;color:#eee;border:2px solid #f5c542;border-radius:8px;
  display:flex;flex-direction:column;box-shadow:0 8px 32px rgba(0,0,0,.5);
}
.civ-perf-modal-head{
  display:flex;align-items:center;justify-content:space-between;gap:8px;
  padding:10px 12px;border-bottom:1px solid #333;
  font:600 13px/1.3 system-ui,sans-serif;color:#f5c542;
}
.civ-perf-modal-close{
  background:transparent;border:1px solid #555;color:#ccc;
  border-radius:4px;width:28px;height:28px;cursor:pointer;font-size:16px;line-height:1;
}
.civ-perf-modal-close:hover{border-color:#f5c542;color:#f5c542;}
.civ-perf-modal-body{
  flex:1;overflow:auto;padding:12px;
  font:11px/1.45 monospace;white-space:pre-wrap;word-break:break-word;
  user-select:text;
}
.civ-perf-modal-foot{
  display:flex;gap:8px;padding:10px 12px;border-top:1px solid #333;
}
.civ-perf-modal-btn{
  padding:6px 14px;font:12px system-ui,sans-serif;
  border:1px solid #f5c542;border-radius:4px;
  background:#222;color:#f5c542;cursor:pointer;
}
.civ-perf-modal-btn:hover{background:#2a2a2a;}
`;
  document.head.appendChild(style);
}

function closePerfReportModal(): void {
  document.getElementById(MODAL_ID)?.remove();
}

export function showPerfReportModal(text?: string): void {
  const body = text ?? localStorage.getItem(PERF_REPORT_STORAGE_KEY) ?? '';
  if (!body.trim()) return;
  ensureStyles();
  closePerfReportModal();

  const backdrop = document.createElement('div');
  backdrop.id = MODAL_ID;
  backdrop.className = 'civ-perf-modal-backdrop';
  backdrop.innerHTML = `
    <div class="civ-perf-modal" role="dialog" aria-label="${t('prr-title-short')}">
      <div class="civ-perf-modal-head">
        <span>${t('prr-title-short')}</span>
        <button type="button" class="civ-perf-modal-close" aria-label="${t('prr-close')}">×</button>
      </div>
      <pre class="civ-perf-modal-body"></pre>
      <div class="civ-perf-modal-foot">
        <button type="button" class="civ-perf-modal-btn" data-action="download">${t('prr-download')}</button>
        <button type="button" class="civ-perf-modal-btn" data-action="close">${t('prr-close')}</button>
      </div>
    </div>`;

  const pre = backdrop.querySelector('.civ-perf-modal-body') as HTMLPreElement;
  pre.textContent = body;

  backdrop.querySelector('.civ-perf-modal-close')?.addEventListener('click', closePerfReportModal);
  backdrop.querySelector('[data-action="close"]')?.addEventListener('click', closePerfReportModal);
  backdrop.querySelector('[data-action="download"]')?.addEventListener('click', () => {
    const fn = localStorage.getItem(PERF_REPORT_FILENAME_KEY)
      ?? `${t('prr-file-prefix')}${formatTimestamp()}.txt`;
    downloadTextFile(body, fn);
  });
  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) closePerfReportModal();
  });

  document.documentElement.appendChild(backdrop);
}

/** Chip lewy dolny — widoczny gdy jest zapisany raport w localStorage. */
export function ensurePerfReportChip(): void {
  const text = localStorage.getItem(PERF_REPORT_STORAGE_KEY);
  if (!text?.trim()) return;
  ensureStyles();

  let chip = document.getElementById(CHIP_ID) as HTMLButtonElement | null;
  if (!chip) {
    chip = document.createElement('button');
    chip.id = CHIP_ID;
    chip.type = 'button';
    chip.className = 'civ-perf-chip';
    chip.textContent = t('prr-title-short');
    chip.title = t('prr-chip-title');
    chip.addEventListener('click', () => showPerfReportModal());
    document.documentElement.appendChild(chip);
  }
  chip.style.display = '';
}
