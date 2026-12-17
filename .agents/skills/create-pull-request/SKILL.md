---
name: create-pull-request
description: Create a branch and GitHub pull request named feature/CAA-{number} with a short, concise description of what changed and why. Use whenever the user wants to make, open, raise or push a pull request or a branch for their changes.
---

# Create Pull Request

Turn the current changes into a branch and a pull request using `git` and the `gh` CLI.

## Naming rules

- Branch name: `feature/CAA-{number}`, e.g. `feature/CAA-7`.
- PR title: `CAA-{number}: <short summary>`, e.g. `CAA-7: Add room join form`.
- If the user gives a ticket number, use it. Otherwise numbers are sequential: take the highest `CAA-{n}` found in existing branches and PRs and use `n + 1` (start at `1` if none).

```bash
git fetch origin --prune
{ git branch -a --list '*feature/CAA-*'; gh pr list --state all --limit 200 --json headRefName --jq '.[].headRefName'; } | grep -oE 'CAA-[0-9]+' | sed 's/CAA-//' | sort -n | tail -1
```

## Workflow

1. Run `git status` and `git diff` to understand what changed. If there are no changes, stop and tell the user.
2. Work out the ticket number (see above) and create the branch from the current base: `git switch -c feature/CAA-{number}`. If the current branch already matches `feature/CAA-*`, keep it.
3. Stage and commit only the relevant files. Commit message: `CAA-{number}: <summary>`. Do not add co-author trailers.
4. Push with `git push -u origin feature/CAA-{number}`. Never force push unless told to.
5. Open the PR with `gh pr create --title "..." --body "..."` against the repository's default branch.
6. Report the PR URL to the user.

Don't commit, push or open a PR unless the user has asked for it.

## PR description

Keep it short and concise: a few lines, no filler. Always cover both:

```markdown
## What
<One to three bullets or sentences describing what changed.>

## Why
<One or two sentences on the reason or the problem it solves.>
```

Rules:
- Describe the outcome, not a file-by-file diff.
- Link the backlog issue if one exists (`Closes #<issue>`).
- Mention anything the reviewer must check manually (e.g. "open index.html in a browser"), only if relevant.
- Never include secrets or credentials.
