# Planning Poker

A web application for agile estimation. Team members join a shared room, vote privately on a work item, reveal the votes together and agree on an estimate.

## Overview

- **Frontend** — a static page for starting, sharing and joining live Planning Poker rooms.
- **Backend** — an existing service, maintained separately. The page uses the [WebSocket API contract](docs/api-contract.md) for room membership.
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

To preview the page, open [index.html](index.html) in a modern browser. There is no build or dependency install. Joining a room requires a connection to the live room service.

To invite others, open the hosted page, enter a display name and role, then select **Start session** and share the room link. Teammates open that link and select **Join session** after entering their own details. Everyone in the room sees the participant names, but each entered role stays in that participant's tab and grants no host permissions. Rooms are discarded when everyone leaves.

## Project structure

| Path | Contents |
|---|---|
| `index.html` | Standalone room page with inline styles, artwork and WebSocket client |
| `docs/` | Project documentation, including the [API contract](docs/api-contract.md) |
| `.agents/skills/` | Agent skills |
| `AGENTS.md` | Instructions for AI agents working in this repository |

## Deployment

[View the live page](https://ai-assisted-coding-training.github.io/ai-assisted-training-belfast-Ctrl-Alt-AI/).

Every push to `main` deploys [index.html](index.html) via the [GitHub Pages workflow](.github/workflows/pages.yml).

## How we work

- Check out a `feature/CAA-{number}` branch before making any change. Never commit or push directly to `main`; submit changes through a pull request and leave merging to a human reviewer. Do not enable auto-merge.
- Build the entire application as a single HTML file containing all HTML, CSS, and JavaScript.
- Do not use frameworks (such as React), build systems, bundlers, or preprocessors — use plain HTML, CSS, and vanilla JavaScript only.
