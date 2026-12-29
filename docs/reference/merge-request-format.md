# ParaPo pull request format

Use this guide for GitHub PR summaries. The [PR template](../../.github/pull_request_template.md) supplies the description headings.

## Verify the comparison

Identify the intended base from the request or existing PR and the head from the branch under review. If the base is ambiguous, ask which branch to use. Substitute verified refs for the placeholders below.

```sh
git status --short --branch
git branch -a
git log --oneline <base>..<head>
git diff --stat <base>...<head>
git diff <base>...<head>
```

Review the full patch, including tests, configuration and dependency changes. Use the three-dot comparison to capture changes since the common ancestor. Avoid relying on commit messages or the latest commit alone.

Check `git diff`, `git diff --cached` and untracked files separately. Exclude local-only changes from the committed PR summary. If the user asks for a working-tree draft, label it clearly. If either ref or the common ancestor is unavailable, report the limitation and do not present a verified branch comparison.

## Write the response

Return two separate fenced blocks. Put a single title in a plain-text block and the full description in a Markdown block. Use a short imperative title with a prefix such as `feat:`, `fix:`, `docs:`, `test:` or `chore:`. For example, `docs: describe the ParaPo review workflow`.

Use the headings below in order. Replace all prompts and remove HTML comments.

## Summary

Explain the problem and the outcome for commuters or contributors in one or two sentences.

## Changes

Group changes by behavior or area. Mention Android, iOS, permissions, storage or dependencies when affected. Distinguish simulated behavior from live functionality.

## Testing

List each exact command and observed outcome, including failures. Follow the [testing guide](../guides/testing.md) for lint, typecheck, Jest and coverage. Identify the device or simulator for manual checks. Label local and CI evidence separately and link the matching Actions run when available. If local changes were present during testing, disclose that difference. If nothing ran, say so.

## Not verified

Name skipped or blocked checks, affected platforms and reasons. Mention any remaining risks. Never treat a successful build as proof of device behavior.
