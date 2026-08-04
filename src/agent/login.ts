import { login } from "./providers/copilot/auth.ts"

/**
 * Plain-terminal (non-TUI) GitHub Copilot login via the OAuth device flow.
 * Run as `sshagent login`.
 */
export async function runLogin(): Promise<void> {
  console.log("Starting GitHub Copilot login...\n")
  await login((device) => {
    console.log("  1. Open: " + device.verification_uri)
    console.log("  2. Enter code: " + device.user_code + "\n")
    console.log("Waiting for authorization...")
  })
  console.log("\n✓ Logged in. GitHub token stored. You can now run `sshagent`.")
}
