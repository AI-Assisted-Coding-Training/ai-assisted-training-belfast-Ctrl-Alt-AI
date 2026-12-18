# Planning Poker

A web application for agile estimation. Team members join a shared room, vote privately on a work item, reveal the votes together and agree on an estimate.

## Overview

- **Frontend** — static pages: a landing page, a room page for starting, sharing and joining live Planning Poker rooms, voting privately and revealing estimates, and a standings pop-out the host can screen-share.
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

To preview the site, run `python3 -m http.server` in the repository root and open `http://localhost:8000/`. There is no build or dependency install. The landing and room pages also open straight from the file system, but the standings pop-out needs a server. Joining a room requires a connection to the live room service.

To invite others, open the hosted page and select **Start a session**. On the room page, enter a display name and role, then select **Start session** and share the room link (`room.html?room=…`). Older links to `index.html?room=…` still work; they redirect to the room page. Stay on the room page for the whole session: leaving or reloading it takes you out of the room, passes host status to someone else and clears your recorded results. Teammates open that link and select **Join session** after entering their own details. To join from a phone, select **Show QR code** beside the link and let teammates scan it from your screen or projector. The code is drawn in the page, holds only the room link and is never sent to another service. Everyone in the room sees the participant names, but each entered role stays in that participant's tab and grants no host permissions. Rooms are discarded when everyone leaves.

In the room, each participant sits at a named seat at a Vegas poker table with a randomly assigned avatar, which is the same in every browser. The lights stay dimmed while people think and vote. A blank chip slides into the pot when someone votes, without showing the value. At the reveal, the seats spin like slot-machine reels and a short jingle plays, then the final scores stay on the seats. A text stage label, the participant list and the tally show the same information without motion or sound. Motion is skipped when the browser requests reduced motion, and the reveal still works if audio is blocked.

1. As host, enter a Jira link or brief for your own reference. It stays in your tab. Before voting, share approved context outside the room; screen-share or read the permitted context if anyone cannot access Jira.
2. Select a Fibonacci card. You can change your vote until reveal. Other participants see only whether you have voted.
3. Once everyone currently connected has voted, the host can select **Reveal votes**. Use the individual scores and tally to discuss differences. A reconnect counts as a new participant; a departure removes that person's score from the tally.
4. After discussion, the host records the agreed final estimate with the ticket identifier and optional rationale and development/QA notes. It can differ from the most popular vote. Recording the same identifier again replaces that ticket's entry. Results stay in the host's tab for the current page session and are never sent to the room. Copy the summary from **Recorded results** and share it separately.
5. Recording a ticket also awards 100 virtual chips, split equally among voters whose revealed vote exactly matched the final estimate. If nobody matched, no chips are awarded. Re-recording a ticket replaces its earlier award, so each ticket counts once. A vote still counts if the voter leaves after the reveal. Players are tracked by room entry, so someone who rejoins starts a new stack even under the same name. **Chip standings** in the host's tab ranks everyone by total, with equal totals sharing a rank. Screen-share it, select **Open standings tab** to open a separate standings window that is easier to share, or copy the summary into the workshop channel; participants never see chip totals in the room. The standings window receives only each player's rank, name and chip total from your room tab; results, notes, the Jira brief, roles and votes are never sent to it, and nothing is stored or sent to the room.
6. Confirm the agreed score with participants aloud or in workshop chat, then select **Start next round** to clear the votes and tally for the next ticket. Recorded results and chip standings are kept.

## Project structure

| Path | Contents |
|---|---|
| `index.html` | Landing page with a link to the room page |
| `room.html` | Start/join form and the whole live session, including the Vegas poker table |
| `standings.html` | Host's chip standings pop-out for screen-sharing |
| `assets/` | Shared CSS, JavaScript and self-hosted fonts (Fraunces, Outfit, JetBrains Mono; OFL licences alongside) |
| `docs/` | Project documentation, including the [API contract](docs/api-contract.md) |
| `.agents/skills/` | Agent skills |
| `AGENTS.md` | Instructions for AI agents working in this repository |

## Deployment

[View the live page](https://ai-assisted-coding-training.github.io/ai-assisted-training-belfast-Ctrl-Alt-AI/).

Every push to `main` deploys the HTML pages and the `assets/` folder via the [GitHub Pages workflow](.github/workflows/pages.yml).

## How we work

- Check out a `feature/CAA-{number}` branch before making any change. Never commit or push directly to `main`; submit changes through a pull request and leave merging to a human reviewer. Do not enable auto-merge.
- Keep the app as a few static pages. A live session stays on `room.html`; never add navigation out of the live room.
- Use classic `<script src>` files and relative URLs only. Fonts are self-hosted; never load them from a CDN.
- Do not use frameworks (such as React), build systems, bundlers, or preprocessors — use plain HTML, CSS, and vanilla JavaScript only.
