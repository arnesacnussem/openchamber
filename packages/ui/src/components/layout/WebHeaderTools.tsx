import React from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/components/icon/Icon';
import { TooltipLabelWithShortcut } from '@/components/ui/action-toolbar';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { DESKTOP_HEADER_QUIET_ICON_BUTTON_CLASS } from './headerIconButtonClass';
import { setWebHeaderHidden } from './useSessionTabLayout';
import { useWorkStatusToggle } from './useWorkStatusToggle';

const toolButton = 'oc-quiet-icon inline-flex size-7 shrink-0 items-center justify-center rounded-md hover:text-foreground';

export function HeaderActionsSlot({ host, children }: { host: HTMLElement | null; children: React.ReactNode }) {
  const { t } = useI18n();
  if (!host) return <div className="flex shrink-0 items-center gap-2">{children}</div>;
  const label = t('header.sessionTabs.restoreHeader');
  return createPortal(<>
    {children}
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" className={toolButton} aria-label={label} onClick={() => setWebHeaderHidden(false)}>
          <Icon name="layout-bottom" className="size-4 rotate-180" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  </>, host);
}

export function WorkStatusButton({ compact, mobile }: { compact: boolean; mobile: boolean }) {
  const { t } = useI18n();
  const workStatus = useWorkStatusToggle(!mobile);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" data-work-status-toggle="true" aria-pressed={workStatus.active}
          aria-label={t('header.workStatusPanel.toggleAria')} onClick={workStatus.toggle}
          className={cn(compact ? toolButton : DESKTOP_HEADER_QUIET_ICON_BUTTON_CLASS,
            workStatus.active && 'oc-selected text-interactive-selection-foreground hover:text-interactive-selection-foreground')}>
          <Icon name="panel-card" className="size-4" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        <TooltipLabelWithShortcut label={workStatus.label} shortcut={workStatus.shortcut} />
      </TooltipContent>
    </Tooltip>
  );
}
