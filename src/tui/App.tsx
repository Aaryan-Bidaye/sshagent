import { useKeyboard, useRenderer, useTerminalDimensions } from "@opentui/solid"
import { createSignal, onCleanup, onMount, createEffect, For, Show } from "solid-js"
import { SessionStore, type ChatEntry, type Phase } from "./store.ts"
import type { ResolvedConnection } from "../config/types.ts"

type Focus = "agent" | "ssh"

export function App() {
  const renderer = useRenderer()
  const dims = useTerminalDimensions()

  const [phase, setPhase] = createSignal<Phase>("resolving")
  const [error, setError] = createSignal("")
  const [sshText, setSshText] = createSignal("")
  const [chat, setChat] = createSignal<ChatEntry[]>([])
  const [connection, setConnection] = createSignal<ResolvedConnection | undefined>()
  const [agentBusy, setAgentBusy] = createSignal(false)
  const [focus, setFocus] = createSignal<Focus>("agent")
  const [prompt, setPrompt] = createSignal("")

  // Connect-form fields (used only in the "prompt" phase).
  const [fHost, setFHost] = createSignal("")
  const [fUser, setFUser] = createSignal("")
  const [fKey, setFKey] = createSignal("")

  const sshRows = () => Math.max(4, dims().height - 4)
  const sshCols = () => Math.max(20, Math.floor(dims().width * 0.6) - 4)

  const store = new SessionStore(
    {
      setPhase,
      setError,
      setSshText,
      appendChat: (e) => setChat((c) => [...c, e]),
      setConnection,
      setAgentBusy,
    },
    { rows: sshRows(), cols: sshCols() },
  )

  onMount(() => {
    void store.start()
  })
  onCleanup(() => store.dispose())

  // Keep the remote PTY sized to the SSH pane.
  createEffect(() => {
    store.resize(sshRows(), sshCols())
  })

  const switchFocus = () => setFocus((f) => (f === "agent" ? "ssh" : "agent"))

  useKeyboard((key) => {
    // Global: quit and pane-switch.
    if (key.ctrl && key.name === "q") {
      store.dispose()
      renderer.destroy()
      process.exit(0)
    }
    if (key.ctrl && key.name === "o") {
      switchFocus()
      return
    }
    // Reconnect after a drop or error.
    if (key.ctrl && key.name === "r") {
      void store.reconnect()
      return
    }
    // Interrupt the agent's current action.
    if (key.ctrl && key.name === "x") {
      store.interruptAgent()
      return
    }

    // Connect form typing is handled by focused <input>s below.
    if (phase() === "prompt") return

    if (phase() === "ready" && focus() === "ssh") {
      // Forward raw keystrokes to the shared PTY (human writer).
      const bytes = key.raw ?? key.sequence
      if (bytes) store.humanInput(bytes)
    }
  })

  const submitAgent = () => {
    const text = prompt().trim()
    if (!text) return
    setPrompt("")
    void store.sendToAgent(text)
  }

  const submitConnectForm = () => {
    store.submitPrompt({
      host: fHost() || undefined,
      user: fUser() || undefined,
      identityFile: fKey() || undefined,
    })
  }

  const statusLine = () => {
    const c = connection()
    const target = c ? `${c.user}@${c.host}:${c.port}` : "—"
    const busy = agentBusy() ? " · agent working (Ctrl+X stops)" : ""
    return `${target} · focus: ${focus()} · Ctrl+O switch · Ctrl+R reconnect · Ctrl+Q quit${busy}`
  }

  return (
    <box style={{ flexDirection: "column", width: "100%", height: "100%" }}>
      <box style={{ flexDirection: "row", flexGrow: 1 }}>
        {/* Agent pane */}
        <box
          border
          borderColor={focus() === "agent" ? "#00afff" : "#444444"}
          title=" agent "
          style={{ flexDirection: "column", width: "40%", height: "100%", padding: 1 }}
        >
          <box style={{ flexDirection: "column", flexGrow: 1, overflow: "hidden" }}>
            <For each={chat().slice(-Math.max(4, sshRows() - 2))}>
              {(entry) => (
                <text fg={roleColor(entry.role)}>
                  {rolePrefix(entry.role)}
                  {entry.text}
                </text>
              )}
            </For>
          </box>
          <box style={{ flexDirection: "row", height: 1 }}>
            <text fg="#00afff">{"› "}</text>
            <input
              focused={focus() === "agent" && phase() === "ready"}
              value={prompt()}
              onInput={setPrompt}
              onSubmit={submitAgent}
              placeholder="message the agent…"
              style={{ flexGrow: 1 }}
            />
          </box>
        </box>

        {/* SSH pane */}
        <box
          border
          borderColor={focus() === "ssh" ? "#00afff" : "#444444"}
          title=" ssh "
          style={{ flexDirection: "column", flexGrow: 1, height: "100%", padding: 1 }}
        >
          <Show
            when={phase() === "ready"}
            fallback={<PhaseView phase={phase()} error={error()} />}
          >
            <text>{sshText()}</text>
          </Show>
        </box>
      </box>

      {/* Connect form overlay */}
      <Show when={phase() === "prompt"}>
        <ConnectForm
          missing={store.missing}
          host={fHost} setHost={setFHost}
          user={fUser} setUser={setFUser}
          key_={fKey} setKey={setFKey}
          onSubmit={submitConnectForm}
        />
      </Show>

      <box style={{ height: 1, paddingLeft: 1 }}>
        <text fg="#666666">{statusLine()}</text>
      </box>
    </box>
  )
}

