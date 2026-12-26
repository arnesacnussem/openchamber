import { afterEach, beforeEach, expect, jest, test } from 'bun:test';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { OpenCode } from '@opencode/client';
import { Window } from 'happy-dom';

import type { Session } from '@/lib/opencode/model';
import type { PendingBlockingRequests } from '@/sync/global-blocking-requests';

let dom: Window;
let root: Root;
let host: HTMLDivElement;
let restoreGlobals: () => void;
let restoreIndicators: () => void;
let renderStrip: (renaming?: boolean, layout?: 'horizontal' | 'vertical') => Promise<void>;
let renderDock: (compact: boolean) => Promise<void>;
let setPending: (entries: Array<[string, Partial<PendingBlockingRequests>]>) => Promise<void>;
let motion: ReturnType<Window['matchMedia']>;

const permission = { id: 'per_1', sessionID: 'waiting', action: 'bash', resources: [] };
const form = { id: 'frm_1', sessionID: 'waiting', title: 'Which one?' };

beforeEach(async () => {
  dom = new Window({ url: 'http://localhost' });
  motion = dom.matchMedia('(prefers-reduced-motion: reduce)');
  const globals = {
    window: dom, document: dom.document, navigator: dom.navigator, localStorage: dom.localStorage,
    matchMedia: (query: string) => query === motion.media ? motion : dom.matchMedia(query),
    Node: dom.Node, Element: dom.Element, HTMLElement: dom.HTMLElement, DOMRect: dom.DOMRect,
    Event: dom.Event, CustomEvent: dom.CustomEvent, MouseEvent: dom.MouseEvent, KeyboardEvent: dom.KeyboardEvent,
    MutationObserver: dom.MutationObserver, ResizeObserver: dom.ResizeObserver,
    getComputedStyle: dom.getComputedStyle.bind(dom),
    requestAnimationFrame: dom.requestAnimationFrame.bind(dom),
    cancelAnimationFrame: dom.cancelAnimationFrame.bind(dom),
    fetch: async (input: RequestInfo | URL) => {
      const path = new URL(input instanceof Request ? input.url : String(input), 'http://localhost').pathname;
      if (path.endsWith('/location')) return Response.json({ directory: '/repo', project: { id: 'project', directory: '/repo' } });
      if (path.endsWith('/session')) return Response.json({ data: [], cursor: {} });
      return Response.json([]);
    },
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  const previous = Object.keys(globals).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const);
  for (const [name, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  }
  restoreGlobals = () => {
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  };
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);

  // Base UI reads the DOM globals when its modules load.
  const { I18nProvider } = await import('@/lib/i18n');
  const { SessionTabsStrip } = await import('./SessionTabsStrip');
  const { SessionTabDock } = await import('./SessionTabDock');
  const { useSessionTabsStore } = await import('@/stores/useSessionTabsStore');
  const { useSessionDisplayStore } = await import('@/stores/useSessionDisplayStore');
  const { animatedActivityIndicators } = useSessionDisplayStore.getState();
  restoreIndicators = () => useSessionDisplayStore.setState({ animatedActivityIndicators });
  useSessionDisplayStore.setState({ animatedActivityIndicators: true });
  const { useGlobalSessionsStore } = await import('@/stores/useGlobalSessionsStore');
  const { useGlobalBlockingRequestsStore } = await import('@/sync/global-blocking-requests');
  const { useSessionUIStore } = await import('@/sync/session-ui-store');
  const { SyncRuntimeContext } = await import('@/sync/sync-runtime-context');
  const { ChildStoreManager } = await import('@/sync/child-store');
  const { SessionMessageLoader } = await import('@/sync/session-message-loader');
  const { opencodeClient } = await import('@/lib/opencode/client');
  const { ThemeSystemContext } = await import('@/contexts/theme-system-context');
  const { getDefaultTheme } = await import('@/lib/theme/themes');

  const childStores = new ChildStoreManager();
  const sync = {
    childStores, runtimeKey: 'test', sdk: OpenCode.make({ baseUrl: 'http://localhost' }),
    messageLoader: new SessionMessageLoader(childStores, { sdk: opencodeClient, runtimeKey: 'test' }),
    currentDirectory: { get: () => '/repo', subscribe: () => () => {} },
  };

  // SAFETY: the tab's project icon reads only `currentTheme`.
  const themeSystem = { currentTheme: getDefaultTheme(false) } as React.ContextType<typeof ThemeSystemContext>;

  const session = (id: string): Session => ({
    id, title: `Title ${id}`, projectID: 'project', directory: '/repo', cost: 0,
    tokens: { input: 0, output: 0, reasoning: 0, cache: { read: 0, write: 0 } },
    time: { created: 1, updated: 1 },
  });
  useGlobalSessionsStore.setState({ activeSessions: [session('waiting'), session('other')] });
  useSessionUIStore.setState({ currentSessionId: 'other' });

  setPending = (entries) => act(async () => useGlobalBlockingRequestsStore.setState({
    bySession: new Map(entries.map(([id, entry]) => [id, { directory: '/repo', permissions: [], forms: [], pages: [], ...entry }])),
  }));
  renderStrip = async (renaming = false, layout = 'horizontal') => {
    await act(async () => root.render(
      <I18nProvider>
        <ThemeSystemContext.Provider value={themeSystem}>
          <SyncRuntimeContext.Provider value={sync}>
            <SessionTabsStrip renderMenu={() => null} suppressActiveTabControls={renaming}
              orientation={layout}>
              <span>Active title</span>
            </SessionTabsStrip>
          </SyncRuntimeContext.Provider>
        </ThemeSystemContext.Provider>
      </I18nProvider>,
    ));
    await act(async () => useSessionTabsStore.setState({ tabIds: ['waiting', 'other'] }));
  };
  function Dock({ compact }: { compact: boolean }) {
    const [target, setTarget] = React.useState<HTMLDivElement | null>(null);
    return <>
      <SessionTabDock compact={compact} setHost={setTarget} />
      <SessionTabsStrip compact={compact} host={target ?? 'mounting'} title="Active" renderMenu={() => null}>Active</SessionTabsStrip>
    </>;
  }
  renderDock = async (compact) => {
    await act(async () => root.render(
      <I18nProvider><ThemeSystemContext.Provider value={themeSystem}>
        <SyncRuntimeContext.Provider value={sync}><Dock compact={compact} /></SyncRuntimeContext.Provider>
      </ThemeSystemContext.Provider></I18nProvider>,
    ));
  };
  jest.useFakeTimers();
});

