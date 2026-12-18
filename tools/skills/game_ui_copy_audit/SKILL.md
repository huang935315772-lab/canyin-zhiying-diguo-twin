# Game UI copy audit

## Read every visible line

- Open each screen you changed and each screen linked from it before you report the work done.

- Read every title, subtitle, header, breadcrumb, tab label, empty state, tooltip and button label line by line in the rendered interface.

- Treat a keyword search as a first pass only and never as proof that the interface is clean.

- Record the screens you actually opened and do not claim that other interfaces are clean when you did not open them.

## Judge wording against the ban

- Remove wording that explains how the system works, such as three-tier, GOAP, Utility AI, decision engine, rule engine, state machine, LLM, internal model, model calibre and any phrase that says how a number was calculated.

- Remove functional list subtitles that enumerate features, such as a headquarters subtitle that lists workbenches, staff, budgets, projects, approvals and indicators after the centre count.

- Keep only wording that describes what happened in the game world, who did it and what it changes.

- Leave architecture wording in code comments alone because the ban covers interface copy only.

## Rewrite in game world terms

- Replace each banned phrase with a plain description of the game event or the game result.

- Shorten a functional list subtitle to the game fact it states, such as the brand name and the centre count, and drop the feature list.

- Check the rewritten line in place and read the surrounding lines again because a fix in one line can leave a similar phrase nearby.

- Ask the user when a needed label has no clean game world wording instead of inventing a technical label.

## Verify before you deliver

- Run the project tests for the changed screens when the project has a test command and report the result you observed.

- Read the final subtitles, breadcrumbs and empty states once more after the last edit because late edits can reintroduce banned wording.

- Report the screens you checked and any wording you changed so the user can see the audit happened.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Alternatives for better results

- Ask the user to confirm a borderline label when you are unsure whether it describes the game world or the system behind it.

- Keep a short list of banned phrases beside the game copy you are editing so new screens use clean wording from the start.
