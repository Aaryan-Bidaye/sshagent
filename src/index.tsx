import { render } from "@opentui/solid"
import { App } from "./tui/App.tsx"
import { runLogin } from "./agent/login.ts"
import { runModels } from "./agent/models-cmd.ts"
import { parseCliArgs } from "./config/cli.ts"
import { ensureSeedContext } from "./agent/context.ts"

const command = Bun.argv[2]

if (command === "login") {
  await runLogin()
  process.exit(0)
} else if (command === "models") {
  const { provider } = parseCliArgs(Bun.argv.slice(3))
  await runModels(provider)
  process.exit(process.exitCode ?? 0)
} else {
  // First run: seed the machine-wide default context file from the embedded
  // template (never overwrites) before launching the TUI.
  await ensureSeedContext()
  render(() => <App />, { exitOnCtrlC: false, useMouse: true })
}
