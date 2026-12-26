import React from 'react';
import { prefersReducedMotion } from '@/lib/layoutAnimation';
import { ROW_DISCLOSURE_EASING, ROW_DISCLOSURE_MS } from '@/lib/motion/rowDisclosure';
import { useLayoutAnimationMs } from './useLayoutAnimationMs';

export function useVerticalTabScroll(view: React.RefObject<HTMLDivElement | null>, rail: boolean, draft: boolean, draftId: string | null) {
  const addHeight = React.useRef(0);
  React.useLayoutEffect(() => {
    const viewport = view.current;
    if (!viewport) return;
    const previous = addHeight.current;
    const height = rail ? viewport.querySelector<HTMLElement>('[data-rail-add]')?.offsetHeight ?? 0 : 0;
    addHeight.current = height;
    if (previous !== height && viewport.scrollTop) viewport.scrollTop = Math.max(0, viewport.scrollTop + height - previous);
  }, [rail, view]);
  React.useLayoutEffect(() => {
    if (draft && view.current?.querySelector('[data-rail-add]')) view.current.scrollTop = 0;
  }, [draft, draftId, view]);
}

export function useVerticalTabMotion(view: React.RefObject<HTMLDivElement | null>, ids: readonly string[], vertical: boolean) {
  const enabled = useLayoutAnimationMs() > 0;
  const previous = React.useRef(ids);
  React.useLayoutEffect(() => {
    const before = previous.current;
    previous.current = ids;
    const viewport = view.current;
    if (!vertical || !enabled || !viewport || before.length !== ids.length + 1 || prefersReducedMotion()) return;
    const index = ids.findIndex((id, i) => before[i] !== id);
    if (index < 0 || !ids.slice(index).every((id, i) => id === before[index + i + 1])) return;
    const rows = viewport.querySelectorAll<HTMLElement>('[data-session-tab]');
    const row = rows[index];
    if (!row?.parentElement || !viewport.clientHeight) return;
    const step = row.offsetHeight + (Number.parseFloat(getComputedStyle(row.parentElement).rowGap) || 0);
    if (!step) return;
    const top = viewport.scrollTop - (viewport.querySelector<HTMLElement>('[data-rail-add]')?.offsetHeight ?? 0);
    const first = Math.max(index, Math.floor(top / step));
    const end = Math.min(rows.length, Math.ceil((top + viewport.clientHeight) / step));
    const moving: Animation[] = [];
    for (let i = first; i < end; i++) {
      moving.push(rows[i].animate([{ translate: `0 ${step}px` }, { translate: '0 0' }], {
        duration: ROW_DISCLOSURE_MS, easing: ROW_DISCLOSURE_EASING,
      }));
    }
    return () => moving.forEach((animation) => animation.cancel());
  }, [enabled, ids, vertical, view]);
}
