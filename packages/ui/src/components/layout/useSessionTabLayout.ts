import React from 'react';
import { create } from 'zustand';
import { isDesktopShell, isWebRuntime } from '@/lib/desktop';
import { isCapacitorApp } from '@/lib/platform';
import { useUIStore } from '@/stores/useUIStore';
import { getSafeStorage } from '@/stores/utils/safeStorage';

const hideHeaderKey = 'openchamber.web.sessionTabs.hideHeader';
export const WebHeaderHostContext: React.Context<React.RefCallback<HTMLDivElement> | null> = React.createContext<React.RefCallback<HTMLDivElement> | null>(null);

const key = 'openchamber.sessionTabs.vertical';
const useOrientation = create<{ vertical: boolean; hideHeader: boolean }>(() => ({
  vertical: getSafeStorage().getItem(key) === 'true',
  hideHeader: getSafeStorage().getItem(hideHeaderKey) === 'true',
}));

const canHideChatHeader = () => isWebRuntime() && !isDesktopShell() && !isCapacitorApp();

export function setWebHeaderHidden(hideHeader: boolean) {
  if (!canHideChatHeader()) return;
  useOrientation.setState({ hideHeader });
  getSafeStorage().setItem(hideHeaderKey, String(hideHeader));
}

function onChange(layout: 'off' | 'horizontal' | 'vertical') {
  if (layout !== 'off') {
    const vertical = layout === 'vertical';
    useOrientation.setState({ vertical });
    getSafeStorage().setItem(key, String(vertical));
  }
  useUIStore.getState().setSessionTabsEnabled(layout !== 'off');
}

export function useSessionTabLayout() {
  const enabled = useUIStore((state) => state.sessionTabsEnabled);
  const vertical = useOrientation((state) => state.vertical);
  const available = isDesktopShell() || (isWebRuntime() && !isCapacitorApp());
  const value = !enabled ? 'off' : vertical ? 'vertical' : 'horizontal';
  const hideHeader = useOrientation((state) => state.hideHeader);
  const canHideHeader = canHideChatHeader();
  return { available, value, onChange, canHideHeader, hideHeader: canHideHeader && hideHeader } as const;
}
