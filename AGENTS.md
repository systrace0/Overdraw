# AGENTS.md

Rules for every agent working in this repository.

**Overdraw** is a web-based blackjack roguelike. Solo first, multiplayer later.

## Read first

- `docs/game-design.md`: what the game is. The source of truth for rules, terms and numbers.
- `docs/architecture.md`: stack, folder layout and engine rules.
- `docs/roadmap.md`: the current milestone and the idea backlog.

## Working agreement

- The project owner decides on scope and design changes. The merge policy below says who may
  merge. Never push directly to `main`.
- Work on the current milestone only. Put new ideas in the backlog instead of building them.
- Ask when a requirement is unclear and the answer would change the result. Otherwise choose the
  simplest option and mention it in the pull request.
- If code and design doc disagree, say so. Do not silently change either one.
- Report honestly: name failing tests, skipped steps and anything you could not verify.

## Merge policy

| Change | Who decides |
|---|---|
| Game logic that follows the design doc, tests, bug fixes, refactoring | Main agent |
| Look and feel, new rules or content, design doc, dependencies, CI, agent rules and skills | Owner |
| End of a milestone | Owner, after playing the current build |

- The main agent may merge only when CI is green on the latest commit and the `reviewer` agent
  has reviewed that commit without open "must fix" findings.
- A pull request that touches both groups, or does not clearly fit one, goes to the owner.
- Subagents never merge.
- Tell the owner what was merged, with a link.
- The first three pull requests of M2 go to the owner, so that they can see how the agents work.

## Language

Everything in the repository is in English: code, comments, docs, commits, branches and pull
requests. The owner may chat in German; answer them in the language they use.

The one exception is text that players see, including accessible names: it is in German, but
blackjack terms and the names of jokers and table rules are in English. The terms are in
`docs/game-design.md`.

## Code

- Keep all game logic in `src/engine`, free of React, Three.js and the DOM.
- Prefer clear, small functions over abstractions. Abstract on the third use, not the first.
- No `any`, and no disabled lint rules without a comment explaining why.
- Add a dependency only when it saves real work, and say why in the pull request.
- Never commit secrets or personal data. This repository is public.
- Use only original or properly licensed assets, and record the source and license.

## Commands

Needs Node.js 22.13 or newer and pnpm. Run `pnpm install` first.

| Command | Purpose |
|---|---|
| `pnpm dev` | Start the game locally |
| `pnpm check` | Formatting, lint, typecheck, unit tests and build, all in parallel |
| `pnpm format` | Format all files |
| `pnpm test` | Unit tests |
| `pnpm balance` | Plays thousands of runs with bots and reports how fair the numbers are, in about a minute |
| `pnpm test:e2e` | Playwright tests against a production build. Run `pnpm exec playwright install chromium` once before |

## Definition of done

1. The behavior matches the design doc.
2. Engine changes have unit tests. Changed user flows have a Playwright test.
3. `pnpm check` passes.
4. Docs are updated if behavior, commands or structure changed.
5. A pull request is open and describes how the change was tested.

## Skills

Stored in `.claude/skills/`. Agents that cannot load skills should read the `SKILL.md` directly.

| Skill | Use it for |
|---|---|
| `git-workflow` | Branches, commits, pull requests, merge conflicts |
| `testing` | Writing and running tests |
| `bugfix` | Anything that is broken |
| `add-game-content` | New jokers, table rules and shop services |
| `balancing` | Measuring difficulty, jokers, prices and targets |

## Subagents

Stored in `.claude/agents/`.

| Agent | Role |
|---|---|
| `implementer` | Builds one scoped feature or fix on its own branch |
| `reviewer` | Reviews a diff, never edits |
| `qa-tester` | Tests a change in the running game and adds missing tests |
| `balancer` | Measures difficulty and balance and suggests numbers, never decides them |

Usual flow: `implementer` -> `reviewer` and `qa-tester` -> fixes -> merge by the merge policy.
Changes to jokers, table rules, prices or targets also go through the `balancer` before the owner
decides. Small changes do not need subagents. Run several implementers in parallel only when they touch
different files, each in its own git worktree.
