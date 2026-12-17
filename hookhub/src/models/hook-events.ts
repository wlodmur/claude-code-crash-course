/**
 * Every Claude Code hook event, grouped for the filter panel.
 * Source: https://code.claude.com/docs/en/hooks (checked 2026-12-17)
 */
export const EVENT_GROUPS = [
  { label: 'Session', events: ['SessionStart', 'Setup', 'SessionEnd'] },
  { label: 'Prompt', events: ['UserPromptSubmit', 'UserPromptExpansion', 'PreSkillShellCommand'] },
  { label: 'Tools', events: ['PreToolUse', 'PostToolUse', 'PostToolUseFailure', 'PostToolBatch'] },
  { label: 'Permissions', events: ['PermissionRequest', 'PermissionDenied'] },
  { label: 'Turn end', events: ['Stop', 'StopFailure', 'Interrupt'] },
  { label: 'Display', events: ['Notification', 'MessageDisplay'] },
  {
    label: 'Agents and tasks',
    events: ['SubagentStart', 'SubagentStop', 'TeammateIdle', 'TaskCreated', 'TaskCompleted'],
  },
  { label: 'Context', events: ['InstructionsLoaded', 'PreCompact', 'PostCompact'] },
  { label: 'Model', events: ['PreModelSwitch', 'PostModelSwitch'] },
  { label: 'Files and config', events: ['ConfigChange', 'CwdChanged', 'DirectoryAdded', 'FileChanged'] },
  { label: 'Worktrees', events: ['WorktreeCreate', 'WorktreeRemove'] },
  { label: 'MCP input', events: ['Elicitation', 'ElicitationResult'] },
] as const;

export interface EventGroup {
  label: string;
  events: string[];
}

export const HOOK_EVENTS: readonly string[] = EVENT_GROUPS.flatMap((group) => [...group.events]);

/** Keeps the group order, dropping unused events and groups left empty. */
export function groupEvents(used: Iterable<string>): EventGroup[] {
  const usedSet = new Set(used);
  return EVENT_GROUPS.map((group) => ({
    label: group.label,
    events: group.events.filter((event) => usedSet.has(event)),
  })).filter((group) => group.events.length > 0);
}
