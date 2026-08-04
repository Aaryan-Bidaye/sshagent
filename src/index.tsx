import { render } from "@opentui/solid"
import { App } from "./tui/App.tsx"
import { runLogin } from "./agent/login.ts"

const command = Bun.argv[2]

if (command === "login") {
  await runLogin()
  process.exit(0)
} else {
  render(() => <App />, { exitOnCtrlC: false })
}
