# Evidence

Add a record when you verify a change. Capture the exact commit and target environment. Use **PASS**, **FAIL**, **BLOCKED**, or **NOT RUN**, and state the scope of each result.

| Field | What to record |
| --- | --- |
| Date | Calendar date and time zone |
| Change | Issue, pull request, commit or release, and the behavior verified |
| Environment | OS, runtime and browser versions, URL or fixture when relevant |
| Commands | Exact commands and the working directory, or reproducible UI steps |
| Result | Outcome and checks covered |
| Artifact | Actions run, deployment URL, log, screenshot, or other reviewable evidence |
| Known limitations | Checks outside the scope, unresolved failures, and dependencies |

## Initial template evidence

| Field | Initial record |
| --- | --- |
| Date | 2026-12-09 (America/Detroit) |
| Change | Static starter, GitHub workflows, tests, and project guides in the commit introducing this record |
| Environment | macOS 27.2.1, Python 3.13 and 3.15, Ruby/Psych 5.3.1, Node 26, Chrome 158, actionlint 1.7.11 |
| Commands | `python3 -m unittest discover -s tests -v`, `actionlint`, and `node --check app.js` from the repository root. Serve the four staged site files under a repository subpath, then load the page and use Tab and Space to reach and check a setup item. |
| Result | PASS locally. Eight tests passed with YAML parsing enabled. Both workflows passed actionlint. At 320 and 1440 pixels Chrome loaded the page and local assets, honored the motion preference, fit the viewport, and updated the checklist through keyboard input. |
| Artifact | Starter files and tests in this commit. GitHub stores the hosted workflow runs and Pages deployment history. |
| Known limitations | This local record covers a Chrome run with emulated viewport sizes. Capture hosted and project-board verification for each repository separately. |

A repository created from this template starts with its own unverified configuration. Record the first validation run, browser preview, and any live deployment for that repository using the fields above.

## The Great Migration import (2026-12-09 America/Detroit)

- Archive SHA-256: `53cdc23ebedd08437975cd5d800317ce0096897f7359fb2302e2c18788e05b05`.
- All 65 extracted file bytes checked against the ZIP before changes.
- Root package scripts and GitHub workflows adapted for deployment; game runtime and source evidence left intact.
- Source checks and 14 game logic tests passed in the inspection environment. Pages workflow runs these again.
- The initial template deployment is not evidence of the imported game deployment. Inspect the new commit's Actions runs and live site.
