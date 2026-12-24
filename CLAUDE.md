# CLAUDE.md

@AGENTS.md

## Claude Code

- `AGENTS.md` holds all shared rules. Add only Claude-specific notes here.
- When delegating, give the subagent the goal, the relevant files, the branch name and what done
  looks like. Subagents do not see this conversation.
- Use `isolation: "worktree"` for implementers that run in parallel.
- Check a subagent's diff and test output before telling the owner that something is done.
