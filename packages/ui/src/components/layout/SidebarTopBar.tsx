import React from 'react';
import { titlebarControlsWidthReaderRef } from './titlebarControlsWidth';
import { Icon } from '@/components/icon/Icon';
import { Button } from '@/components/ui/button';
import { TooltipLabelWithShortcut } from '@/components/ui/action-toolbar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useI18n } from '@/lib/i18n';
import { formatShortcutForDisplay, getEffectiveShortcutCombo } from '@/lib/shortcuts';
import { useUIStore } from '@/stores/useUIStore';

function TabRailShortcuts() {
  const { t } = useI18n();
  const overrides = useUIStore((state) => state.shortcutOverrides);
  const actions = [
    { icon: 'search', label: t('helpDialog.item.openCommandPalette'), shortcut: 'open_command_palette', open: () => useUIStore.getState().setCommandPaletteOpen(true) },
    { icon: 'settings-3', label: t('sessions.sidebar.footer.actions.settings'), shortcut: 'open_settings', open: () => useUIStore.getState().setSettingsDialogOpen(true) },
  ] as const;
  return (
    <div className="app-region-no-drag ms-auto flex items-center gap-1 pe-2" data-rail-shortcuts="">
      {actions.map(({ icon, label, shortcut, open }) => (
        <Tooltip key={icon}>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="app-region-no-drag text-muted-foreground hover:text-foreground" aria-label={label} onClick={open}>
              <Icon name={icon} className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom"><TooltipLabelWithShortcut label={label} shortcut={formatShortcutForDisplay(getEffectiveShortcutCombo(shortcut, overrides), '')} /></TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}

// external: https://www.electronjs.org/docs/latest/tutorial/custom-window-interactions No-drag regions must also cover the strip beneath overlay buttons.
export const SidebarTopBar: React.FC<{ actionsSlotRef: React.Ref<HTMLDivElement>; hideActions?: boolean; peeking?: boolean }> = ({ actionsSlotRef, hideActions, peeking }) => (
  <div
    className="flex shrink-0"
    style={{ height: 'var(--oc-header-height, 3rem)' }}
  >
    <div
      aria-hidden
      className="app-region-drag shrink-0"
      style={{ width: 'var(--oc-titlebar-start-inset, 0.75rem)' }}
    />
    <div
      aria-hidden
      ref={titlebarControlsWidthReaderRef}
      className="app-region-no-drag shrink-0"
      style={{ width: 'calc(var(--oc-titlebar-controls-width, 5.5rem) + 0.5rem)' }}
    />
    {peeking && <TabRailShortcuts />}
    <div className={hideActions ? 'hidden' : 'app-region-drag flex min-w-0 flex-1 items-center justify-end'}>
      <div ref={actionsSlotRef} className="app-region-no-drag flex items-center" />
    </div>
  </div>
);
