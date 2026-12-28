# WAPower project instructions

## Make changes through GitHub

- Use [mikebur/WAPower](https://github.com/mikebur/WAPower) as the source of truth. Fetch the latest `origin/main` before starting a change. Preserve any uncommitted work and reconcile differences with the live site before publishing.
- Create a topic branch for each change. Commit and push all related source, assets, dependency lockfiles, tests and Markdown updates there. Keep credentials, private hosting identifiers, personal data, build output and local state out of Git. Never push changes directly to `main`.
- Run the relevant [focused checks](README.md#check-a-change). Get explicit approval before exhaustive testing or benchmarks. For UI changes, check phone and desktop layouts. Exercise drafts without sending messages.
- Open a pull request against `main` with the purpose, user-visible changes, checks and review instructions. Push revisions to the same branch. Resolve feedback and satisfy required checks and reviews before merging through GitHub.

## Publish an approved site update

1. Confirm owner approval for the site update. Merging a PR alone does not authorize deployment. Documentation-only changes need no deployment.
2. Fetch the merged commit from GitHub and record its full SHA. Build from a clean checkout of that commit. Confirm it includes all approved changes and no unreviewed edits. If a fix is needed, put it through a PR first.
3. Use the existing hosting project and its private configuration. Keep production identifiers out of this public repository. Verify that the application files match the selected GitHub commit before publishing.
4. Verify [the public site](https://wapower.hothousesoftware.com/) while signed out and check the changed behavior. Report the PR link, GitHub commit, hosted version, live URL and verification results. Distinguish a merged change from a successful deployment.
