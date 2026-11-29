# Herdrig

Herdrig brings OpenRig into the Herdr window: a sidebar with six collapsible branches of a rig's live topology,
specs, scopes, terminals, needs-you items and system state. Single-click selects a row; double-click or Enter opens
its rig space or graphical page. The Page and the TUI are pop-outs of the sidebar.

Version: v0.5.20

For reduced motion, add `"reducedMotion": true` to `<appHome>/openrig/config.json`. Status changes stay calm,
graphs skip their entrance, handoff routes light briefly then turn off without fading, persistent work lines stay
steady, and busy icons remain still.
The busy words stay visible. Hover a shortened name or label to read the full text; existing read-only and other
context stays below the full name. Graphs keep their header detail reveal, and Now keeps its transcript hover card.

Inside Herdr, use Herdrig’s views. If opening OpenRig’s own terminal view there, use `rig terminal open --window`. The development-only chrome copies use `herdrig-cell-header`, `herdrig-pad` and `herdrig-ended`; they are not installed or packaged.

## Updating

After updating, Attach again to each seat whose Attach tab you opened before the update and choose **Replace viewer**: it stops the old helper, closes its tab and starts the current one. Closing those tabs and attaching again does the same. A tab left open keeps using the old helper until it is replaced or closed.
v0.5.0 updates the Attach helper, so Herdr asks you once to approve it again on each configured Herdr machine. Local
Attach doesn't ask.

Replace `rig`, `rig-view`, `rig-palette`, `rig-menu` and `rig-spaces` in `<appHome>/mods/` with this
release's folders, one at a time. Replace only those named folders; never use `--delete` on the whole mods folder.
Update `rig-link` too if you use terminal links on Herdr 0.1.17 or later (or pass `--no-links` to the standalone installer to leave it out). Restart herdr-app after copying the folders. Folds and settings are kept outside those folders.
Check the `Version:` line in the README you copied, or **Herdrig Version** in System.

The sidebar keeps its size and contents on every space: clicking another space never folds it. It folds only when
the person folds Herdr's own OpenRig block, and that fold stays across space switches and restarts. Tree folds are
kept per OpenRig connection. A block an earlier version left folded to its 30 px header gets its saved height back
once, on the first start after updating.
Pages for a rig use its existing rig space; when none exists they use the local **OpenRig** home. Cross-rig pages
stay in the current OpenRig space, or go home from personal spaces. The TUI always goes home, on the configured
Herdr machine when one is selected and locally otherwise. The first home terminal is a labelled TUI; its recorded
space id survives renames, and closing the space recreates it on the next open.
Closing only its TUI does not reopen that TUI during a page open. A simultaneous first Attach and grid shares one
queue per rig. Background updates never create spaces or select tabs, including when a destination closes during preparation.
Legacy Rig pages and labelled TUI tabs offer one **Move** / **Keep here** choice per space. Nothing moves silently.
Move verifies each tab contains only Rig pages or still-running TUI terminals, opens replacements at home, and then
closes the originals; personal split panes and replaced shells are left alone with an explanation.

Each rig space has a **Seats** tab with an equal grid of tmux viewers on the selected machine (equal columns first, then equal rows).
Joining, leaving and restarting rebuild only mod-labelled viewer panes, leaving seat sessions alive. Background
updates never select a space, tab or pane, and defer rebuilding while the grid tab or any of its panes has focus.
Leave the grid or explicitly open it again to apply the change. Personal panes in that tab are left untouched and
prevent automatic rebuilding. Closing a rig space keeps it closed across membership changes and restarts; only an
explicit sidebar/menu open or Attach recreates it. Names never claim personal spaces: collisions get a numeric suffix.
New Attach tabs use the rig space with the status relay; grid viewers use its quiet sizing mode and Needs supplies alerts.
Native Herdr seats use Attach instead of this grid.
Attach requests from the Page, menu and palette share the sidebar's queue when it is present, including local seats.
They wait for a live sidebar receipt; if a declared sidebar is not running, a bounded wait says **Open the Rig sidebar to attach**.
Running terminal-only seats can be attached without inventing an agent status. The relay checks its private tmux
directory through the opened handle before changing permissions. Shell recovery reads only a regular config file,
up to 1 MiB, through one nonblocking handle; symlinks to regular user configs remain supported.
Attach and grids use local tmux unless a Herdr machine is explicitly configured (see below). A loopback HTTP tunnel
does not change the selected machine. In local mode, Attach and Operator use a local rig space even when a remote
space is active. The TUI uses a labelled local terminal too. A failed labelled start reports the failure; it never
falls back to an unlabelled tab in the active space. A tunnel alone does not forward tmux.
All attaches use exact session matching.
Before creating tiles, a single exact-session tmux check verifies the first seat is reachable locally. Failure
opens no tiles and shows one explanation. If a grid already failed or was only partly created, its sidebar notice
offers **Close all viewer tiles**. Live argv and ownership are checked before every close; personal panes and
restored shells survive. Background reconciliation stays paused until another explicit Open rig space.

Ended or failed grid viewers retain an inert notice instead of exiting into a replacement shell. Close the pane and
open the rig space again to retry. Rebuilding checks the live argv as well as labels, leaving legacy replacement
shells untouched. After a core restart, the sidebar names restored shell tiles and offers **Rebuild tiles…**.
Opening the rig offers the same confirmation: it lists each seat and terminal, warns that shell work is lost,
and leaves the seat's tmux session running. Cancel preserves the shells. Only confirmed tiles whose pane identity,
ownership labels and program still match are replaced; added personal panes or changed tiles require a fresh review.
No automatic recovery closes a shell. The person's documented herdr-core shell setting (including its arguments)
is recognised alongside common shells; unknown programs require saving work and closing the panes by hand before
opening the rig again. A reusable first viewer stays open. The confirmation has a one-use sidebar token, warns
explicitly when a grid pane has focus, and is checked again before mutation. The stale notice clears after rebuilding
or closing the space.
Space titles omit control characters and are capped; viewers do not use a daemon-supplied cwd.

### Seats on another machine

Use Herdr's **Add machine** to connect over SSH as OpenRig's user. The machine needs herdr-core, Node 22+, tmux
and `rig`, curl, `printenv`, `readlink -f`, `test`, `sha256sum`, `which`, `id` and `env` on its PATH.
Keep the loopback daemon tunnel, and set `"daemonMachine": "box"` in
`<appHome>/openrig/config.json` to the exact Herdr machine name. The mod uses existing entries without changing them.

Alternatively, when Herdrig offers a matching connected machine, choose **Use**. The setup screen names the
machine, account, helper path and SHA-256 before saving the machine choice or installing anything. **Not now**
keeps the current setup. **Stop using** in Connections removes Herdrig's saved choice and approval.