function PhaseView(props: { phase: Phase; error: string }) {
  const msg = () => {
    switch (props.phase) {
      case "resolving": return "Resolving connection…"
      case "prompt": return "Enter connection details below…"
      case "connecting": return "Connecting…"
      case "error": return `Error: ${props.error}  (Ctrl+R to retry)`
      default: return ""
    }
  }
  return <text fg={props.phase === "error" ? "#ff5555" : "#888888"}>{msg()}</text>
}

function ConnectForm(props: {
  missing: string[]
  host: () => string; setHost: (v: string) => void
  user: () => string; setUser: (v: string) => void
  key_: () => string; setKey: (v: string) => void
  onSubmit: () => void
}) {
  const [field, setField] = createSignal(0)
  const fields = ["host", "user", "key"] as const

  useKeyboard((key) => {
    if (key.name === "tab") setField((f) => (f + 1) % fields.length)
  })

  return (
    <box
      border
      title=" connect "
      style={{
        position: "absolute",
        left: 4, top: 3, width: 50, padding: 1,
        flexDirection: "column", backgroundColor: "#111111",
      }}
    >
      <text fg="#888888">Missing: {props.missing.join(", ")}. Tab to move, Enter to connect.</text>
      <box style={{ flexDirection: "row", marginTop: 1 }}>
        <text fg="#888888">{"host  "}</text>
        <input focused={field() === 0} value={props.host()} onInput={props.setHost}
          onSubmit={props.onSubmit} placeholder="example.com" style={{ flexGrow: 1 }} />
      </box>
      <box style={{ flexDirection: "row" }}>
        <text fg="#888888">{"user  "}</text>
        <input focused={field() === 1} value={props.user()} onInput={props.setUser}
          onSubmit={props.onSubmit} placeholder="root" style={{ flexGrow: 1 }} />
      </box>
      <box style={{ flexDirection: "row" }}>
        <text fg="#888888">{"key   "}</text>
        <input focused={field() === 2} value={props.key_()} onInput={props.setKey}
          onSubmit={props.onSubmit} placeholder="~/.ssh/id_ed25519" style={{ flexGrow: 1 }} />
      </box>
    </box>
  )
}

function roleColor(role: ChatEntry["role"]): string {
  switch (role) {
    case "user": return "#ffffff"
    case "assistant": return "#00d787"
    case "tool": return "#8888ff"
  }
}

function rolePrefix(role: ChatEntry["role"]): string {
  switch (role) {
    case "user": return "you › "
    case "assistant": return "ai  › "
    case "tool": return "     "
  }
}
