# AMO English fork: Git Bash workflow

Work on `codex/english-ui`. Fetch updates from the original project and push only to your fork. Neither `master` branch needs to change.

| Name | Repository | Use |
| --- | --- | --- |
| `origin` | `yw524/AgentMonitorOverlay` | Publish the English branch |
| `upstream` | `kadhygh/AgentMonitorOverlay` | Read the original `master` branch |

## Start here

Open Git Bash in the personal checkout, not the original `AgentMonitorOverlay` folder:

```bash
cd /d/Gorilla/Projects/AgentMonitorOverlay-English
git status -sb
git remote -v
```

Confirm that `origin` points to `https://github.com/yw524/AgentMonitorOverlay.git` for both fetch and push. If you have uncommitted work, save it on the correct branch before switching or merging.

## One-time setup

If `upstream` is missing, add it. Set its push URL to `DISABLED` to guard against accidental pushes to the original project.

```bash
git remote add upstream https://github.com/kadhygh/AgentMonitorOverlay.git
git remote set-url --push upstream DISABLED
git remote -v
```

If `upstream` already exists, skip the `add` line and check its fetch URL. Remote settings are local to each checkout.

## Commit your own changes

Check that the first line of `git status -sb` names `codex/english-ui`. Stage only the files you intend to publish. For example, after editing this guide:

```bash
git status -sb
git add -- README-English-Workflow.md
git diff --cached
git commit -m "docs(studio): Update the English fork workflow" -m "Clarify the backup steps and verify the Git Bash commands."
```

Use your actual paths and describe what changed. Skip this step if your work is already committed. To publish without syncing, go straight to **Back up and push**.

## Sync the English branch

Start with a clean working tree. Run each command separately and stop on any error.

```bash
git switch codex/english-ui
git fetch origin
git merge --ff-only origin/codex/english-ui
git fetch upstream
git log --oneline HEAD..upstream/master
git merge --no-edit upstream/master
```

The first merge picks up work pushed to your English branch from another computer. If it refuses to fast-forward, inspect `git log --oneline --left-right HEAD...origin/codex/english-ui` before proceeding. Do not force-push.

The second merge brings in the original project's changes while keeping your English commits. If the log is empty, there is nothing new upstream. If you already synced your fork's `master` on GitHub, you can instead merge `origin/master` after `git fetch origin`.

If Git reports conflicts, run `git status`, edit the conflicting files, stage each resolved file with `git add -- path/to/file`, then run `git merge --continue`. To cancel an unfinished merge, use `git merge --abort` instead. Check the English UI before publishing code changes.

## Back up and push

Create a self-contained backup of the English branch and its committed history. This does **not** include uncommitted files, Studio conversations, local settings or dependencies.

```bash
mkdir -p ~/AMO-Backups
backup=~/AMO-Backups/AMO-English-$(git rev-parse --short HEAD).bundle
git bundle create "$backup" refs/heads/codex/english-ui
git bundle verify "$backup"
```

Once verification succeeds, publish to your fork and compare the two commit IDs:

```bash
git push -u origin codex/english-ui
git rev-parse HEAD
git ls-remote origin refs/heads/codex/english-ui
```

Matching IDs confirm that GitHub has your commit. A `Writing objects: 100%` message alone does not confirm success. If the push fails, keep the bundle and check the error before retrying.

## Restore a backup

In a new Git Bash session, run `ls ~/AMO-Backups/*.bundle`, then replace `COMMIT` below with the ID in your backup filename. Use a new destination folder.

```bash
git clone -b codex/english-ui ~/AMO-Backups/AMO-English-COMMIT.bundle /d/Gorilla/Projects/AMO-English-Restored
cd /d/Gorilla/Projects/AMO-English-Restored
git remote set-url origin https://github.com/yw524/AgentMonitorOverlay.git
git fetch origin
git status -sb
```

Repeat the one-time `upstream` setup in the restored checkout. Compare your restored branch with GitHub before pushing.
