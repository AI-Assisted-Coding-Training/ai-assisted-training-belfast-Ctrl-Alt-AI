# Planning Poker

A web application for agile estimation. Team members join a shared room, vote privately on a work item, reveal the votes together and agree on an estimate.

## Overview

- **Frontend** — a static page for starting, sharing and joining live Planning Poker rooms, voting privately and revealing estimates.
- **Backend** — an existing service, maintained separately. The page uses the [WebSocket API contract](docs/api-contract.md) for room membership and voting.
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

To invite others, open the hosted page, enter a display name and role, then select **Start session** and share the room link. Teammates open that link and select **Join session** after entering their own details. To join from a phone, select **Show QR code** beside the link and let teammates scan it from your screen or projector. The code is drawn in the page, holds only the room link and is never sent to another service. Everyone in the room sees the participant names, but each entered role stays in that participant's tab and grants no host permissions. Rooms are discarded when everyone leaves.

In the room, each participant sits at a named seat at a Vegas poker table with a randomly assigned avatar, which is the same in every browser. The lights stay dimmed while people think and vote. A blank chip slides into the pot when someone votes, without showing the value. At the reveal, the seats spin like slot-machine reels and a short jingle plays, then the final scores stay on the seats. A text stage label, the participant list and the tally show the same information without motion or sound. Motion is skipped when the browser requests reduced motion, and the reveal still works if audio is blocked.

1. As host, enter a Jira link or brief for your own reference. It stays in your tab. Before voting, share approved context outside the room; screen-share or read the permitted context if anyone cannot access Jira.
2. Select a Fibonacci card. You can change your vote until reveal. Other participants see only whether you have voted.
3. Once everyone currently connected has voted, the host can select **Reveal votes**. Use the individual scores and tally to discuss differences. A reconnect counts as a new participant; a departure removes that person's score from the tally.
4. After discussion, the host records the agreed final estimate with the ticket identifier and optional rationale and development/QA notes. It can differ from the most popular vote. Recording the same identifier again replaces that ticket's entry. Results stay in the host's tab for the current page session and are never sent to the room. Copy the summary from **Recorded results** and share it separately.
5. Recording a ticket also awards 100 virtual chips, split equally among voters whose revealed vote exactly matched the final estimate. If nobody matched, no chips are awarded. Re-recording a ticket replaces its earlier award, so each ticket counts once. A vote still counts if the voter leaves after the reveal. Players are tracked by room entry, so someone who rejoins starts a new stack even under the same name. **Chip standings** in the host's tab ranks everyone by total, with equal totals sharing a rank. Screen-share it or copy the summary into the workshop channel; participants never see chip totals in the room.
6. Confirm the agreed score with participants aloud or in workshop chat, then select **Start next round** to clear the votes and tally for the next ticket. Recorded results and chip standings are kept.

## Project structure

| Path | Contents |
|---|---|
| `index.html` | Standalone room page with inline styles, artwork, Vegas poker table and WebSocket client |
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
