# Planning Poker

A web application for agile estimation. Team members join a shared room, vote privately on a work item, reveal the votes together and agree on an estimate.

## Overview

- **Frontend** — this repository. The static coming-soon page is published on GitHub Pages.
- **Backend** — an existing service, maintained separately. The coming-soon page does not connect to it. The eventual app will use the [WebSocket API contract](docs/api-contract.md).
- **Scope** — features, UI and behaviour are defined in the project backlog. Epics, stories and acceptance criteria are the source of truth for what the application does.

## Prerequisites

- Latest [VS Code](https://code.visualstudio.com/)
- GitHub Copilot licence and the GitHub Copilot Chat extension installed in VS Code
- Any modern web browser

Preflight check: Copilot Chat must reply to `Hello`.

## Getting started

1. Clone the repository.
2. Open it in VS Code.
3. Open Copilot Chat and start working with the agent.

To preview the coming-soon page, open [index.html](index.html) directly in a modern browser. No build, dependencies or backend connection are needed.

## Project structure

| Path | Contents |
|---|---|
| `index.html` | Standalone coming-soon page with inline styles and artwork |
| `docs/` | Project documentation, including the [API contract](docs/api-contract.md) |
| `.agents/skills/` | Agent skills |
| `AGENTS.md` | Instructions for AI agents working in this repository |

## Deployment

[View the live coming-soon page](https://ai-assisted-coding-training.github.io/ai-assisted-training-belfast-Ctrl-Alt-AI/).

Changes to [index.html](index.html) on `main` deploy via the [GitHub Pages workflow](.github/workflows/pages.yml).

## How we work

- Check out a `feature/CAA-{number}` branch before making any change. Never commit or push directly to `main`; submit changes through a pull request and leave merging to a human reviewer. Do not enable auto-merge.
- Build the entire application as a single HTML file containing all HTML, CSS, and JavaScript.
- Do not use frameworks (such as React), build systems, bundlers, or preprocessors — use plain HTML, CSS, and vanilla JavaScript only.
