import React from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useI18n } from '@/lib/i18n';
import { getCurrentSessionAssist } from '@/lib/sessionAssistMetadata';
import { nodeIdOfLocation } from '@/lib/locations/location';
import type { Session } from '@/lib/opencode/model';
import { useUIStore } from '@/stores/useUIStore';
import { getSessionActivityTime } from '@/sync/session-ordering';
import { formatSessionCompactDateLabel, formatSessionDateLabel } from '../utils';
import { SessionRowTooltipBody } from './SessionRowTooltipBody';
import { useScrollDismissedTooltip } from './useScrollDismissedTooltip';
import type { useSessionRowContext } from './useSessionRowContext';

export function SessionRowTooltip({ children, content, disabled, tab }: {
  children: React.ReactElement;
  content: React.ReactNode;
  disabled?: boolean;
  tab?: boolean;
}) {
  const tooltip = useScrollDismissedTooltip();
  return (
    <Tooltip {...tooltip}>
      <TooltipTrigger asChild closeDelay={0} disabled={disabled}>{children}</TooltipTrigger>
      {!disabled && (
        <TooltipContent side="right" sideOffset={8} className="max-w-xs text-start" data-session-tab-tooltip={tab || undefined}>
          {content}
        </TooltipContent>
      )}
    </Tooltip>
  );
}

export function SessionRowDetails({ session, context, sessionDirectory, trackerDirectory, isStreaming }: {
  session: Session;
  context: ReturnType<typeof useSessionRowContext>;
  sessionDirectory: string | null;
  trackerDirectory: string | null;
  isStreaming: boolean;
}) {
  const { t } = useI18n();
  const enabled = useUIStore((state) => state.sessionRecapEnabled);
  const timestamp = getSessionActivityTime(session) || Date.now();
  return <SessionRowTooltipBody
    sessionTitle={session.title || t('sessions.sidebar.session.untitled')}
    updatedLabel={formatSessionDateLabel(timestamp)}
    compactUpdatedLabel={formatSessionCompactDateLabel(timestamp)}
    projectLabel={context.tooltipProjectLabel}
    project={context.timelineProject}
    branchLabel={context.tooltipBranchLabel}
    branchPlace={context.branchPlace}
    machineName={context.machineName}
    machineId={nodeIdOfLocation(sessionDirectory)}
    branchPrIconColor={context.branchPrIconColor}
    refLines={context.refLines}
    trackerDirectory={trackerDirectory}
    guestMarks={context.guestMarks}
    recap={enabled && !isStreaming ? getCurrentSessionAssist(session)?.recap || null : null}
  />;
}
