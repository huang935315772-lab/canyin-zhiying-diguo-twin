# Game version release

## Confirm the current standard before planning

- Check the latest user correction before you restate a plan, a target image or a quality standard.

- Apply a revoked or replaced standard everywhere at once, in the plan, the work briefs and the report wording.

- Confirm the change itself to the user instead of repeating the old plan with the new instruction added.

- State honestly where a result still falls short of a reference the user set, and never pass off a substitute as the real render, recording or data.

- Apply a pause, a shelving or a deepen what exists direction as firmly as a new specification. When the user says a line of work waits, that enough features are planned, or that existing play should be made deeper, stop adding new systems and tools on that line and put the version effort into causal depth in what already exists. A paused mainline stays recorded for later, it is not dropped.

- Before adding a tool, asset pack or library, check whether the toolkit already has it, whether it fits a real scene in the game, what its licence allows in a shipped build, and whether it can disturb balance. Add only what passes those checks, keep purely visual assets free of game numbers, and report what was used, under what licence and where.

## Build each version to the standing cadence

- Include one visible UI interaction improvement in every version and name it separately in the release report.

- Include at least one causal linkage where a change in one system truly propagates to another, with a single outlet, a cap where needed and no double counting, and name the chain separately in the report.

- Count feature versions since the last deep audit version and make the fourth version a full test and deep bug and vulnerability hunt instead of another feature version.

- Give that deep audit version a deep UI optimization pass over every functional screen as well, using a UI or design skill found and reviewed through the toolkit the user designated, and report it separately.

- Treat each long design specification the user sends as a standing mainline to rotate through version by version, never as a one version feature, never as finished after its first step, and never dropped because a newer specification arrived.

- Archive the version design document as a dated snapshot with its index updated, and save that history into the repository design history directory in the same version.

- Overwrite the formal build in the repository every version so the shipped work is never only local, and keep the version archive beside it.

- Run the copy audit in [Game UI copy audit](~/workspace/custom-skills/game_ui_copy_audit/SKILL.md) on every screen the version touches before you call it done.

- Judge the version against the standing acceptance library rather than inventing checks per version. Trace each new flow from its entry to the final data, trace each causal chain end to end and confirm areas the cause should not touch did not change the same way, and record performance where the version could move it.

- Treat recording a specification as no substitute for executing it. Each version report should show what part of which standing mainline actually landed and what it changed in play, not only that a document was archived.

## Pass the visual gate before showing the user

- Reach for a UI or design skill before building anything the user will judge by eye, such as a launch screen, a 3D scene or a reference driven screen, not after a first version is rejected as too simplistic.

- Set the design plan first, covering palette, typography, layout, the one memorable focal element and motion, then build to that plan.

- Screenshot the real build and iterate on that screenshot against the standard the user named, such as immersive, realistic or a reference image, before sending it.

- Judge the screenshot as the user would and keep iterating while it still reads as flat, sparse, crowded, off colour or low detail for the standard named.

- Inspect the whole screen at several widths, edges, back layers and interior included, on every core page the version touches and not only the shell or the home screen. Scroll long pages to the end, open drawers, popups and tabs, and look behind and under panels for leftover old interface, empty bands, ghost layers and anything showing through from a previous design.

- Treat any overlap, clipping, occlusion, old interface residue, horizontal stretch, information overflowing or being cut off at the screen edge, and a whole district or page rendered in one repeated colour or shape as a veto. One visible instance blocks the claim that the screen is clean, whatever the score says.

- Never use a shell check as proof of a clean interior. Equal scroll width and viewport width, clean outer edges and no page errors say nothing about clipped labels, buried cards, cut rows or panels covering each other inside the page, so do not report zero overlap or a UI score from those checks alone. Say plainly which pages and interiors you actually opened and which you did not.

- Re-inspect the whole screen after every visual fix, not only the spot you fixed, because clearing one defect has repeatedly introduced the next one, such as removing an old band and leaving the layout stretched with content overflowing.

- Apply the standing acceptance bands literally when you score. A score in the seventies is rework, not a publish tier. Do not relabel a band to ship, and do not award a score before the interior inspection above is done.

- Vary buildings and other repeated objects by use, age and district, with light and dark and warm and cool variation inside a block, and look at a full district screenshot before sending, because each single object can look fine while the field reads as copies.

- Send the real screenshot with an honest statement of the remaining gap to the reference, and never read silence after a screenshot as satisfaction or present the milestone as finished on your own say so.

## Hunt the defect classes that keep recurring

- Probe every new and changed entry point for dead buttons and orphan features that exist in code but no screen reaches.

- Probe money and reward actions for repeat clicks, double payout, double booking and split amounts that slip under an approval threshold.

- Probe approval and limit gates for silent pass through, including a gate that fails open when its check errors.

- Probe long running effects for silently disabled behaviour, where a feature stopped firing in an earlier version and no test noticed.

- Probe corrupted and legacy save data, empty states and fast forward paths against the same rules as normal play.

- Fix every confirmed finding in the same batch, retest the fix and report the count and the most serious findings separately.

## Verify live before you announce

- Run the full project test suite and report the observed count and result, never a count carried from an earlier version.

- Check the version the live link actually serves against the local build and the archived build, by hash where the project keeps hashes, because a published release can lag behind the live page.

- Attach a real screenshot of the shipped build and say which version it shows.

- Announce the version as live only after that check passes, and say plainly which version the link serves while it still lags.

## Clear conditional deliverables at the release gate

- List every promise whose trigger this version satisfies, such as a demo recording, a screenshot set or a follow up report promised for when a feature is truly live.

- Deliver each triggered item in the same announcement as the version, or state plainly what blocks it and when it will arrive.

- Never announce the next version as if nothing is owed while a triggered deliverable from an earlier version is still missing.

- Record a real operation demo from the real build, and state any compression or speed change plainly instead of presenting it as unedited.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Alternatives for better results

- Split a deep audit across parallel reviewers by defect class when the version is large, then merge findings before fixing so duplicates are counted once.

- Keep a running release ledger of version, cadence position, test count and owed deliverables so the next version starts from the ledger instead of from memory of the last report.

## Superpowers 挑装技能（2026-12-18 用户定）
每版协调员同时读：~/workspace/custom-skills/systematic-debugging/SKILL.md（查 bug 先根因四阶段）、verification-before-completion（汇报上线前 fresh 证据：三方 md5+截图目检）、test-driven-development（新链/修复先失败测试）。来源 obra/superpowers MIT，只挑三件不装全套，不拖慢速度不向用户请示。
每版开工前读 ~/workspace/custom-skills/grill-me/SKILL.md 内部自拷，不打扰用户。
内部沟通读 ~/workspace/custom-skills/caveman/SKILL.md 省token；对用户汇报禁用。
文案定稿前读 ~/workspace/custom-skills/humanizer/SKILL.md 去AI味。
