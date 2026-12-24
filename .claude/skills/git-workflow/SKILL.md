---
name: git-workflow
description: Branch, commit, pull request and merge conflict rules for this repository. Use before creating a branch, committing, pushing, opening or updating a pull request, or resolving a merge conflict.
---

# Git workflow

`main` is always working. Every change reaches it through a pull request.
The only exception is the initial commit that creates the repository.

## Branches

- Start from an up-to-date `main`: `git fetch origin`, then
  `git switch -c <type>/<short-description> origin/main`.
- Use the commit types below, for example `feat/dealer-turn` or `fix/ace-counted-twice`.
- One topic per branch. Keep it short-lived.

## Commits

Conventional Commits: `<type>(<scope>): <summary>`

- Types: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `ci`, `perf`
- Scopes, optional: `engine`, `content`, `store`, `scene`, `ui`, `e2e`
- Summary: imperative, lowercase, no trailing period, at most 72 characters.
- Add a body when the reason is not obvious. Explain why, not what.
- Each commit is one logical change that passes `pnpm check`.
- Keep any attribution trailer your tool requires.

```
feat(engine): add double down action

Limited to two-card hands so it stays a commitment instead of a free bonus.
```

Before committing, read `git diff --staged`. Stage files by name, and check for secrets, debug
output and unrelated changes.

## Pull requests

1. Run `pnpm check`, and `pnpm test:e2e` if a user flow changed.
2. Push with `git push -u origin <branch>`.
3. Open the pull request with `gh pr create`. Title in commit format, body from
   `.github/pull_request_template.md`.
4. Fix failing CI before asking for review.
5. Follow the merge policy in `AGENTS.md`. Once the merge is allowed, squash merge and delete the
   branch.

Aim for fewer than 400 changed lines, not counting generated files. Split larger work.

## Merge conflicts

1. `git fetch origin`, then `git merge origin/main` on your branch.
2. Read both sides and find out what each change was for (`git log --merge -p`).
3. Keep the intent of both. If they contradict each other, ask the owner.
4. Regenerate `pnpm-lock.yaml` with `pnpm install`; never edit it by hand.
5. Run `pnpm check` before committing the merge.

## Never

- Push to `main`, or merge against the merge policy in `AGENTS.md`
- Force-push a shared branch, or rewrite pushed history
- Bypass hooks with `--no-verify`
- Discard changes you did not make
