---
name: mobile-agent-testers
description: Use for any UI testing or visual QA of the Waeyuk mobile app (Android/iOS) — parallel AI testers from pierridotite/mobile-agent-testers, run locally on an attached emulator with no model, or through GitHub Actions with Claude Code agents.
---

# mobile-agent-testers (adopted for Waeyuk)

Upstream: https://github.com/pierridotite/mobile-agent-testers (MIT).
Local clone: `~/var/mobile-agent-testers` (keep it updated with `git pull`).
Local runner added by us: `scripts/local/run_local.sh`.

Two modes. Pick the cheapest one that answers the question.

## 1. Robot mode — no model, no GitHub, works today

A model-free robot (`scripts/android/crawl.py`) launches the app clean, opens
every control once, fills empty fields with test values, and writes numbered
screenshots, `findings.json` and `report.md`. Also records an ECR trace that can
be replayed later with no model.

```bash
cd ~/var/mobile-agent-testers

# Waeyuk app on the attached emulator (production backend -> ALLOW_PROD=1)
ALLOW_PROD=1 PERSONA=layla MINUTES=8 TAPS=120 \
  scripts/local/run_local.sh

# Persona phone settings + a fresh build
ALLOW_PROD=1 PERSONA=layla APK=~/waeyuk-mobile/android/app/build/outputs/apk/debug/app-debug.apk \
  MINUTES=10 TAPS=150 scripts/local/run_local.sh

# Output: results/local-<timestamp>-<persona>/{report.md,findings.json,NN.png,actions.tsv}
```

Useful personas for this app: `layla` (ar-EG, Pixel 6, RTL), `anna` (large
text), `grace` (200% font), `lucia` (tablet), `mehmet` (tr-TR).

Safety, mandatory on a production backend:
- `run_local.sh` refuses `com.waeyuk.mobile` unless `ALLOW_PROD=1` is set.
- `crawl.py` never taps a control that deletes, pays, books, subscribes, creates
  an account or signs out. The Arabic list (`DANGER_AR`) is a local patch: keep
  it when pulling upstream (`git diff scripts/android/crawl.py`).
- The robot may still submit a login form with `map@example.com`: a failed
  login, no data created. Never point agent mode at a real account.
- Any test account created during a run is deleted immediately afterwards
  (owner rule 9).

## 2. Agent mode — GitHub Actions + Claude Code (needs a key we don't have yet)

The workflow boots one emulator/simulator per persona and lets a Claude Code
agent explore for ~30 actions, then returns encrypted reports.

Requirements not satisfied on this machine yet:
- `gh` is installed but **not authenticated** (`gh auth status`).
- `claude` CLI is **not installed**, and there is no Anthropic-compatible key.
  The opencode gateways (TokenRouter/AgentRouter) speak OpenAI, not Anthropic.

When a Claude subscription or API key exists:

```bash
cd ~/var/mobile-agent-testers
gh auth login                      # once
./setup.sh                         # key pair + secrets + push public key
gh workflow run agent-testers.yml \
  -f source_repo=<owner>/waeyuk-mobile -f app_id=com.waeyuk.mobile \
  -f android_personas=layla,anna,malik -f ios_personas=none
bash scripts/collect.sh <run-id>   # decrypt into runs/<run-id>/
```

Private repo = macOS minutes count 10x; Android (Linux) minutes are free.
`llm_base_url` + `LLM_API_KEY` + a real `model` name lets the agents run on a
cheaper Anthropic-compatible provider (docs/cheaper-models.md) — the model must
read images, otherwise the run is worthless.

## Triage rules

- Open the screenshots before believing a finding; agents misread screens.
- Group duplicates by the screen and the broken element, not by wording.
- Report most severe first, with the persona id and the screenshot number.
- Keep the run folder as evidence (`report.md`, `NN.png`, `actions.tsv`).
