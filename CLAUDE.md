# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Google Apps Script (GAS) project. Scripts are deployed and executed on Google's servers via the Apps Script runtime.

## Git Operation Rules

**Every code change must be committed and pushed to GitHub immediately after making the change.**

```bash
git add <changed-files>
git commit -m "describe what changed and why"
git push
```

- Push after every meaningful change — do not batch multiple unrelated changes into one commit.
- Write commit messages in Japanese or English consistently with the existing history.
- Never force-push to `main`/`master` without explicit user approval.

## GAS Development

Google Apps Script cannot be run locally. Deployment and testing happen through one of:

- **clasp** (Command Line Apps Script): push/pull scripts between local files and Google Drive.
  - `clasp push` — upload local `.gs`/`.ts` files to Apps Script
  - `clasp pull` — download the latest version from Apps Script
  - `clasp deploy` — create a new deployment
  - `clasp logs` — stream execution logs
- **Apps Script Editor** (browser): [script.google.com](https://script.google.com)

If clasp is configured (`.clasp.json` present), always run `clasp push` after editing script files so the deployed version stays in sync with the repository.
