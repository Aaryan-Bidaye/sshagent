import { getProvider, DEFAULT_PROVIDER } from "./providers/index.ts"

/**
 * Plain-terminal (non-TUI) listing of models available from a provider.
 * Run as `sshagent models [--provider <id>]`.
 */
export async function runModels(providerId: string = DEFAULT_PROVIDER): Promise<void> {
  const provider = getProvider(providerId)
  if (!(await provider.isReady())) {
    console.error(`Not authenticated with provider "${provider.id}". Run \`sshagent login\` first.`)
    process.exitCode = 1
    return
  }

  const models = await provider.listModels()
  console.log(`Models available from "${provider.id}" (default: ${provider.defaultModel}):\n`)
  const width = Math.max(...models.map((m) => m.id.length))
  for (const m of models) {
    const tools = m.toolCalls ? "tools" : "     "
    console.log(`  ${m.id.padEnd(width)}  ${tools}  ${m.name}`)
  }
  console.log(`\nUse one with:  sshagent --model <id> <user@host>`)
}
