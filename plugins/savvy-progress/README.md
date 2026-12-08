# savvy-progress

A Claude Code mod: a progress bar above the prompt and a live panel of subagents. Made for the [savvy-flow](../savvy-flow) skill, and useful with any subagents.

- **Progress bar**: the flow's title, phase, accepted tasks out of planned, and a button with the crew size that opens the panel. It appears once something reports progress (savvy-flow does) or a `savvy-*` worker starts.
- **Agents panel** (`/agents-info` toggles it; `/agents-info open` opens it or brings it forward without toggling): running, finished and planned subagents with model, effort, task progress, context, estimated cost and time. Working crabs walk, and each savvy tier animates its prop: the astronaut floats, the detective sweeps the magnifier, the engineer turns the wrench, the chef tosses the omelette, the racer runs with a fluttering flag. `prefers-reduced-motion` stops them.

## Tools it adds

- `mcp__savvy-progress__progress`: the orchestrator reports the plan, phase and accepted tasks. Only the main session can: a call from a subagent is ignored, so a worker cannot rename, finish or reset the flow.
- `mcp__savvy-progress__step`: a worker reports its own steps (`done`, `total`, `note`). A worker that does not report shows its context fill in grey instead. The tool is listed up front rather than behind ToolSearch, and each `savvy-*` worker gets one line at the end of its brief asking for these reports.

Cost is a rough estimate from token counts and a built-in per-model price table (`PRICES` in `hooks/register.tsx`, list prices as of 2026-10-10), not a bill. Cache writes are priced at the 1-hour rate, which is what Claude Code writes on a subscription; a session that writes 5-minute entries is overestimated there.

## Settings

`language`: `auto` (default), `en`, `ru`, `he` or `es`. Hebrew draws the bar and the panel right to left. `auto` follows Claude Code's `language` setting, then the system locale, and falls back to English. Set it in `/config`, or, for a mod loaded by hand, in `~/.claude/settings.json`:

```json
{ "pluginConfigs": { "savvy-progress": { "options": { "language": "ru" } } } }
```

`autoOpen`: `savvy` (default) or `any`. With `savvy` the panel opens by itself when a `savvy-*` worker starts or a plan is reported. With `any` it also opens, once per session, when any other subagent starts. With `always` it opens every time a batch of subagents starts (one starts while none is running), even if it was closed before; closed by hand mid-batch, it waits for the next batch. `/agents-info` toggles it either way.