afterEach(async () => {
  await setPending([]);
  await act(async () => root.unmount());
  restoreIndicators();
  jest.useRealTimers();
  await dom.happyDOM.close();
  restoreGlobals();
});

const second = () => act(async () => { jest.advanceTimersByTime(1000); });
const tab = (id: string) => {
  const element = host.querySelector<HTMLElement>(`[data-session-tab="${id}"]`);
  if (!element) throw new Error(`Expected the ${id} tab`);
  return element;
};
const dimmed = (id: string) => [...tab(id).querySelectorAll('.waiting-dim')];

test('vertical tabs mount row details only for the hovered tab and dismiss them on scroll', async () => {
  jest.useRealTimers();
  const { SessionRowTooltip } = await import('@/components/session/sidebar/sessions/SessionRowTooltip');
  const { TooltipProvider } = await import('@/components/ui/tooltip');
  const rendered: string[] = [];
  function Details({ id }: { id: string }) {
    rendered.push(id);
    return <span>{id}</span>;
  }
  await act(async () => root.render(<TooltipProvider delay={0}>
    <div data-list="">{['first', 'second'].map(id => (
      <SessionRowTooltip key={id} tab content={<Details id={id} />}><button>{id}</button></SessionRowTooltip>
    ))}</div>
  </TooltipProvider>));
  expect(rendered).toEqual([]);
  const trigger = host.querySelector('button')!;
  await act(async () => {
    trigger.dispatchEvent(new window.PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
    for (const type of ['mouseover', 'mouseenter', 'mousemove']) trigger.dispatchEvent(new MouseEvent(type, { bubbles: true }));
  });
  expect(rendered).toContain('first');
  expect(rendered).not.toContain('second');
  expect(document.querySelector('[data-session-tab-tooltip]')?.textContent).toBe('first');
  await act(async () => { host.querySelector('[data-list]')!.dispatchEvent(new Event('scroll')); });
  expect(trigger.hasAttribute('data-popup-open')).toBe(false);
});

test('opening and closing the workspace retains the tab nodes and scroll container', async () => {
  await renderStrip(false, 'vertical');
  await renderDock(true);
  const active = tab('other');
  const scroll = active.closest('.session-tabs-vertical');
  expect(scroll).not.toBeNull();
  for (const compact of [false, true]) {
    await renderDock(compact);
    expect(tab('other') === active).toBe(true);
    expect(active.closest('.session-tabs-vertical') === scroll).toBe(true);
    expect(!!active.closest('[data-rail-tabs]')).toBe(compact);
    expect(!!active.closest('[data-tabs-section]')).toBe(!compact);
    if (!compact && scroll) {
      scroll.scrollTop = 360;
      scroll.dispatchEvent(new Event('scroll'));
    }
  }
  expect(scroll?.scrollTop).toBe(360);
});

test('a scrolling add row compensates for its height without remounting tabs or shifting the top', async () => {
  await renderStrip(false, 'vertical');
  await renderDock(true);
  const first = tab('waiting');
  const view = first.closest<HTMLElement>('.session-tabs-vertical')!;
  expect(view.firstElementChild?.querySelector('[data-session-add]')).not.toBeNull();
  expect(view.querySelector('[data-session-add]')?.closest('[data-session-tab]')).toBeNull();
  const height = view.querySelector<HTMLElement>('[data-rail-add]')!.offsetHeight;
  for (const top of [0, 360 + height, height, Math.floor(height / 2)]) {
    view.scrollTop = top;
    await renderDock(false);
    expect(view.scrollTop).toBe(Math.max(0, top - height));
    expect(view.querySelector('[data-session-add]')).toBeNull();
    expect(host.querySelector('[data-tabs-heading] [data-session-add]')).not.toBeNull();
    await renderDock(true);
    expect(view.scrollTop).toBe(top > height ? top : 0);
    expect(host.querySelectorAll('[data-session-add]')).toHaveLength(1);
    expect(tab('waiting') === first).toBe(true);
  }
});

test('opening a draft reveals the scrolling add button once, including with no saved tabs', async () => {
  const { useSessionUIStore } = await import('@/sync/session-ui-store');
  const { useSessionTabsStore } = await import('@/stores/useSessionTabsStore');
  const previous = useSessionUIStore.getState();
  await renderStrip(false, 'vertical');
  await renderDock(true);
  const view = host.querySelector<HTMLElement>('.session-tabs-vertical')!;
  const start = async (workDraftId: string) => act(async () => useSessionUIStore.setState({
    currentSessionId: null, newSessionDraft: { ...previous.newSessionDraft, open: true, workDraftId },
  }));
  try {
    view.scrollTop = 360;
    await start('draft-a');
    expect(view.scrollTop).toBe(0);
    view.scrollTop = 180;
    await renderDock(true);
    expect(view.scrollTop).toBe(180);
    await start('draft-b');
    expect(view.scrollTop).toBe(0);
    await renderDock(false);
    view.scrollTop = 120;
    await start('draft-c');
    expect(view.scrollTop).toBe(120);
    await act(async () => useSessionTabsStore.setState({ tabIds: [] }));
    await renderDock(true);
    expect(view.querySelectorAll('[role="tab"]')).toHaveLength(0);
    expect(view.querySelector('[data-session-add]')?.getAttribute('aria-pressed')).toBe('true');
  } finally {
    await act(async () => useSessionUIStore.setState(previous));
  }
});

test('a shorter viewport reveals a previously visible selection without undoing manual scrolling', async () => {
  let resized = () => {};
  Object.defineProperty(globalThis, 'ResizeObserver', { configurable: true, value: class {
    constructor(private callback: () => void) {}
    observe(node: Element) { if (node.classList.contains('session-tabs-vertical')) resized = this.callback; }
    disconnect() {}
  } });
  await renderStrip(false, 'vertical');
  await renderDock(true);
  const selected = tab('other');
  const view = selected.closest<HTMLElement>('.session-tabs-vertical')!;
  let height = 600;
  Object.defineProperty(view, 'clientHeight', { get: () => height });
  view.getBoundingClientRect = () => new DOMRect(0, 72, 48, height);
  selected.getBoundingClientRect = () => new DOMRect(0, 72 + 500 - view.scrollTop, 48, 32);
  view.scrollTop = 100 + (view.querySelector<HTMLElement>('[data-rail-add]')?.offsetHeight ?? 0);
  resized();
  await renderDock(false);
  height = 450;
  resized();
  expect(view.scrollTop).toBe(100);
  height = 240;
  resized();
  expect(view.scrollTop).toBe(292);
  view.scrollTop = 10;
  height = 200;
  resized();
  expect(view.scrollTop).toBe(10);
});

test('vertical tabs use project artwork through worktrees and keep geometry for color-only projects', async () => {
  const { useProjectsStore } = await import('@/stores/useProjectsStore');
  const { useSessionUIStore } = await import('@/sync/session-ui-store');
  const { projects } = useProjectsStore.getState();
  const { availableWorktreesByProject } = useSessionUIStore.getState();
  try {
    useProjectsStore.setState({ projects: [{ id: 'source', path: '/source', icon: 'code' }] });
    useSessionUIStore.setState({ availableWorktreesByProject: new Map([['/source', [
      { path: '/repo', projectDirectory: '/source', label: 'topic', branch: 'topic' },
    ]]]) });
    await renderStrip(false, 'vertical');
    const main = (id: string) => tab(id).querySelector('[data-rail-icon]');
    expect(main('waiting')?.querySelector('use')?.getAttribute('href')).toBe('#oc-code-box');
    expect(main('waiting')?.querySelector('[data-session-glyph]')).toBeNull();
    expect(tab('waiting').querySelector('.session-tab-state')?.childElementCount).toBe(0);
    await act(async () => useProjectsStore.setState({ projects: [{ id: 'source', path: '/source', color: 'keyword' }] }));
    const paths = ['waiting', 'other'].map(id => main(id)?.querySelector('[data-session-glyph] path')?.getAttribute('d'));
    expect(paths.every(Boolean)).toBe(true);
    expect(paths[0]).not.toBe(paths[1]);
    await renderStrip(false, 'horizontal');
    expect(main('other')?.querySelector('use')?.getAttribute('href')).toBe('#oc-folder');
  } finally {
    await act(async () => {
      useProjectsStore.setState({ projects });
      useSessionUIStore.setState({ availableWorktreesByProject });
    });
  }
});

test('a remote project keeps its main icon and lends the machine badge to session status', async () => {
  const { useGlobalSessionsStore } = await import('@/stores/useGlobalSessionsStore');
  const { useProjectsStore } = await import('@/stores/useProjectsStore');
  const { applyNodeMarks, parseNodeMarks, useNodesStore } = await import('@/lib/locations/nodes-store');
  const { replaceGlobalSessionStatusById } = await import('@/sync/global-session-status');
  const { projects } = useProjectsStore.getState();
  const nodes = useNodesStore.getState();
  const sessions = useGlobalSessionsStore.getState();
  const directory = '/nodes/012345abcdef/srv/atlas';
  const remote = { ...sessions.activeSessions[0], directory };
  const snapshot = (session: Session) => useGlobalSessionsStore.getState().applySnapshot([session, sessions.activeSessions[1]], []);
  try {
    useProjectsStore.setState({ projects: [{ id: 'source', path: '/source', icon: 'rocket' }] });
    applyNodeMarks(parseNodeMarks([{ id: '012345abcdef', name: 'Lab', icon: 'cloud', state: 'complete', reach: 'online',
      projects: [{ directory, path: '/srv/atlas', hubProjectDirectory: '/source' }] }]));
    snapshot(remote);
    await renderStrip(false, 'vertical');
    const badge = () => tab('waiting').querySelector('.session-tab-state')!;
    const check = (selector: string) => {
      expect(badge().childElementCount).toBe(1);
      expect(badge().querySelector(selector)).not.toBeNull();
      expect(tab('waiting').querySelector('[data-rail-icon] use')?.getAttribute('href')).toBe('#oc-rocket');
    };
    const cloud = 'use[href="#oc-machine-cloud"]';
    check(cloud);
    await act(async () => replaceGlobalSessionStatusById(new Map([['waiting', { status: { type: 'busy' }, directory }]])));
    check('[data-session-activity-indicator="running"]');
    await setPending([['waiting', { permissions: [permission] }]]);
    check('[aria-label="Permission required"]');
    await setPending([['waiting', { forms: [form] }]]);
    check('[aria-label="Pending question"]');
    await setPending([]);
    await act(async () => replaceGlobalSessionStatusById(new Map()));
    check(cloud);
    await act(async () => { snapshot({ ...remote, outcome: 'failed' }); });
    check('[data-session-activity-indicator="failed"]');
    await act(async () => { snapshot({ ...remote, time: { ...remote.time, idle: 10 } }); });
    check('[data-session-activity-indicator="unread"]');
    await act(async () => { snapshot(remote); });
    check(cloud);
    await renderStrip();
    expect(badge().childElementCount).toBe(0);
  } finally {
    await act(async () => {
      replaceGlobalSessionStatusById(new Map());
      useProjectsStore.setState({ projects });
      useNodesStore.setState(nodes);
      useGlobalSessionsStore.setState(sessions);
    });
  }
});

test('session identities keep the same geometric path when selected', async () => {
  const { SessionTabGlyph } = await import('./SessionTabGlyph');
  const ids = Array.from({ length: 44 }, (_, index) => `session-${String.fromCharCode(65 + index)}`);
  const draw = async (selected: boolean) => {
    await act(async () => root.render(<>{ids.map(id => <SessionTabGlyph key={id} id={id} selected={selected} />)}</>));
    return [...host.querySelectorAll('svg[stroke="currentColor"][fill="none"] path')].map(path => path.getAttribute('d'));
  };
  const idle = await draw(false);
  expect(new Set(idle).size).toBe(44);
  expect(idle.every(path => path?.startsWith('M'))).toBe(true);
  expect(await draw(true)).toEqual(idle);
});

test('vertical tabs retain selection and use a stable glyph across orientation changes', async () => {
  const glyphs = [];
  for (const layout of ['vertical', 'horizontal', 'vertical'] as const) {
    await renderStrip(false, layout);
    expect(host.querySelector('[role="tablist"]')?.getAttribute('aria-orientation')).toBe(layout);
    expect([...host.querySelectorAll('[data-session-tab]')].map((item) => item.getAttribute('data-session-tab'))).toEqual(['waiting', 'other']);
    expect(tab('other').querySelector('[role="tab"]')?.getAttribute('aria-selected')).toBe('true');
    expect(tab('waiting').querySelector('button[aria-label="Close tab"]')).not.toBeNull();
    if (layout === 'vertical') {
      expect(tab('waiting').querySelector('[role="tab"]')?.getAttribute('aria-label')).toBe('Title waiting');
      const glyph = tab('waiting').querySelector('[data-session-glyph]');
      expect(glyph?.querySelector('svg')).toBeTruthy();
      glyphs.push(glyph?.outerHTML);
    }
  }
  expect(glyphs[0]).toEqual(glyphs[1]);
});

test('only horizontal tabs append a draft row; vertical tabs highlight the add button', async () => {
  const { useSessionUIStore } = await import('@/sync/session-ui-store');
  const { useSessionTabsStore } = await import('@/stores/useSessionTabsStore');
  const previous = useSessionUIStore.getState();
  try {
    useSessionUIStore.setState({ currentSessionId: null,
      newSessionDraft: { ...previous.newSessionDraft, open: true, target: 'project', directoryOverride: '/repo' } });
    for (const layout of ['vertical', 'horizontal'] as const) {
      await renderStrip(false, layout);
      if (layout === 'vertical') {
        for (const compact of [true, false]) {
          await renderDock(compact);
          const add = host.querySelector<HTMLButtonElement>('[data-session-add]')!;
          expect(add.getAttribute('aria-pressed')).toBe('true');
          const draft = useSessionUIStore.getState().newSessionDraft;
          await act(async () => add.click());
          expect(useSessionUIStore.getState().newSessionDraft === draft).toBe(true);
          expect(host.querySelectorAll('[role="tab"]')).toHaveLength(2);
          expect(host.querySelector('[data-active-session-tab]')).toBeNull();
        }
      } else {
        expect(host.querySelectorAll('[role="tab"]')).toHaveLength(3);
        expect(host.querySelector('[data-active-session-tab]')?.hasAttribute('data-session-tab')).toBe(false);
      }
      expect(useSessionTabsStore.getState().tabIds).toEqual(['waiting', 'other']);
    }
  } finally {
    await act(async () => useSessionUIStore.setState(previous));
  }
});

for (const reduced of [false, true]) {
  test(`closing one tab moves the following row only with motion enabled (reduced: ${reduced})`, async () => {
    const { useSessionTabsStore } = await import('@/stores/useSessionTabsStore');
    await renderStrip(false, 'vertical');
    const row = tab('other');
    const view = row.closest('.session-tabs-vertical')!;
    Object.defineProperty(view, 'clientHeight', { value: 300 });
    Object.defineProperty(row, 'offsetHeight', { value: 32 });
    Object.defineProperty(motion, 'matches', { value: reduced, configurable: true });
    const moves: Keyframe[][] = [];
    Object.defineProperty(row, 'animate', { value: (frames: Keyframe[]) => {
      moves.push(frames);
      return { cancel() {} };
    } });
    await act(async () => useSessionTabsStore.getState().closeTab('waiting'));
    expect(moves).toEqual(reduced ? [] : [[{ translate: '0 32px' }, { translate: '0 0' }]]);
  });
}

test('AI rename feedback coexists with the running and pending badges', async () => {
  const { runSessionTitleGeneration } = await import('@/sync/session-title-generation');
  const { switchRuntimeEndpoint, getRuntimeKey, getRuntimeApiBaseUrl } = await import('@/lib/runtime-switch');
  const { replaceGlobalSessionStatusById } = await import('@/sync/global-session-status');
  const previous = { runtimeKey: getRuntimeKey(), apiBaseUrl: getRuntimeApiBaseUrl() };
  const target = { runtimeKey: 'test', directory: '/repo', sessionID: 'other' };
  let finish!: () => void;
  const gate = new Promise<void>((resolve) => { finish = resolve; });
  let task: Promise<void> | undefined;
  try {
    switchRuntimeEndpoint({ runtimeKey: 'test', apiBaseUrl: 'https://test.invalid' });
    await renderStrip(false, 'vertical');
    await renderDock(true);
    await act(async () => {
      replaceGlobalSessionStatusById(new Map([['other', { directory: '/repo', status: { type: 'busy' } }]]));
      task = runSessionTitleGeneration(target, () => gate);
    });
    const item = tab('other');
    const spinner = () => item.querySelector('.session-tab-state [aria-label="Generating session title..."]');
    const description = () => item.querySelector('[role="tab"]')?.getAttribute('aria-description');
    expect(spinner()).not.toBeNull();
    expect(item.querySelector('.session-tab-state [data-session-activity-indicator="running"]')).not.toBeNull();
    expect(description()).toContain('Session active');
    expect(description()).toContain('Generating session title...');
    await setPending([['other', { permissions: [{ ...permission, sessionID: 'other' }] }]]);
    await renderDock(false);
    expect(spinner()).not.toBeNull();
    expect(item.querySelector('.session-tab-state [aria-label="Permission required"]')).not.toBeNull();
    expect(description()).toContain('Permission required');
    expect(description()).toContain('Generating session title...');
    await act(async () => { finish(); await task; });
    expect(spinner()).toBeNull();
    expect(description()).toBe('Permission required');
  } finally {
    await act(async () => { finish(); await task; replaceGlobalSessionStatusById(new Map()); });
    switchRuntimeEndpoint(previous);
  }
});

for (const compact of [true, false]) {
  test(`live status on selected and background tabs survives ${compact ? 'collapsed' : 'expanded'} layout`, async () => {
    const { replaceGlobalSessionStatusById } = await import('@/sync/global-session-status');
    const ids = ['other', 'waiting'];
    await renderStrip(false, 'vertical');
    await renderDock(compact);
    const glyphs = ids.map(id => tab(id).querySelector<HTMLElement>('[data-session-glyph]')!);
    const geometry = () => glyphs.map(glyph => glyph.querySelector('path')?.getAttribute('d'));
    const original = geometry();
    expect(original.every(Boolean)).toBe(true);
    expect(glyphs[0].style.color).toContain('var(--syntax-');
    expect(glyphs[1].style.color).toBe('');
    const running = (id: string) => tab(id).querySelector('[data-session-activity-indicator="running"]');
    try {
      await act(async () => replaceGlobalSessionStatusById(new Map(ids.map(id => [id, { status: { type: 'busy' }, directory: '/repo' }]))));
      ids.forEach((id, i) => {
        expect(running(id)?.closest('.session-tab-state')).not.toBeNull();
        expect(Boolean(glyphs[i].style.color)).toBe(id === 'other');
        expect(geometry()[i]).toBe(original[i]);
        expect(tab(id).querySelector('[role="tab"]')?.getAttribute('aria-description')).toBe('Session active');
      });
      await setPending([['other', { permissions: [{ ...permission, sessionID: 'other' }] }], ['waiting', { forms: [form] }]]);
      expect(tab('other').querySelector('[aria-label="Permission required"]')).not.toBeNull();
      expect(tab('waiting').querySelector('[aria-label="Pending question"]')).not.toBeNull();
      expect(tab('other').querySelector('.session-tab-state [data-progress-glyph="permission"]')).not.toBeNull();
      expect(tab('waiting').querySelector('.session-tab-state [data-progress-glyph="question"]')).not.toBeNull();
      expect(geometry()).toEqual(original);
      Object.defineProperty(motion, 'matches', { value: true, configurable: true });
      await act(async () => { motion.dispatchEvent(new dom.Event('change')); });
      expect(ids.map(id => tab(id).querySelector('.session-tab-state use')?.getAttribute('href'))).toEqual(['#oc-shield', '#oc-question']);
      for (const id of ids) expect(running(id)).toBeNull();
      await setPending([]);
      for (const id of ids) expect(running(id)).not.toBeNull();
      expect(geometry()).toEqual(original);
    } finally {
      await act(async () => replaceGlobalSessionStatusById(new Map()));
    }
    expect(glyphs[0].style.color).toContain('var(--syntax-');
    expect(glyphs[1].style.color).toBe('');
    ids.forEach((id, i) => {
      expect(running(id)).toBeNull();
      expect(tab(id).querySelector('[data-session-glyph]') === glyphs[i]).toBe(true);
    });
  });
}

for (const [name, pending, label] of [
  ['permission', { permissions: [permission] }, 'Permission required'],
  ['question', { forms: [form] }, 'Pending question'],
] as const) {
  test(`a pending ${name} animates only its icon until it clears`, async () => {
    await renderStrip();
    await setPending([['waiting', pending]]);
    expect(dimmed('waiting')).toEqual([]);

    await second();
    expect(tab('waiting').textContent).toContain('Title waiting');
    expect(dimmed('waiting')).toEqual([]);
    const mark = tab('waiting').querySelector(`[aria-label="${label}"]`);
    expect(mark?.querySelector('[data-progress-glyph]')?.getAttribute('data-progress-glyph')).toBe(name);
    expect(tab('other').querySelector('[data-progress-glyph]')).toBeNull();
    Object.defineProperty(motion, 'matches', { value: true, configurable: true });
    await act(async () => { motion.dispatchEvent(new dom.Event('change')); });
    expect(mark?.querySelector('[data-progress-glyph]')).toBeNull();
    expect(mark?.querySelector('use')?.getAttribute('href')).toBe(name === 'permission' ? '#oc-shield' : '#oc-question');
    await setPending([]);
    expect(tab('waiting').querySelector(`[aria-label="${label}"]`)).toBeNull();
  });
}

test('the active title stays still during and after renaming a waiting tab', async () => {
  await renderStrip(true);
  await setPending([['other', { permissions: [{ ...permission, sessionID: 'other' }] }]]);
  await second();
  expect(dimmed('other')).toEqual([]);
  expect(tab('other').querySelector('[data-progress-glyph="permission"]')).not.toBeNull();

  await renderStrip(false);
  expect(dimmed('other')).toEqual([]);
  expect(tab('other').querySelector('[data-progress-glyph="permission"]')).not.toBeNull();
});

for (const perWorkspace of [false, true]) {
  test(`an archived session leaves the ${perWorkspace ? 'workspace' : 'shared'} tabs and shows its title only while open`, async () => {
    const { useGlobalSessionsStore } = await import('@/stores/useGlobalSessionsStore');
    const { useSessionUIStore } = await import('@/sync/session-ui-store');
    const { useProjectsStore } = await import('@/stores/useProjectsStore');
    const { useUIStore } = await import('@/stores/useUIStore');
    const { useSessionTabsStore } = await import('@/stores/useSessionTabsStore');
    const { sessionTabsPerWorkspace } = useUIStore.getState();
    const { projects } = useProjectsStore.getState();
    const tabs = useSessionTabsStore.getState();
    const { activeSessions } = useGlobalSessionsStore.getState();
    useUIStore.setState({ sessionTabsPerWorkspace: perWorkspace });
    useProjectsStore.setState({ projects: [{ id: 'project', path: '/repo' }] });
    useSessionUIStore.setState({ currentSessionDirectory: '/repo' });
    const shown = () => [...host.querySelectorAll('[data-session-tab]')].map((element) => element.getAttribute('data-session-tab'));
    try {
      await act(async () => useGlobalSessionsStore.getState().applySnapshot(activeSessions, []));
      await renderStrip();
      expect(shown()).toEqual(['waiting', 'other']);

      const archived = activeSessions.filter(({ id }) => id === 'waiting').map((session) => ({ ...session, time: { ...session.time, archived: 2 } }));
      await act(async () => useGlobalSessionsStore.getState().applySnapshot(activeSessions.filter(({ id }) => id !== 'waiting'), archived));
      expect(shown()).toEqual(['other']);
      expect(host.textContent).not.toContain('Title waiting');

      await act(async () => useSessionUIStore.setState({ currentSessionId: 'waiting', currentSessionDirectory: '/repo' }));
      expect(shown()).toEqual(['other']);
      expect(host.querySelector('[role="tab"][data-active="true"]')?.textContent).toContain('Active title');
    } finally {
      await act(async () => {
        useUIStore.setState({ sessionTabsPerWorkspace });
        useProjectsStore.setState({ projects });
        useSessionTabsStore.setState(tabs);
        useGlobalSessionsStore.getState().applySnapshot([], []);
      });
    }
  });
}
