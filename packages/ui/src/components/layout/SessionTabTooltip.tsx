import type React from 'react';
import { TooltipLabelWithShortcut } from '@/components/ui/action-toolbar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { SessionRowDetails, SessionRowTooltip } from '@/components/session/sidebar/sessions/SessionRowTooltip';
import { useSessionRowContext } from '@/components/session/sidebar/sessions/useSessionRowContext';
import { useSessionProjectLabel } from '@/components/session/useSessionProjectLabel';
import { nodeIdOfLocation } from '@/lib/locations/location';
import { useNodeMark } from '@/lib/locations/nodes-store';
import type { Session } from '@/lib/opencode/model';
import { resolveProjectForSessionDirectory } from '@/lib/projectResolution';
import { getBtwSessionID } from '@/lib/sessionBtwMetadata';
import { resolveGlobalSessionDirectory } from '@/stores/useGlobalSessionsStore';
import { useGitBranchLabel } from '@/stores/useGitStore';
import { useProjectsStore } from '@/stores/useProjectsStore';
import { useSessionDisplayStore } from '@/stores/useSessionDisplayStore';
import { useSessionUIStore } from '@/sync/session-ui-store';
import { useSessionTurnActivity } from '@/sync/global-session-status';

function TabDetails({ session }: { session: Session }) {
  const directory = resolveGlobalSessionDirectory(session) ?? null;
  const worktrees = useSessionUIStore((state) => state.availableWorktreesByProject);
  const worktree = useSessionUIStore((state) => state.worktreeMetadata.get(session.id) ?? null);
  const project = useProjectsStore((state) => resolveProjectForSessionDirectory(state.projects, worktrees, directory));
  const projectLabel = useSessionProjectLabel(session.id, directory);
  const machine = useNodeMark(nodeIdOfLocation(directory));
  const detailed = useSessionDisplayStore((state) => state.detailedZoneRows);
  const branch = useGitBranchLabel(detailed && !session.parentID ? directory : null);
  const activity = useSessionTurnActivity(session.id, getBtwSessionID(session));
  const context = useSessionRowContext({
    node: { session, worktree, children: [] }, projectId: project?.id, sessionProjectId: project?.id,
    sessionDirectory: directory, projectRootDirectory: project?.path ?? null,
    renderContext: 'project', archivedBucket: false, isVSCode: false,
    secondaryMeta: machine ? { place: 'machine', machineName: machine.name, projectLabel }
      : branch ? { branchLabel: branch } : null,
  });
  return <SessionRowDetails session={session} context={context} sessionDirectory={directory}
    trackerDirectory={project?.path ?? directory} isStreaming={activity !== null} />;
}

export function SessionTabTooltip({ vertical, session, title, shortcut, children }: {
  vertical: boolean; session: Session; title: string; shortcut?: string; children: React.ReactElement;
}) {
  if (vertical) return <SessionRowTooltip tab content={<TabDetails session={session} />}>{children}</SessionRowTooltip>;
  return <Tooltip>
    <TooltipTrigger asChild>{children}</TooltipTrigger>
    <TooltipContent side="bottom" sideOffset={6}><TooltipLabelWithShortcut label={title} shortcut={shortcut} /></TooltipContent>
  </Tooltip>;
}