`band`: `savvy` or `any` (this fork's default). With `savvy` the band above the prompt shows only while a savvy flow reports its progress. With `any` it also shows while a batch of other subagents works (agents launched together, or one after another while others work): done out of total, with the crew button that opens the panel. It goes when the batch is done.

`terminalCrabs`: `row` (default), `stage` or `off`. In the terminal the crabs are pixel art, two pixels to a cell (half blocks in true color), and the running ones walk. `row` puts a small crab beside each agent (9 columns by 3 rows; text only when the panel is narrower than 34 columns): as the desktop draws a row: the task and its time; the tier word in its color (for an agent that is not a savvy worker, its type, in the color of the tier its model and effort match) and the model; its steps and numbers; and, while it runs, a bar in that color. Each agent is numbered in the order it started; `stage` draws the running agents' crabs at full size (30 by 14) side by side above the list; `off` keeps the text rows only. The desktop's crabs do not change. Docked beside a fullscreen transcript (`/tui fullscreen`, 110 columns or more) the panel asks for 56 columns; elsewhere it sits above the prompt.

`reportSteps`: `savvy` (default) or `any`. Savvy workers are asked in their brief to report their steps (the `step` tool), which the panel shows as `1/4 · note` and as the bar. With `any` every other subagent is asked too, when the tool is among its tools.

`costumes`: `type=costume` pairs, comma-separated, for example `explorador=explore,revisor=heavy`. An agent of a listed type wears that costume (`fable`, `heavy`, `careful`, `medium`, `light`, `explore` or `other`) and, for a tier, its color. Any other agent dresses for its savvy tier; `Explore` is the pirate; the rest dress for their model and effort: Fable is the astronaut, and on another model `xhigh` or `max` is the detective, `high` the engineer, `medium` the chef and `low` the racer. Before an agent's first model request its effort is unknown, and it is the plain crab.

Install instructions are in the [repository README](../../README.md).

## Conaltura fork

This fork dresses the agent types of TI's method with one of two crews, chosen by the style that `/estilo` writes to `~/.claude/estilo-cierre.txt` (`clasico` or `cyberpunk`; no file, or anything else, is classic). The mod rereads the file every two seconds, so a change shows without restarting.

- **Classic** (the default): the savvy crew, dealt by how often each type runs, so the favourites show most. `general-purpose` (44 % of agents) is the author's astronaut, `revisor` a referee (shows the yellow card, blows the whistle, shows the red), `explorador` the author's pirate, `ejecutor` a robot, `fork` a superhero, `Plan` a captain, `Explore` a safari explorer, `claude-code-guide` a lighthouse keeper (lantern and pipe), `consejero` a wizard, `juez` a judge (curled wig and gavel) and `rompedor` a viking (axe that splits a log). All eleven enter and work in a scene (see «Scenes» below): the astronaut comes down with the thruster on, the referee runs in from the touchline, the pirate leaps aboard, the robot powers up, the superhero flies in, the captain climbs out of the hatch, the safari explorer peeks from a bush, the lighthouse keeper appears around the lantern, the wizard teleports, the judge walks in solemnly and the viking drops in and ends with the axe raised.
- **Cyberpunk**: the cyber crew below («Cuadrilla Neón», plan in `docs/plan-cuadrilla-neon.md`).

The `costumes` option still wins over the crew. Any other agent dresses as before: its savvy tier, `Explore` as the pirate, or its model and effort.

A finished agent's steps read as complete (`3/3`), since an agent may end without reporting its last step.

### The cyber crew

| Agent type | Costume | Work (4-frame cycle, or its scene) |
|---|---|---|
| `explorador` | `cyber-netrunner`: hood and visor | **scene:** code rains in and the hood is drawn top-down; a glint runs the visor, packets go down the cable |
| `ejecutor` | `cyber-brazo`: pink crest, chrome arm | **scene:** drops from above and slams the floor; strikes the floor three times, more sparks each time |
| `revisor` | `cyber-blade-runner`: blade runner, tan trench coat, empathy meter | **scene:** walks in under the rain; puts the lens to his eye, the needle climbs from green to red and back |
| `consejero` | `cyber-oraculo`: AI oracle, purple hood | **scene:** an orb blinks and four sparks circle it before the hood forms; the orb blinks, a spark circles the head, the eyes glow |
| `Plan` | `cyber-fixer`: dark shades | **scene:** slides in walking, the shades glint; opens a cyan holomap and a yellow dot traces the route |
| `claude-code-guide` | `cyber-guia`: neon guide, a sign on a pole | **scene:** the sign lights up first and the body fades in; the neon changes color and drops a spark |
| `general-purpose` | `cyber-motorista`: Neo-Tokyo motorcyclist, black helmet, goggles, red suit | **scene:** skids in sideways with smoke and sparks; revs in place, the goggles glint, a red tail-light trail |
| `fork` | `cyber-cromo`: an all-chrome crab, legs too, the copy of the session | **scene:** a shine builds the copy column by column; a shine runs over it and it blinks between chrome and outline |
| `Explore` | `cyber-camuflaje`: optical camouflage | **scene:** the eyes appear alone, then an outline; turns to an outline, vanishes while its eyes search around, comes back by halves |
| `juez` | `cyber-juez`: aristocrat judge, curled wig, red robe, red bionic eye | **scene:** the red eye appears alone and the robe fades in; the eye flares, the gavel strikes three times, the whole eye lights up |
| `rompedor` | `cyber-maelstrom-ojo`: chrome skull plate, one big red optic | **scene:** one red optic bursts and the chrome block fades in; closes the iris, smashes a code block, the pieces fall, another block comes out |

### Scenes («Cuadrilla en escena»)

A costume with a scene (marked **scene:** above) plays two animations of 12 frames (3 s) each in the terminal's row crab, as approved in `docs/diseno/cuadrilla-en-escena.html`: an **entry** once, when its agent starts, and then a **work scene** round and round while it runs. The frame comes from the agent's own start (`cuadroDe` in `hooks/escenas.ts`), so the once-a-second redraw and the quarter-second blit agree, and an agent already running does not enter again. A scene draws its own legs, and the costume blinks on the work scene's last frame. A finished or failed agent stands still, as before. Costumes without a scene walk and cycle on the shared clock as before. The desktop and the `stage` mode keep the still crew.

The scenes live in `hooks/escenas-cyber.ts` and `hooks/escenas-clasico.ts`; the helpers that draw them, in `hooks/escenas.ts`.

### Smoother scenes («Cuadrilla fluida»)

A costume with in-between frames plays 24 frames a phase instead of 12, in the same 3 s: 8 frames a second. The twelve approved key frames stay on the even frames; the in-betweens, on the odd ones, live in `hooks/intermedios-cyber.ts` and `hooks/intermedios-clasico.ts`. So far: the eleven of the classic crew, the motorcyclist and the blade runner. The blink still lasts 250 ms (the last two of 24).

- The scenes' tick runs every 125 ms, each tick asking for the next at the next multiple of 125 ms: a plain 125 ms period drifts to about 127 ms and drops a frame every few seconds.
- A tick blits a crab, the band's mascot or the spinner only when its frame changed; every redraw marks them all to repaint on the next tick. The band's mascot, the spinner and the costumes without a scene keep their 250 ms frames.
- With more than 12 agents running, the 24-frame scenes keep to their key frames (4 a second).
- `docs/diseno/medir-saltos.ts` lists the jumps between key frames that would gain an in-between; `docs/diseno/exportar-escenas.ts` writes the in-betweens into the mock-up; `docs/diseno/comparar-escenas.ts` checks both against the mock-up.

In the cyberpunk style a failed agent becomes `cyber-calavera`, a floating servo skull with a red optic, in place of the crouching crab.

The band above the prompt stays one row. In cyberpunk its accents turn neon pink (cyan once finished) and braille rain falls on the part still to do. Setting the `bandMascot` option to `on` (off by default) makes it two rows with an animated mascot at its end, drawn by hand at 9 × 4 pixels: the wizard in the classic style, the servo skull in cyberpunk; it keeps moving as long as the band shows, and a window under 60 columns leaves it out.

Every terminal crab blinks once every three seconds (a visor or an eyepatch stays open), and a failed agent's crab crouches with a drop of sweat. A finished one stands still. On the desktop the crew is the terminal costume at three times its size.

