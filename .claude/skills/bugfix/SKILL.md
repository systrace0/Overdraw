---
name: bugfix
description: Process for diagnosing and fixing bugs in this repository. Use when something is broken, crashes, behaves differently from the design doc, or when a regression is reported.
---

# Bugfix

1. **Confirm the expected behavior** in `docs/game-design.md`. If the doc does not cover it, ask
   the owner: it may be a design question, not a bug.
2. **Reproduce it.** Note the seed and the actions; together they replay any engine state.
3. **Write a failing test** that shows the bug. Check that it fails for the right reason. If a
   test is not practical, such as for a shader, describe the manual steps instead.
4. **Find the root cause.** Explain why it happens before changing code. If the client shows
   something wrong, check first whether the engine state is already wrong.
5. **Fix the cause** with the smallest sensible change. Leave unrelated cleanup out.
6. **Look for the same mistake** in similar places.
7. **Verify:** the new test and `pnpm check` pass.

Use a `fix/` branch. In the pull request, state the symptom, the cause and the fix. If you cannot
reproduce the bug, report what you tried instead of guessing at a fix.
