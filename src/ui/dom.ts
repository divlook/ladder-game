import type { LadderDensity, RaceSpeed } from '../core/types';
import type { TranslationDict } from '../i18n';

export function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing required element #${id}`);
  return el as T;
}

export function syncSegmentUI(
  container: HTMLElement,
  dataKey: string,
  value: string,
): void {
  container.querySelectorAll<HTMLButtonElement>('button').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset[dataKey] === value);
  });
}

export function bindModalDismiss(backdrop: HTMLElement): void {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.classList.add('hidden');
  });
  backdrop.querySelectorAll<HTMLElement>('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => backdrop.classList.add('hidden'));
  });
}

type StringKey = {
  [K in keyof TranslationDict]: TranslationDict[K] extends string ? K : never;
}[keyof TranslationDict];

function dictString(dict: TranslationDict, key: string | undefined): string | null {
  if (!key || !(key in dict)) return null;
  const val = dict[key as StringKey];
  return typeof val === 'string' ? val : null;
}

export function applyStaticI18n(root: ParentNode, dict: TranslationDict): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const val = dictString(dict, el.dataset['i18n']);
    if (val !== null) el.textContent = val;
  });

  root.querySelectorAll<HTMLElement>('[data-i18n-html]').forEach((el) => {
    const val = dictString(dict, el.dataset['i18nHtml']);
    if (val !== null) el.innerHTML = val;
  });

  root.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => {
    const val = dictString(dict, el.dataset['i18nTitle']);
    if (val !== null) el.title = val;
  });

  root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-i18n-placeholder]').forEach(
    (el) => {
      const val = dictString(dict, el.dataset['i18nPlaceholder']);
      if (val !== null) el.placeholder = val;
    },
  );

  root.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((el) => {
    const val = dictString(dict, el.dataset['i18nAria']);
    if (val !== null) el.setAttribute('aria-label', val);
  });

  root.querySelectorAll<HTMLButtonElement>('[data-density]').forEach((el) => {
    const key = el.dataset['density'] as LadderDensity | undefined;
    if (key && key in dict.densityLabels) el.textContent = dict.densityLabels[key];
  });

  root.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((el) => {
    const key = el.dataset['speed'] as RaceSpeed | undefined;
    if (key && key in dict.speedLabels) el.textContent = dict.speedLabels[key];
  });
}
