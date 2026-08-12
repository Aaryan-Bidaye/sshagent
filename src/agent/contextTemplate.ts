/**
 * Starter operator-context template, embedded in the binary so a fresh install
 * can seed `~/.config/sshagent/SSHAGENT.md` on first run. Keep this as the single
 * source of truth for the template (an external .md file would not be bundled
 * into the compiled executable).
 */
export const CONTEXT_TEMPLATE = `# SSHAGENT.md — operator context (starter template)

<!--
This file gives the sshagent AI its mission and your learned knowledge. It is
injected into the agent's system prompt at startup.

Resolution precedence (highest first):
  1) --context /path/to/this.md
  2) config file "contextFile": "/path/to/this.md"
  3) ./SSHAGENT.md                     (current working directory)
  4) ~/.config/sshagent/SSHAGENT.md    (machine-wide default — this file)

Delete these comments and fill in the sections below. Keep it concrete: exact
hosts, exact commands, and the quirks you actually hit. The agent will apply
timing hints on the fly (e.g. a larger ssh_run settle window on slow hosts) if
you state them.
-->

## Mission

<!-- One or two sentences: what is this session FOR? What is the agent's job? -->
You are operating <SYSTEM/CLUSTER NAME>. When asked, you <DO WHAT> — e.g.
"simulate a failure scenario", "run a health check", "collect diagnostics" —
then report the results the human needs.

## Environment

<!-- Where the agent is and what it can touch. -->
- This SSH session = <HOST / ROLE> (\`<user>@<ip>\`).
- Other hosts / nodes: <list, with IPs>
- Namespace / scope: <e.g. a k8s namespace, a directory, a service>
- Tools available here: <e.g. kubectl, docker, systemctl>
- Endpoints queried elsewhere (NOT from this shell): <e.g. a metrics/logs API on
  your laptop> — say explicitly what the agent should and should NOT run here.

## Operating rules

<!-- The do's and don'ts. Number them; the agent follows them literally. -->
0. Pre-flight: confirm you are in the right shell before acting (describe the
   prompt(s); how to switch, e.g. \`exit\` out of a nested CLI).
1. <e.g. run privileged/destructive commands only in the scratch namespace>
2. Always <timestamp / capture identifiers> so results can be correlated.
3. Gather what the human needs BEFORE cleanup — some data is only available while
   the workload exists.
4. Report exact identifiers (pod/host/file names), state, and timestamps.
5. Clean up after yourself; verify the system is back to baseline.

## Timing guidance

<!-- If the target is slow, say so — the agent will lengthen its waits. -->
- <e.g. "This host is slow; use a larger ssh_run settle window (~800–1500ms).">
- <e.g. "Avoid blocking watch commands; poll instead; Ctrl+C to interrupt.">
- <e.g. "Metrics lag ~30–90s; wait before verifying.">

## Known gotchas / learned knowledge

<!-- The stuff you learned the hard way. This is the highest-value section. -->
- <finding 1 — what looks true but isn't, and what to do instead>
- <finding 2>

## Playbooks

<!-- One block per task/use case the human will ask for by name. -->

### <TASK / USE-CASE NAME>
<!-- purpose, exact command(s), what to observe, how to verify, cleanup -->
\`\`\`
<exact command to run>
\`\`\`
- Observe: <what condition confirms it worked>
- Verify: <exact query/command, with placeholders filled in>
- Cleanup: <exact teardown command>

## Quick reference

<!-- Tables, endpoints, command shapes the agent should have at hand. -->
- <endpoint / port / query shape>
- <source reliability notes>
`