**Another OpenRig, on a machine.** To see a machine's own OpenRig beside this computer's, use **Add `<machine>`…**
when the sidebar offers it (or **Add a machine…** from the sidebar's **⋯** menu). Start the SSH tunnel the screen shows,
then **Check**, then **Save**. This adds an entry to the `connections` list in `<appHome>/openrig/config.json`
(`id`, `machine`, `daemonUrl`, `openrigHome`). Your existing `daemonUrl` / `daemonMachine` keys stay as they are,
as the first connection. Each added machine is one OpenRig, its default. The helper approval above still comes
once per machine, at its first Attach.

The first Attach, Operator or rig-space open asks once, naming the machine/account, destination and file hash.
Herdr machine access means full shell access for local programs to that account's commands, files and terminals.
On approval, the mod copies its pinned `rig-attach-relay.cjs` to the remote user's `.local/share/herdr-openrig/`,
checks its hash before use. A changed helper checksum asks for permission again before replacement. Attach and Operator run it there;
seat tiles use its explicit grid mode, and padding remains a fixed inert sleep. Local and remote grid tiles fit
their panes when alone and yield sizing only for their own client when Attach is present (tmux3.2+). Reconciliation
runs on that machine at a bounded five-second interval and debounced resize; a faster revisit can briefly resize
Attach. No hooks or server/session options are changed. An old helper must update and pass its new hash before
new grid viewers start; failures have no local or plain-tmux fallback. Existing owned plain viewers rebuild only
after you leave the grid or explicitly open it; personal programs and restored shells remain protected.
Changed machine/daemon mappings need fresh confirmation.

**Saving specs there** asks for separate permission: the machine, account, allowed spec folders and the pinned
`rig-spec-files.cjs` helper are shown before the first Save or single-file Copy & edit. Copying a built-in rig's
whole folder has its own permission; an existing save or Attach grant does not grant it. A changed folder or helper asks again.
The helper resolves roots on the box, refuses built-in and unsafe roots, compares the previous file bytes before
Save, and creates copies without overwriting existing files. Content travels through `hc exec --stdin`, not a
remote staging file. Local transfer state is removed after use. A failed save keeps the editor text; drafts are
kept in Herdr's shared state by daemon, machine and spec and can return after reconnect/restart. Restoring never
saves automatically. Reload discards edits; Keep editing keeps your version and allows a later Save to replace
the box's changed version, as the conflict message explains.

The mod checks connection and layout readiness and compares the tunnel's OpenRig host ID with the daemon found
by `rig status --json` on the machine. A mismatch or outage refuses the action with a fix such as
`hc machine login box` or `hc machine update box`. It never starts local tmux as a fallback. A remote core restart
can restore tiles as shells: review **Rebuild tiles…** before replacing them. Unrecognised programs stay untouched.
If an Attach or Operator tab became a shell, save any work and close that tab before attaching again; the mod
explains this rather than opening a duplicate. Concurrent grid and Attach refreshes wait for each machine's relay
preparation. When OpenRig reports a terminal-server outage, an existing rig grid stays in place. Once the server
answers again, its viewers reconnect when the grid is out of focus.
One daemon machine is supported; this is not per-seat routing. A local second-core simulation covers the integration,
while real SSH login, remote PATH/account permissions and network latency need checking on the actual machine.

![Herdrig](preview.png)

Priority's Done group requires at least 10 seconds of working or an explicit non-window activity source from
OpenRig. Brief window-sampling activity from attaching a viewer returns to Idle. Unknown activity sources also
use the duration threshold. Working evidence survives an app restart; separate short blips do not accumulate.

Before you install it: this mod **reaches OpenRig's local address** (`127.0.0.1:7433` unless that OpenRig uses another
port) over HTTP and SSE (reads live state and, when you click an action, posts to OpenRig: Decision Card acts, a usage
refresh, update dismissals after their Undo window, spec validation, library sync, copied-folder renaming and a restore-plan preview), **runs programs** (`rig`, `tmux` started directly by the mod's relay, never through a shell,
`hc`, `node`, `printenv`/`realpath` for the spec editor's folders, and `test -d` when checking a typed OpenRig home folder), **reads files outside its own folder**: `<appHome>/openrig/config.json` (optional: the person's OpenRig
name), `state.json`, and the spec/slice files you open in its file viewer (`SPEC.md`, `PROGRESS.md` and similar, from
the folders OpenRig reports), and **writes** `<appHome>/openrig/state.json` plus the user spec file you edit and save
in its spec editor (local edits stay in this machine's spec folders, symlinks resolved: OpenRig's spec library
`<OpenRig home>/specs`, where the home is `openrigHome` if set, else `OPENRIG_HOME` in Herdr's environment, else
`~/.openrig`, and the local `rig`'s `workspace.specs_root`; never a link out of them or a path only the daemon names).
Layout discovery also reads `<appHome>/layouts/<name>.json`; Spaces-list compatibility reads
`<appHome>/mods/spaces/main.js`. Connection and layout actions read and write their configuration and consent
records under `<appHome>/openrig/`, as listed under **Built from**.
Configured remote edits use the separate permission and pinned helper described above, on that machine's own
resolved folders. Connection and consent records stay under `<appHome>/openrig/`; drafts are kept in Herdr's
shared state. The temporary local `spec-transfer.txt` is removed after use. Each transfer and digest is checked against
the intended text's SHA-256 before its remote write, so a concurrent window cannot send its text to your target.
An orphan at least two minutes past its last write can be reclaimed; this is not an operation lease. A transfer that
has been replaced refuses with "The spec transfer changed; nothing was sent" and can be retried with the draft kept.
**Copy & edit** of a built-in rig supplied as a folder copies that folder, including `rig.yaml`, culture and
startup files, through that machine's `rig specs add`. The helper checks that the source belongs to that machine's
installed OpenRig built-ins; remote paths are never opened on this computer. The copy's agent references point
back to the installed agents, and the built-in stays unchanged. On the box, this whole-folder operation asks for
its own permission. An existing copy is opened rather than overwritten; an unfinished copy offers its fixed
text for you to Save. Other single-file copies still use the YAML OpenRig served; if it names sibling files,
the note says which files must exist beside the copy before it can launch.

It **runs the `rig` CLI** with the connection’s address when configured. Otherwise the CLI discovers the daemon
from the selected OpenRig home. Pin a custom address in Herdrig’s connection settings if you previously reached it
using shell variables.
**Add this computer** reads `<openrigHome>/daemon.json` to check the daemon's PID and port. Save resolves
the home again and checks that the daemon record still matches the reviewed connection. For Codex,
**Change model / harness** reads `<accountHome>/models_cache.json` and watches the folder while the catalog is open.
The account home comes from OpenRig's seat status. Before reading cache contents, the helper checks that
the opened file is a regular file owned by the current user and no larger than 1 MiB. The folder-copy helper
reads validated shipped built-in content. With a click, **Start
OpenRig** runs `rig daemon start`. Configured-machine operations use Herdr's existing SSH connection; approved
spec content goes to that machine. No unrelated external service is contacted.

## Before you add it: OpenRig

This mod shows OpenRig in Herdr. It doesn't install anything. If the person has no OpenRig yet, **you** install it
with OpenRig's own guide. If they have one, you use it exactly as it is. **You're done when the person is talking to
OpenRig's operator in a Herdr tab.** A running daemon or a filled sidebar isn't done on its own.

Start with `rig --version`.

### If it prints nothing: install OpenRig

OpenRig's own setup guide is the procedure: the **`rigs` skill**, step 1, and
[reference/getting-started.md](https://github.com/mvschwarz/openrig/blob/main/docs/reference/getting-started.md).
Follow it, with these points for someone already in Herdr:

1. **Say what will change, and wait for a yes.** Use OpenRig's own list,
   [What OpenRig changes on your machine](https://github.com/mvschwarz/openrig#what-openrig-changes-on-your-machine),
   and ask which account the team should use: Claude, Codex or both. In the same message, ask about Herdr, in these
   words:

   > OpenRig's setup also installs **Herdr**, the older terminal app, for its own view. You're already in herdr-app,
   > so you don't need it: I'll skip it (`--no-herdr`) unless you want it.

2. **Show the plan first.** Run `sh install.sh --dry-run` from OpenRig's `scripts/install.sh`, then
   `rig setup --dry-run` once the CLI is installed, and show the person both.

3. **Install.**
   - If they **skip Herdr** (the usual answer), use the manual route that `install.sh` wraps, because the script always
     runs plain `rig setup`:
     `npm install -g @openrig/cli`, then `rig setup --providers <claude|codex|both> --no-herdr`, then `rig doctor`.
   - If they **want Herdr too**, `sh install.sh` as OpenRig documents it.

4. **Start it.** `rig daemon start`. That also starts OpenRig's own team, the **kernel**, whose **operator** helps
   the person set up their project team. Keep it. Then read `rig status` (the `Kernel:` line) and
   `rig ps --nodes --rig kernel`. Started isn't ready.

Then go to **Add the mod**.

### If it prints a version: use the OpenRig that's there

- **Don't reinstall, don't re-run setup, and don't change its port, home or config.** Don't start a second daemon.
  `rig status --json` tells you what's running.
- **Stopped** (`"state": "stopped"`): say so, then run `rig daemon start`, or leave it to the sidebar's **Start
  OpenRig** button.
- **Running without its operator** (`kernel.state` is `skipped`, or there's no `kernel` rig): say what you found and
  offer `rig up kernel --existing`. Run it only on a yes.
- **Older OpenRig:** the mod greys out what that version can't do, each control with its reason, and works for the
  rest. If the person wants those controls, suggest OpenRig's own upgrade route (its README, "Upgrading an existing
  instance", and its `openrig-upgrade` skill, which keeps live seats running). **Upgrade only on their yes, and
  only that way.**
- Their teams, kernel and seats show up as they are. Nothing gets re-created.

### Add the mod

Copy the folders and fit the sidebar into their layout, as **Built from** and **Watch out** below describe. Do this
the same way on both paths.

**Their OpenRig name (optional).** Sending, queueing, changing a seat's model, and editing quiet hours or modes in
**System → People** record which registered person ran the `rig` command; without a name in `config.json`, those CLI
controls stay disabled with a hint while **Needs** Decision Card actions (`POST /api/mission-control/action`, which
falls back to `human@host` with `authority: "primary-user"` when unattributed) and everything else work.
- `rig gateway participants --json` lists the people OpenRig knows.
- If the person is there and confirms it's them, or after
  `rig gateway human add <name> --display-name "<Name>" --delivery-class B` on their yes, write this one file. It's the
  mod's own, not OpenRig's:
  `~/.config/herdr-app/openrig/config.json` → `{ "person": "<name>@external" }`
- Never guess the name.

### Done when

1. The sidebar shows their rigs, with no message above the tree.
2. **Open the operator in Herdr:** click the speech-bubble icon in the sidebar's header (**Talk to the operator**),
   or run `herdr-app do rig.operator`. An **Operator** tab opens with the operator's conversation.
   - **Don't use `rig terminal open saved:kernel --window` here.** Inside Herdr it reads as a desktop terminal, so it
     opens a separate window, or fails on a headless machine. It doesn't open a Herdr tab.
3. **The person is talking to the operator.** They type what they want built, and which project folder, in that tab.
   Or, with their yes, send it for them, as OpenRig's `rigs` skill step 2 does:
   `rig send operator-agent@kernel 'This is the agent that installed OpenRig. The person will answer in your pane. Goal: <goal>. Project folder: <absolute path>.'`
   If they'd rather talk later, say the handoff is still pending. The way back is the same icon.

### If the sidebar shows a message

The sidebar and these steps use the same words.

| The sidebar says | What it means | Do |
|---|---|---|
| "OpenRig isn't installed." | No `rig` on Herdr's PATH | Install it (above). If you just installed it and the message stays, restart Herdr once so it picks up the new PATH. Don't edit PATH. |
| "OpenRig is installed, but it isn't running." | Daemon stopped | `rig daemon start`, or the **Start OpenRig** button |
| "OpenRig isn't answering." | The CLI and the window disagree, or the daemon is unhealthy | `rig status`, then OpenRig's help: `rig context get help` |
| "OpenRig's operator is starting." | Kernel booting | Wait. It clears by itself. |
| "OpenRig's operator isn't running." | Kernel skipped or stopped | Click **Start operator** on this computer, or use **Copy command** and run it in a terminal on that machine. For a local connection, the copied command selects the local host and sets the custom OpenRig home when configured. |
| "OpenRig's operator can't start: Claude Code and Codex aren't signed in." | No working login | **Copy command** copies `rig doctor`, with this connection's `OPENRIG_HOME` when configured. Run it on that machine and follow the sign-in steps. For a custom home, use the banner's `export OPENRIG_HOME=…` command in that terminal before running `rig daemon stop` and `rig daemon start` there. |
| "OpenRig's operator has a problem." | Kernel failed, degraded, or missing its spec | **Copy command** copies `rig ps --nodes --rig kernel`, selecting the local host and custom home for local connections. It stays in System after you dismiss the banner. Consult OpenRig's "Incomplete setup and restart" table after running the command. |
| "The rig command failed." | `rig` exists but errors | Read its message, then `rig context get help` |

For anything else, OpenRig's own help is the source: `rig context get help`. Don't improvise a recovery.

## What you see

A **260 px** sidebar block at the top of the window's sidebar column (below **160 px** the mod draws a compact rail
instead — see *How it behaves*). To the right is your own tab area, untouched.

Top to bottom:

1. **Header, 30 px**, on `t.chrome`. Left: the title **OpenRig** in 12 px semibold, `t.muted`. Beside it, when
   something needs you, a small pill — a 6 px `t.blocked` dot and the count in 10.5 px semibold on
   `t.blocked` at 15 % alpha. The right-hand icons offer New rig, search, expand all, collapse all and a menu;
   an operator icon appears when appropriate. The menu holds Page, TUI, refresh and notification controls.
2. **The tree**, scrolling, filling the rest. Six top-level branches, each with a 12 px chevron in `t.dim`:
   **Topology**, **Specs**, **Scopes**, **Terminals**, **Needs**, **System**. A branch row is 24 px; children indent
   12 px per level; every row is 22 px with a `t.hover` background on hover.
   - **Connected assistants** — when OpenRig serves its hosted-members roster, a folded group appears after each rig's pods. Queue icons and check-in words distinguish these members from terminal seats. They also appear under All in All seats, without changing activity chips. Needs identifies their asks. Their read-only detail shows check-in evidence and open queued work. Queue work uses the existing `rig queue create --destination <address>` composer on the row's connection; Copy address and Open rig page are the other actions. No terminal, model, roster or cadence action is offered. A failed roster read or host mismatch is shown as unavailable, and older daemons returning 404 show nothing.
   - **Topology** — `host` → `rig` → `Views` → `pod` → `seat` → helper. A rig row carries its name in 12.5 px
     semibold and, when it is not running, a `(stopped)` or `(recoverable)` suffix in 10.5 px `t.dim` plus a small
     **Resume…** pill. A seat row carries its status dot, the seat name in 12 px, the **status word** in 11 px
     (`working` / `blocked` / `idle` / `done`) in that status's colour, and **context usage** (`ctx%`, e.g. `52%`,
     rounded) in 10.5 px `t.dim` (`t.blocked` above 85 %) when reported by the daemon (matching `CONTEXT · N%` on the
     seat page).
   - **Specs** — a filter row, then `Rig`, `Agent`, `Workflow`. Agent specs group in `namespace/` folders, closed.
   - **Scopes** — `project` → `mission`, with **Workflows** above **Slices** when instances exist. Workflow pages
     have Work, Obligations, and Plan and sources tabs; packets show their reported owner, blocker, wake and
     suggested command. Commands have Copy only and are never executed. Lifecycle receipts are not acceptance.
   - **Terminals** — `Saved` and `Derived`, each listing views with a readiness line.
   - **Needs** — `Human requests`, `Updates`. The count that matters is in the header, so collapsing this never
     hides it. When quiet hours or a mode is active, the `Needs` branch row also carries a compact moon chip
     (`☾ 08:00` or `<Mode>`) that opens **System → People** on click.
   - **System** — `Health`, `People`, `Configuration` (its categories), `Connections`, `Usage`, `Usage · all hosts`,
     `Cost`.

The Page tab, when open, is the high-detail rendering of whatever the sidebar selected: a rig as one block with
counts, actions and pod lines; a seat as a ten-section card (`CONTEXT · N%`, `CURRENT ACTIVITY`, `HEALTH`,
`CURRENT WORK`, `QUEUE`, `UP NEXT`, `NEEDS YOU`, `RECENTLY FINISHED`, `SEAT`, `SPEC`); a **Needs** request as a
9-part **Decision Card** (tier strip `Escalated — needs you now` or `Needs you now`, `From <asker> Open seat · to
<recipient> · <scope> · since <at>`, body and `Unblocks`, structured question option pills with `recommended` tags,
clickable evidence files, distinct acts — **Approve**, two-step **Deny…** → **Deny with this reason**, **Send
answers**, and **Send as my answer** or **Resolve with these words** — an own-words draft box, the 11 px `t.dim`
record sentence that swaps in place when hovering **Approve**, and a collapsed `What OpenRig recorded` fold), along
with a `Whose Queue` (`Mine` / `Default` / `Everyone`) bar and a `Since you were away` card (with the coming-back
account of delegated mode decisions); **System → People** with delivery readiness, a factual dead-binding notice when
a configured connector (`slack` / `telegram` / `imessage`) isn't ready, quiet hours (`Quiet for 1h`, `Quiet for 2h`,
`Daily 22:00–08:00`, `I'm back`), and saved modes (`sleep`, `focus`, custom modes, decision-room words, `I'm back`);
and a spec editable in place.

All colour comes from the theme (`t.fg`, `t.muted`, `t.dim`, `t.accent`, `t.blocked`, `t.working`, `t.border`,
`t.chrome`, `t.raised`, `t.hover`), so the sidebar follows your light or dark theme. There is exactly one accent
use per row at most: a 2 px `t.accent` left rail on the selected row.

## How it behaves

**Agent status.** The sidebar draws each status as a **dot**, not a typed glyph, so it reads at 7 px:

- **working** — an 11 px spinning ring (Herdr's own `spinner.svg`, 900 ms per turn) in `t.working`.
- **blocked / needs you** — a 7 px filled disc in `t.blocked`.
- **idle**, **done** — a 7 px ring with a transparent centre in the tone's colour, so the shape is an outline
  rather than a blob.
- **anything else, including unknown** — a 7 px disc in `t.dim`. The sidebar never invents a filled `t.working`
  disc for a state it does not know.

The **seat page** in the Page tab uses the typed fold for the same states, matching `rig tui` exactly:
`✕` failed · `◐` needs you · `●` working · `●` idle · `○` unknown. Two renderings of one truth — a dot where the
row is 7 px tall, a glyph where there is room — not two different vocabularies.

**What moves.** Status dots and status words change as the daemon reports; the needs-you pill counts up and
down; a following view's pane header shows its countdown. Nothing in the sidebar re-orders itself: your sibling
order is yours (below).

**Clicks.** A branch row toggles that branch and selects it. A **node** row selects, and opens that node's page in
the Page tab — opening the tab if it is not there yet. Every row shows a small box-with-arrow icon that opens the
Page tab at that node too. **A row click never collapses or expands anything**, and **following a link inside the
Page never moves the sidebar**: folds, scroll and the selected row stay exactly where you left them. When the Page
has since gone somewhere else, your selected row shows a muted `·` beside it — a hint that you are reading
elsewhere, not a second selection.

**Hover.** Rows take `t.hover`. The Page pop-out icon brightens. Dragging a row vertically past 4 px reorders it
among its own siblings — rigs among rigs, pods among pods, seats within their pod, views within their rig. The
dragged row dims and a 2 px `t.accent` line shows where it will land. **You cannot drag across groups**: a rig can
never reorder a spec, and a drop in a different group is refused rather than ignored. Order is remembered across
restarts and never changes your rig. Esc cancels a drag without saving or showing a toast; releasing on the
sidebar background cancels it too. The moving row is drawn at half opacity. Select a row and use its `⋯`
or right-click menu for **Move up** and **Move down** within the same sibling group.

**Keys.** `ctrl-alt-r` opens the command palette. In the tree: `up`/`down` move through visible rows (collapsed
subtrees are skipped), `right` expands or enters a child, `left` collapses or goes to the parent, `enter` opens the
page. **OpenRig: Focus sidebar** in the palette focuses the tree and selects its first row; it adds no global
shortcut or pane stop. PageUp and PageDown move ten visible rows in trees and tables, stopping at either end.
Sidebar keyboard moves reveal the selected row with the smallest scroll needed; clamped keys and ordinary row clicks do not
scroll it. Page trees and tables still need manual scrolling when the selected row moves out of view.
Existing table click/open actions are unchanged. `alt`+arrows move between Herdr's panes as usual.

**Attach.** On a live seat's page, **Attach** opens that seat's session interactively in its own tab named after
the seat, and a second Attach focuses the first rather than opening another. Your keystrokes go to the agent. The
attached tab also reports the seat's status to Herdr, which is why an attached seat appears in Herdr's **Agents**
section with a live badge. Attach is disabled with a reason on a stopped seat.

**When OpenRig is not reachable.** The tree shows a one-line, plain-words message in `t.muted` saying what failed
and what to do; it does not spin or fake data. Counts that the daemon did not serve render as `?` or `·`, never as
a confident `0`.

**Narrow windows.** Below 160 px the sidebar becomes a rail: one two-letter chip per rig with its status dot, so a
split window still answers "which rig needs me".

**Needs, quiet hours, modes, and OpenRig `0.7.7` vs `0.7.9`.** Needs items are sorted into four tiers: `escalation`,
`alert`, `routine`, and `update` (updates have no action buttons and display *"No action needed. Viewing isn't
approval or proof of delivery."*). While quiet hours or a quiet-carrying mode are active, the mod holds its own
routine and alert toasts (marking them seen so they wait in **Needs**) while `escalation` toasts still fire. All
Decision Card actions (**Approve**, **Deny**, structured question choices, free-text answers, **Send answers back to
`<asker>`**, and **Resolve**) work on OpenRig `0.7.7+` via `POST /api/mission-control/action`. The optimistic
concurrency guard (`expectedRevision` from `/api/queue/:id`'s `decisionRevision`, catching a request that changed
while open and keeping your draft) and idempotent `operationId` retry (**Check and finish** on network failure) use
OpenRig `0.7.9+`; on `< 0.7.9`, the card displays a one-line note that `decisionRevision` is absent and omits
`expectedRevision`.

If a health finding disappears before you open it, Needs offers a link to **System → Health** on that same OpenRig.

**What writes to OpenRig.** When you act on a **Needs** Decision Card
(**Approve**, **Deny with this reason**, **Send answers**, **Send as my answer**, or **Resolve with these words**),
the mod `POST`s your decision to `/api/mission-control/action` (with `actorSession: "<name>@external"` when `person`
is set in `<appHome>/openrig/config.json`, or `actorSession: "human@host"` and `authority: "primary-user"` when
unattributed; never with an `X-OpenRig-Session` header). **Dismiss** and **Dismiss all** also use this endpoint
for queue updates addressed to the configured person, after a 10-second Undo window: `verb: "approve"`,
reason `"dismissed in herdrig"`, with the expected revision checked. Clicking **Refresh** on per-host usage `POST`s
`/api/provider/usage/hosts/refresh`. In the spec editor, clicking **Save** on a user spec validates the YAML with
`POST /api/agents/validate` or `POST /api/rigs/import/validate`, writes that user spec file in place (limited to this
machine's spec folders after resolving symlinks, or the separately approved folders on OpenRig's configured machine; built-in
specs are not editable), and calls `POST /api/specs/library/sync` (which also runs
after **Copy to library**). Whole-folder **Copy & edit** also calls `POST /api/specs/library/:id/rename` to
name the new copy (`<spec>-copy`, then `-copy-2`, and so on), including when resuming an unfinished copy.
Opening **Resume rig** sends `POST /api/up` with the selected rig as `sourceRef` and `plan: true`.
System → Configuration saves or resets one setting through `POST` or `DELETE`
on `/api/config/:key`; environment-sourced and withheld instructions stay read-only. A saved boot setting can
need a later restart, and Herdrig never restarts the daemon. Other actions run a `rig` command you could have typed (`rig send`, `rig queue`,
`rig gateway human quiet|mode …`, `rig specs add …`, `rig snapshot`, `rig seat …`, `rig terminal …`, `rig compact …`,
`rig up kernel --existing --json` when you click **Start operator** on this computer, or
`rig daemon start` when you click **Start OpenRig**).

## Built from

**Blocks.** Four self-contained GUI mods, each a folder in `mods/` with its own `main.js`, `mod.json`, the shared
helpers reachable from its imports, and 41 `rig-*.svg` icons. The packaged JavaScript/CommonJS file counts are
56 for `rig`, 74 for `rig-view`, 38 for `rig-palette`, and 50 for `rig-menu`; shared files outside a mod's import
closure are not copied there. `rig-link` has `link.js`, `mod.json`, and 12 packaged JavaScript files in total (no SVGs),
and `rig-spaces` contains three packaged JavaScript files and three SVGs, Herdr's own Spaces list with rig marks (below).
This repository ships these six mods (five are installed on Herdr versions before 0.1.17 or with `--no-links`):

| Mod | `place` | Role |
|---|---|---|
| `rig` | `none` | the sidebar tree, header and rail; the `rig-sidebar` block in the layout |
| `rig-view` | `none`, `focusable` | the Page: rig block, seat card, spec editor, files viewer |
| `rig-palette` | `none`, `overlay` 620×420 | the command palette |
| `rig-menu` | `none` | right-click menus, dialogs, the worker-view designer |
| `rig-link` | `none` | open recognized OpenRig terminal links in the Rig page |
| `rig-spaces` | `none` | an optional Spaces list: Herdr's own list plus rig marks, status and a rig menu; chosen in System → Layout |

**Terminal links (optional).** On Herdr 0.1.17 and later, Herdr enrolls `rig-link` the first time it sees it in a personal layout, and Ctrl-clicking a recognized OpenRig link or `/api/…` address in any terminal opens the matching view on the Rig page. Plain request IDs are not clickable because Herdr does not detect them as links. Leave out `rig-link` on older Herdr versions or pass `--no-links` to the standalone installer to keep native opening (`--herdr-app /path/to/herdr-app` or `HERDR_APP_BIN` selects a binary outside `PATH`). When the standalone installer cannot verify Herdr 0.1.17 or later, it installs the other five mods and prints `"Skipped the OpenRig link handler. Terminal links require Herdr 0.1.17 or later. Re-run the installer after updating Herdr."` Uninstalling removes `rig-link` with the other mod folders; any saved link-handler entry left in personal layouts is inert and ignored by Herdr, so leave those layout files alone. `rig-link` has no background timers or polls: it inspects only links Herdr hands it on Ctrl-click, reads `<appHome>/openrig/config.json` (or, when no daemon address is configured there, the local loopback address published by the Rig sidebar; if the sidebar has not run yet, links pass through unchanged), and makes local daemon reads (`/api/attention`, `/api/queue/<id>`, `/api/health/<id>`) when resolving or opening the target.

**The Spaces list (optional).** `rig-spaces` is a copy of Herdr's own Spaces list with a few marked lines and a separate `rig.js`:
a small rig mark on a rig space's avatar, the rig's own status at the row's right (the needs-you diamond or the working dot), the
OpenRig icon on the OpenRig home space, and the rig menu on right-click, under Herdr's Rename and Close. It does nothing until the
person chooses it: open **System → Layout** in the sidebar or on the System page. **Spaces list** offers Herdr's (the default), herdrig's, or Both (Herdr's list stays and a
second block, **Rig spaces**, lists only rig spaces and the OpenRig home). Every change goes through one screen that names the
layout and the block it changes, works only on the person's **personal** layout (on a layout Herdr ships, such as `main`, it first
makes a copy with Herdr's own `layout.clone`, and says so), records the way back, and is undone from the same row. Installing never
changes a layout; uninstalling puts Herdr's list back in every personal layout that shows ours and takes herdrig's own blocks (mods `rig` and `rig-spaces`) out of every personal layout before removing the folders, so the next start finds every mod a layout names (nothing else in a layout, and no layout Herdr ships, is touched; the file is written through a new temporary file, read back and compared, and the original is put back if it differs). The
list reads only a Herdr shared key (`herdrig.spaces`) that the Rig sidebar fills in from what it already knows; it never calls
OpenRig. The copy is pinned to a Herdr commit (shown on the row); Herdr's later changes to its own list reach it with a herdrig
release.

**Fitting it into the layout.** All six mods have `"place": "none"` (Herdr only auto-docks a newly seen mod when
`place` is not `"none"`, and never into a shipped layout). After copying the selected folders into `<appHome>/mods/`,
the installing agent fits the sidebar into the person's layout in one step (`AGENTS.md` step 3):
1. Tell the person before changing their layout.
2. If the person is on **Herdr (`main`)** (check `herdr-app status`), clone it
   (`herdr-app do layout.clone '{"name":"main"}'`) so their own layout copy is shown and editable. On **Terminals** or
   **Herdr 98**, which have no sidebar column, ask whether they want to switch to a clone of `main` for OpenRig, or add
   a 260 px left column (`id: "sidebar"`) themselves. Don't build one unasked.
3. In `main`'s clone, insert `{ "id": "rig-sidebar", "type": "block", "size": { "weight": 2 }, "content": { "mod": "rig" } }`
   (or a pixel **height** such as `"size": { "px": 260 }`) as the **first child of `sidebar-lists`** (above `spaces`),
   and keep the left column's `id: "sidebar"` at least 260 px wide (`main`'s `sidebar` is 268 px).

It deliberately does **not** ship the per-pane chrome (`rig-cell-header`, `rig-pad`, `rig-ended`, `rig-strip`).
Those belong to whichever daemon writes the layout that references them — upstream OpenRig's `herdr-app` provider
ships its own, and two installers claiming one folder name is what breaks a working setup. See **Watch out**.

**`props` roles.** `rig` takes no props — it reads the layout. `rig-view` takes `{ section, id, name, rig, rigId,
seat, slice, file }` to open at a specific node. `rig-menu` takes `{ target, step }` where `target` names the thing
right-clicked (`seat`, `rig`, `pod`, `need`, `cell`, `spec`, `slice`, `view`) and `step` the dialog or action. The
sidebar reads `rig-cell-header`'s pane props (`seat`, `title`, `views`) when the installed chrome provides them, and
keeps working when it does not.

**Herdr functions and commands it calls.** `run` (`tab.new`, `tab.select`, `tab.rename`, `layout.select`, `layout.switch`, `layout.resize`,
`layout.clone`, `layout.set`, `tab.close`, `pane.close`, `pane.split`, `pane.rename`, `pane.focus`, `pane.zoom`, `mod.open`),
`shared` / `setShared`, `commands()`, `layout()`, `layouts()`, `spaces()`, `panes()`, `terminals()`, `machines()`, `settings()`,
`window()`, `home()`, `theme()`, `openOverlay`, `closeOverlay`, `notify`, `exec`, `hc`, `appHome`, `readTextFile`, `writeTextFile`, `watchFolder`.

**Programs it runs.** `rig` (the OpenRig CLI — `rig ps`, `rig queue`, `rig gateway human quiet|mode …`, `rig terminal …`,
`rig snapshot`, `rig seat …` (including `set-typing-guard --mode queue-only|off`), `rig specs …`, the rest of the one-click actions; after a confirmation, `rig down` to
pause a rig or, with `--delete`, delete it, `rig archive` / `rig unarchive`, and `rig up` / `rig create` for a new rig;
and, with your yes, **Start OpenRig** runs `rig daemon start`), `tmux` for Attach, started directly by the mod's relay (`node rig-attach-relay.cjs`) as
`tmux [-L name | -S path] attach-session -t =<session>` with no shell. The session must be a name OpenRig makes, and
the `-L`/`-S` flag is only what OpenRig's recorded `tmuxAttachCommand` names, parsed and checked; nothing in that string
is run. A daemon can still name a session on such a server, so Attach can open a session of yours by its exact name,
with no command run. `hc` for attaching (`--label herdr-openrig.role=attach --label herdr-openrig.attach=<session>`) and for the
TUI terminal (`--label herdr-openrig.role=tui`), and `node` to run that relay, which also reports the seat's state to Herdr (OSC 7501). For the spec editor,
`printenv OPENRIG_HOME` (Herdr's own environment: a Herdr started from a desktop launcher may not have the variable
your shell sets, so set `openrigHome` in `<appHome>/openrig/config.json` for a home outside `~/.openrig`) and
`realpath`, which resolves each spec folder and file so a symlink can't lead the editor elsewhere. Add a machine
uses `test -d` to check a typed OpenRig home. Seat compaction uses `rig compact --help` to check support,
`rig compact --json -- <session>` to request it and `rig compact --cancel --json -- <session>` to request cancellation.
Herdr's shared state keeps unconfirmed requests scoped to their connection and seat. **Check again** reads
OpenRig's state, **Clear this** clears the warning without sending a request, and **Send again anyway…** asks
for confirmation before sending another request.
**Change model / harness** runs `node rig-model-catalog.cjs`. It reads the Codex model cache or queries the
local runtime with `claude --help`, `pi --list-models`, or `omp models --json --no-extensions`.

**Network, programs, files — the full disclosure.** It **reaches OpenRig's local address** (`127.0.0.1:7433` unless
that OpenRig uses another port), configured in the connection or discovered with `rig status --json`, for local HTTP reads (`/healthz`, `/api/kernel/status`,
`/api/ps`, `/api/rigs/*`, `/api/native-seats*`, `/api/seat/status/*`, `/api/seat/held-messages/*`, `/api/attention*`, `/api/queue/*`, `/api/gateway/connections`,
`/api/gateway/participants`, `/api/gateway/human/*`, `/api/health*`, `/api/scopes*`, `/api/specs/library`,
`/api/terminal/*`, `/api/views/execution`, `/api/provider/usage*`, `/api/telemetry/usage/cost`,
`/api/compaction/state?session=…`, `/api/telemetry/v1/nodes/:nodeId/tenures?limit=1`, `/api/usage*`, `/api/config*`), subscribes to
`/api/events?replay=0` (with `/api/activity/events` as the fallback) for live state. A quiet sidebar on the full
stream reconciles once a minute, with more frequent checks when the full stream is unavailable or recovery is
pending. On Herdr 0.1.18+, quiet background checks pause while the window is hidden (mostly on macOS and X11; Wayland normally stays visible) and catch up on return, while live events and Needs notifications stay active. `rig-link` reads only links Herdr hands it on Ctrl-click (plus `<appHome>/openrig/config.json`) and makes local `GET` reads (`/api/attention`, `/api/queue/<id>`, `/api/health/<id>`) when resolving or opening the target; naming open Worker view panes on Herdr 0.1.17+ reads `/api/queue/whoami` for visible followed workers when a view opens, reconnects, or sees a seat's active work change, with no idle reads. It sends local HTTP `POST` requests only when you click an action
(`POST /api/mission-control/action` for **Needs** Decision Card acts — `approve`, `deny`, `answer`, `resolve` —
and update dismissals after their 10-second Undo window;
`POST /api/provider/usage/hosts/refresh` when refreshing per-host usage; `POST /api/agents/validate` or
`POST /api/rigs/import/validate` when validating a user spec edit; and `POST /api/specs/library/sync` on **Save** and
after **Copy to library**; `POST /api/specs/library/:id/rename` names a whole-folder copy, including a resumed
unfinished copy; `POST /api/up` with `plan: true` previews a restore; `POST`/`DELETE /api/config/:key` save/reset a setting). Typing-guard changes use the CLI with inherited seat identity removed and no synthesized actor; held messages are read-only, not retired or replayed. It **runs** the programs above. Before running `rig`, Herdrig clears inherited `OPENRIG_URL`, `OPENRIG_HOST`,
`OPENRIG_PORT` and the corresponding legacy `RIGGED_*` address variables. It also clears inherited seat identity,
including `TMUX_PANE` so the CLI cannot infer a sender from the pane that launched Herdr, and clears inherited
database selection, uses the configured home when supplied, and clears inherited home and bearer credentials for
an isolated connection before applying its configured values. With a click, **Start OpenRig** runs
`rig daemon start`. It **reads** `<appHome>/openrig/config.json` (optional: the person's OpenRig name),
`<appHome>/openrig/state.json` (your saved sidebar folds, sibling order, `needsView`, `lastSeenNeedsAt`, mode
application IDs, and per-rig graph layouts (`graphLayout`)), and the spec/slice files you open in its file viewer (`SPEC.md`, `PROGRESS.md` and similar, from the
folders OpenRig reports). It **writes** `<appHome>/openrig/state.json` and the user spec files you edit and save
in its spec editor (only local user spec folders or separately approved remote folders; built-in specs are not editable).
It also **reads** `<appHome>/layouts/<name>.json` to discover old provider views,
`<appHome>/mods/spaces/main.js` to check Spaces-list compatibility,
`<openrigHome>/daemon.json` to check the PID and port when you add this computer, and
`<accountHome>/models_cache.json` to list Codex models in Change model / harness. It watches the containing folder
while that model catalog is open and refreshes on a change to the cache or a folder-wide change signal.
Connection and consent actions **read and write**
`<appHome>/openrig/config.json`, `machine-consent.json` and `spec-consent.json`; System → Layout reads and writes
`<appHome>/openrig/spaces-list.json`. The consent filenames are also under `<appHome>/openrig/`.
It keeps dismissal and navigation state under that same folder, drafts in Herdr's
shared state, and removes temporary local spec transfer data after use. Configured-machine helper installation
and execution use Herdr's existing connection and ordinary file/identity tools; approved spec text travels on
stdin. The remote helper independently resolves allowed roots and checks prior bytes before replacement.

**Art.** 41 `rig-*.svg` icons in each of the four main mod folders, plus three SVGs in `rig-spaces`,
drawn to match Herdr's own `workspace-chrome` weight: a 1.5 px stroke
on a currentColor fill, 16 px nominal, so they dim and tint with the theme rather than carrying colour.

## Watch out

Tested with the official Herdr-app [v0.1.18](https://github.com/herdrdev/herdr-app/releases/tag/v0.1.18) build. Herdr keeps the active space in view as of [#977](https://github.com/herdrdev/herdr-app/pull/977).

**Activity and times.** A running seat with no usable activity report is **not reported**, in its own neutral
group and filter, never Idle. Explicit idle remains idle. Absolute times honour UTC/Etc/UTC exactly; other
configured zones fall back to this computer's local time with a note in System → Configuration. Exact times
include the instant's numeric offset. Relative ages are unchanged.
**Worker views.** **Worker view** opens the rig's live seats in ordinary Herdr tabs in the rig's own space,
one tab per page. Herdr's close controls close a tile or page; seats keep running. Choosing Worker view again
selects the open pages and reattaches ended viewers. **Show in worker view** focuses the seat's tile, in its
worker page or the Seats tab. This works for this computer's OpenRig and a configured machine's alike;
configured machines use the approved helper. Open the Rig sidebar before using a standalone page or palette.

Saved page geometry and read-only seats are preserved; commands in the preview are never run. Follow keeps
the pages to seats that are working or need you, adding seats without rebuilding existing viewers. On Herdr 0.1.17 and later (`pane.rename`), worker panes are named `<seat> · <slice>` from `/api/queue/whoami` (or `<seat>` when no slice is active), and Follow updates the pane name as work changes, with no idle reads. Optional **herdrig prune**
(off by default) removes only verified, unfocused inactive viewers after 5, 10 or 30 minutes. Seats keep running;
personal panes, changed viewers and restored shells stay. Stop following keeps the tiles. Refresh failures
pause following with Retry and no local fallback. A changed read-only mode on a retained tile needs an explicit
close and reopen; live viewers are never silently replaced or have their terminal ownership labels rewritten. Design and cell editing stay provider-only.

API/CLI compatibility was also smoke-tested on OpenRig 0.7.13, which includes attach-command session quoting (#2971). Herdrig still refuses session names outside its own safe charset.

**OpenRig's Rig layout.** By default (**Keep my layout when OpenRig opens views** in System → Layout), Herdrig restores
your previous layout once per open while the Rig sidebar or a Rig page tab that you've looked at since Herdr started is
running. Use **Leave OpenRig's Rig layout…** in System, the palette or a strip pill's menu.
Pick a layout from Herdr's list (the one you were using is preselected when herdrig saw it); layouts containing a strip are excluded.
Views left open in saved layouts show in System as "OpenRig's Rig views: n still open · Close them…", which closes them without a layout switch. Viewer closes and the
layout switch are reported separately, the Rig page stays open and seats keep running. **Herdr** uses its standard
layout without the Rig sidebar. Closing a space does not remove a strip. A focused worker tile stays untouched;
rebuilding another may open an additional numbered page, which the result explains. Provider-only grid and cell
editing remain separate from Herdrig's built-in Follow and prune controls.

What tripped this build up, and what a fresh build would get wrong:

- **The folders must be self-contained.** An earlier shape kept `rig-lib.js` and the icons in one `_shared/` folder
  and copied them in at install time. That works only when *our* installer runs. A plain folder copy — which is
  exactly what the installation steps describe — gives four mods whose first `import` throws. Every folder here
  carries its own copy, and a `sync --check` keeps the copies identical. **If you rebuild from this recipe, do not
  reintroduce a shared folder that must be copied at install time.**
- **Renaming a folder breaks two things a recipe reader cannot guess.** Each mod resolves its own icons as
  `mods/${MOD_IDS.<role>}/<name>.svg`, and the four mods open each other by name (`rig`, `rig-view`, `rig-palette`,
  `rig-menu`). If your installer renamed a folder because the name was taken, edit the single `MOD_IDS` map at the
  top of `rig-lib.js` in every mod folder — changing that one line updates both cross-mod references and icon paths
  (and if `rig-palette` was renamed, also update the merged `keys.json` action `mod.open:rig-palette` to match).
- **Never write, overwrite or delete the per-pane chrome folders.** `rig-cell-header`, `rig-pad`, `rig-ended` and
  `rig-strip` belong to the daemon that writes the layout referencing them. Two installers claiming one folder name
  is the failure mode that matters: a folder whose *content* differs from what that daemon recorded is **refused**,
  and the provider then fails **every** view with `herdr_app_mods` — it does not degrade, and it does not repair
  itself, because the refusal happens before any write. A *missing* folder is different: that one is reinstalled on
  the next open, so deleting is not a shortcut either — it just breaks a different daemon later.
- **On a window served by upstream OpenRig's `herdr-app` provider, these mods still work — with less chrome.**
  That provider ships a minimal `rig-cell-header` whose props carry `{ title, detail, ended }` and no `views` or
  `seat`. The sidebar reads both optionally, so nothing throws: you get the tree, the Page, the palette and the maps
  with no cell-level seat identity, no follow countdown and no per-view row. Features that need the native-tab
  bookkeeping are simply absent rather than broken. Say this to the person before installing, so a missing detail
  reads as a known trade and not a bug.
- **Only `ctrl-alt-r` is bound.** The mods expect exactly that one key. Merge it, and ask before replacing a key
  you already use — nothing else is taken.
- **`place` is `"none"`, so the layout must reference `{ "mod": "rig" }`.** Herdr never auto-docks a `"place": "none"`
  mod or modifies a shipped layout on folder discovery. Tell the person before changing their layout; if they are on
  `main`, `layout.clone` it to their own and insert a block with `"id": "rig-sidebar"`, `"content": { "mod": "rig" }` (`"size": { "weight": 2 }` or a pixel
  height) as the first child of `sidebar-lists` (otherwise ask the person).
- **The sidebar wants 260 px of width, and the rail keys off column `id: "sidebar"`.** Below 160 px wide the column with
  `id: "sidebar"` becomes a rail; between 160 and 260 the tree is cramped rather than broken. Keep `id: "sidebar"` if you
  reshape the sidebar, and keep its width at least 260 px (`main`'s is 268 px); if the person shrinks it afterwards,
  they get the cramped tree or the rail, not an error.
- **The designer preview is a fixed 240 px square.** Its divider-drag math uses that constant, so enlarging the
  dialog without changing `DESIGN_SQUARE_PX` makes the drag drift from the pointer.
- **The Page and the TUI are tabs, not modes.** There is no mode setting. If you find a `surface` key in a config,
  it is a leftover from an older build and is ignored.
- **Capabilities are read, not assumed.** Worker pages, saved views and Follow use OpenRig's worker-view planning
  API (`/api/terminal/preview`, available from OpenRig 0.7.12). The live capability probe decides availability,
  not the version number or a provider's `--follow` flag. Without planning support, Worker view opens the Seats
  tab, and saved views and Follow stay disabled with a reason.
- **What this build does not do.** It does not ship a layout (a mod repo must not), so it never owns your tab tree;
  it does not start the OpenRig daemon unless you click **Start OpenRig**, and it does not install OpenRig or seats.

## Done when

Archived rigs are listed under their host in By rig and on the host page, or in a remembered fold after Idle in
Priority. Restore returns a rig stopped; Resume starts it. Local grid pads say **Empty tile** and ignore typing.
Remote pads remain a plain sleep: the grid copies no mod code there, so those pads cannot print this explanation.

Each of these is something this build really does:

1. `herdr-app check mods/rig mods/rig-view mods/rig-palette mods/rig-menu mods/rig-spaces` → all five pass, from the clone, with no
   install step. Check `mods/rig-link` separately with Herdr 0.1.17 or later.
2. Copy `mods/rig`, `mods/rig-view`, `mods/rig-palette`, `mods/rig-menu` and `mods/rig-spaces` (plus `mods/rig-link` for terminal links on Herdr 0.1.17 or later) into a throwaway
   `<appHome>/mods/`, clone `main` (`layout.clone`) and insert the `{ "mod": "rig" }` block as the first child of
   `sidebar-lists` in the `sidebar` column → a sidebar titled **OpenRig** opening on Topology's Priority view
   (Needs you, Working, Idle), with the other branches below it, and a `ctrl-alt-r`
   palette that opens. Copying only some of them is the one shape that half-works: the sidebar draws but its menus
   and palette open nothing.
3. With the daemon running, a rig appears under **Topology** with its seats and their status marks; clicking a seat
   opens the seat page in the Page tab.
4. Collapse **Needs** → the needs-you count stays visible in the header.
5. Select a row, then follow a link inside the Page → the sidebar's folds, scroll and selected row do not move, and
   the selected row shows the muted `·`.
6. Drag a seat row past 4 px onto a sibling in the same pod → the order changes and survives a restart; drag it
   onto a pod in another rig → nothing happens.
7. On a live seat, **Attach** → a tab named after the seat, and that seat listed under Herdr's **Agents** with a
   live badge; attach again → the same tab is focused, no second one appears.
8. With worker-view planning available, **Worker view** opens ordinary Herdr tabs and **Follow** keeps the
   working and needs-you seats in view; closing a tile leaves its seat running. Without planning support,
   Worker view opens the Seats tab and Follow and saved views explain why they are unavailable.
9. Under **Needs**, expanding a human request renders the **Decision Card** (tier strip, `Open seat` link, option pills
   or own-words box, record sentence, and `What OpenRig recorded` fold), and clicking **Approve** or **Send as my
   answer** `POST`s `/api/mission-control/action` and settles the row without flashing the page; opening **System →
   People** (or `:people` in the palette) renders delivery readiness, quiet hours, and saved modes.
