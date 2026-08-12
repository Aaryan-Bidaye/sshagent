import { useKeyboard, useRenderer, useTerminalDimensions } from "@opentui/solid"
import { createSignal, onCleanup, onMount, createEffect, For, Show } from "solid-js"
import type { ScrollBoxRenderable, BoxRenderable, MouseEvent } from "@opentui/core"
import { SessionStore, type ChatEntry, type Phase } from "./store.ts"
import type { ModelInfo } from "../agent/providers/types.ts"
import type { ResolvedConnection } from "../config/types.ts"

type Focus = "agent" | "ssh"

export function App() {
  const renderer = useRenderer()
  const dims = useTerminalDimensions()

  const [phase, setPhase] = createSignal<Phase>("resolving")
  const [error, setError] = createSignal("")
  const [sshText, setSshText] = createSignal("")
  const [sshCursor, setSshCursor] = createSignal<{ x: number; y: number }>({ x: 0, y: 0 })
  const [sshAgentRows, setSshAgentRows] = createSignal<boolean[]>([])
  const [chat, setChat] = createSignal<ChatEntry[]>([])
  const [connection, setConnection] = createSignal<ResolvedConnection | undefined>()
  const [agentBusy, setAgentBusy] = createSignal(false)
  const [focus, setFocus] = createSignal<Focus>("agent")
  const [prompt, setPrompt] = createSignal("")
  const [activeModel, setActiveModel] = createSignal("")

  // Model picker state.
  const [pickerOpen, setPickerOpen] = createSignal(false)
  const [models, setModels] = createSignal<ModelInfo[]>([])

  // Adjustable split between the agent pane (left) and SSH pane (right).
  const DEFAULT_SPLIT = 0.4
  const [splitRatio, setSplitRatio] = createSignal(DEFAULT_SPLIT)
  const clampSplit = (r: number) => Math.min(0.75, Math.max(0.2, r))
  const nudgeSplit = (delta: number) => setSplitRatio((r) => clampSplit(r + delta))
  const resetSplit = () => setSplitRatio(DEFAULT_SPLIT)

  // Divider drag: map the absolute pointer column to a split ratio; a quick
  // second press (double-click) resets to the default.
  let lastDividerDown = 0
  const onDividerDown = (e: MouseEvent) => {
    const now = Date.now()
    if (now - lastDividerDown < 350) { resetSplit(); renderer.requestRender() }
    lastDividerDown = now
    e.stopPropagation()
  }
  const onDividerDrag = (e: MouseEvent) => {
    const w = dims().width
    if (w > 0) { setSplitRatio(clampSplit(e.x / w)); renderer.requestRender() }
    e.stopPropagation()
  }

  // Scrollbox handle for the agent conversation.
  let chatScroll: ScrollBoxRenderable | undefined
  let sshScroll: ScrollBoxRenderable | undefined

  // Connect-form fields (used only in the "prompt" phase).
  const [fHost, setFHost] = createSignal("")
  const [fUser, setFUser] = createSignal("")
  const [fKey, setFKey] = createSignal("")
  const [fPass, setFPass] = createSignal("")

  const sshRows = () => Math.max(4, dims().height - 4)
  const sshCols = () => Math.max(20, Math.floor(dims().width * (1 - splitRatio())) - 4)

  const store = new SessionStore(
    {
      setPhase: (p) => { setPhase(p); renderer.requestRender() },
      setError: (m) => { setError(m); renderer.requestRender() },
      setSshText,
      setSshCursor,
      setSshAgentRows,
      appendChat: (e) => { setChat((c) => [...c, e]); renderer.requestRender() },
      setConnection,
      setAgentBusy: (b) => { setAgentBusy(b); renderer.requestRender() },
      setActiveModel: (id) => { setActiveModel(id); renderer.requestRender() },
      requestRender: () => renderer.requestRender(),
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

  const openPicker = async () => {
    try {
      const list = await store.availableModels()
      // Tool-call-capable models first (the agent needs tools).
      setModels([...list].sort((a, b) => Number(b.toolCalls) - Number(a.toolCalls)))
      setPickerOpen(true)
      renderer.requestRender()
    } catch (err) {
      setChat((c) => [...c, { role: "assistant", text: `[error] could not list models: ${(err as Error).message}` }])
      renderer.requestRender()
    }
  }

  useKeyboard((key) => {
    // Global: quit and pane-switch.
    if (key.ctrl && key.name === "q") {
      store.dispose()
      renderer.destroy()
      process.exit(0)
    }
    // Model picker: Escape closes it; while open it owns input.
    if (pickerOpen()) {
      if (key.name === "escape") {
        setPickerOpen(false)
        renderer.requestRender()
      }
      return
    }
    if (key.ctrl && key.name === "o") {
      switchFocus()
      return
    }
    // Resize the split (global). Shift+Left/Right nudge; Ctrl+G resets.
    if (key.shift && key.name === "left") { nudgeSplit(-0.05); renderer.requestRender(); return }
    if (key.shift && key.name === "right") { nudgeSplit(0.05); renderer.requestRender(); return }
    if (key.ctrl && key.name === "g") { resetSplit(); renderer.requestRender(); return }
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
    // Open the model picker (agent pane only; forwards to shell in SSH pane).
    if (key.ctrl && key.name === "p" && focus() === "agent" && phase() === "ready") {
      void openPicker()
      return
    }
    // Scroll the agent conversation (agent pane). Uses paging / shifted arrows
    // so plain typing and arrow keys still edit the prompt.
    if (focus() === "agent" && chatScroll) {
      const page = Math.max(1, sshRows() - 2)
      if (key.name === "pageup") { chatScroll.scrollBy(-page); renderer.requestRender(); return }
      if (key.name === "pagedown") { chatScroll.scrollBy(page); renderer.requestRender(); return }
      if (key.shift && key.name === "up") { chatScroll.scrollBy(-1); renderer.requestRender(); return }
      if (key.shift && key.name === "down") { chatScroll.scrollBy(1); renderer.requestRender(); return }
    }

    // Connect form typing is handled by focused <input>s below.
    if (phase() === "prompt") return

    if (phase() === "ready" && focus() === "ssh") {
      // Scroll the SSH scrollback with the same keys as the agent pane; these
      // are intercepted here so they are NOT forwarded to the remote shell.
      if (sshScroll) {
        const page = Math.max(1, sshRows() - 2)
        if (key.name === "pageup") { sshScroll.scrollBy(-page); renderer.requestRender(); return }
        if (key.name === "pagedown") { sshScroll.scrollBy(page); renderer.requestRender(); return }
        if (key.shift && key.name === "up") { sshScroll.scrollBy(-1); renderer.requestRender(); return }
        if (key.shift && key.name === "down") { sshScroll.scrollBy(1); renderer.requestRender(); return }
      }
      // Forward raw keystrokes to the shared PTY (human writer).
      const bytes = key.raw ?? key.sequence
      if (bytes) store.humanInput(bytes)
    }
  })

  const pickModel = (id: string) => {
    store.setModel(id)
    setPickerOpen(false)
    renderer.requestRender()
  }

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
      password: fPass() || undefined,
    })
  }

  const statusLine = () => {
    const c = connection()
    const target = c ? `${c.user}@${c.host}:${c.port}` : "—"
    const model = activeModel() ? ` · model: ${activeModel()}` : ""
    const busy = agentBusy() ? " · agent working (Ctrl+X stops)" : ""
    return `${target}${model} · focus: ${focus()} · Ctrl+O switch · Ctrl+P model · Ctrl+R reconnect · Ctrl+Q quit${busy}`
  }

  return (
    <box style={{ flexDirection: "column", width: "100%", height: "100%" }}>
      <box style={{ flexDirection: "row", flexGrow: 1 }}>
        {/* Agent pane */}
        <box
          border
          borderColor={focus() === "agent" ? "#00afff" : "#444444"}
          title=" agent "
          style={{ flexDirection: "column", width: `${Math.round(splitRatio() * 100)}%`, flexShrink: 0, height: "100%", padding: 1 }}
        >
          <scrollbox
            ref={(el: ScrollBoxRenderable) => (chatScroll = el)}
            stickyScroll
            stickyStart="bottom"
            style={{ flexGrow: 1 }}
          >
            <For each={chat()}>
              {(entry) => (
                <text fg={roleColor(entry.role)}>
                  {rolePrefix(entry.role)}
                  {entry.text}
                </text>
              )}
            </For>
          </scrollbox>
          <box style={{ flexDirection: "row", height: 1 }}>
            <text fg="#00afff">{"› "}</text>
            <input
              focused={focus() === "agent" && phase() === "ready" && !pickerOpen()}
              value={prompt()}
              onInput={setPrompt}
              onSubmit={submitAgent}
              placeholder="message the agent…"
              style={{ flexGrow: 1 }}
            />
          </box>
        </box>

        {/* Draggable divider */}
        <box
          ref={(el: BoxRenderable) => {
            el.onMouseDown = onDividerDown
            el.onMouseDrag = onDividerDrag
          }}
          style={{ width: 1, height: "100%", flexShrink: 0, backgroundColor: "#333333" }}
        />

        {/* SSH pane */}
        <box
          border
          borderColor={focus() === "ssh" ? "#00afff" : "#444444"}
          title=" ssh "
          style={{ flexDirection: "column", flexGrow: 1, minWidth: 0, height: "100%", padding: 1 }}
        >
          <Show
            when={phase() === "ready"}
            fallback={<PhaseView phase={phase()} error={error()} />}
          >
            <scrollbox
              ref={(el: ScrollBoxRenderable) => (sshScroll = el)}
              stickyScroll
              stickyStart="bottom"
              style={{ flexGrow: 1 }}
            >
              <For each={sshText().split("\n")}>
                {(line, row) => (
                  <SshLine
                    line={line}
                    showCursor={sshCursor().y === row()}
                    cursorX={sshCursor().x}
                    fg={sshAgentRows()[row()] ? "#00d787" : undefined}
                  />
                )}
              </For>
            </scrollbox>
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
          pass={fPass} setPass={setFPass}
          onSubmit={submitConnectForm}
        />
      </Show>

      {/* Model picker overlay */}
      <Show when={pickerOpen()}>
        <ModelPicker models={models()} active={activeModel()} onPick={pickModel} />
      </Show>

      <box style={{ height: 1, paddingLeft: 1 }}>
        <text fg="#666666">{statusLine()}</text>
      </box>
    </box>
  )
}

function ModelPicker(props: { models: ModelInfo[]; active: string; onPick: (id: string) => void }) {
  const options = () =>
    props.models.map((m) => ({
      name: `${m.toolCalls ? " " : "·"} ${m.id}${m.id === props.active ? "  (current)" : ""}`,
      description: m.toolCalls ? "" : "no tool support",
      value: m.id,
    }))

  return (
    <box
      border
      title=" select model — Enter to choose, Esc to cancel "
      style={{
        position: "absolute",
        left: 6, top: 2, width: 56, height: 20, padding: 1,
        flexDirection: "column", backgroundColor: "#111111",
      }}
    >
      <select
        focused={true}
        options={options()}
        style={{ flexGrow: 1 }}
        onSelect={(_index: number, option: { value?: unknown } | null) => {
          if (option && typeof option.value === "string") props.onPick(option.value)
        }}
      />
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
  pass: () => string; setPass: (v: string) => void
  onSubmit: () => void
}) {
  const [field, setField] = createSignal(0)
  const fields = ["host", "user", "key", "pass"] as const

  useKeyboard((key) => {
    if (key.name === "tab") setField((f) => (f + 1) % fields.length)
  })

  return (
    <box
      border
      title=" connect "
      style={{
        position: "absolute",
        left: 4, top: 3, width: 54, padding: 1,
        flexDirection: "column", backgroundColor: "#111111",
      }}
    >
      <text fg="#888888">Missing: {props.missing.join(", ")}. Tab to move, Enter to connect.</text>
      <text fg="#666666">Use key OR password — leave the other blank.</text>
      <box style={{ flexDirection: "row", marginTop: 1 }}>
        <text fg="#888888">{"host  "}</text>
        <input focused={field() === 0} value={props.host()} onInput={props.setHost}
          onSubmit={props.onSubmit} placeholder="192.168.1.10" style={{ flexGrow: 1 }} />
      </box>
      <box style={{ flexDirection: "row" }}>
        <text fg="#888888">{"user  "}</text>
        <input focused={field() === 1} value={props.user()} onInput={props.setUser}
          onSubmit={props.onSubmit} placeholder="root" style={{ flexGrow: 1 }} />
      </box>
      <box style={{ flexDirection: "row" }}>
        <text fg="#888888">{"key   "}</text>
        <input focused={field() === 2} value={props.key_()} onInput={props.setKey}
          onSubmit={props.onSubmit} placeholder="(blank if using password)" style={{ flexGrow: 1 }} />
      </box>
      <box style={{ flexDirection: "row" }}>
        <text fg="#888888">{"pass  "}</text>
        <input focused={field() === 3} value={props.pass()} onInput={props.setPass}
          onSubmit={props.onSubmit} placeholder="(blank if using key)" style={{ flexGrow: 1 }} />
      </box>
    </box>
  )
}

function SshLine(props: { line: string; showCursor: boolean; cursorX: number; fg?: string }) {
  // Pad the line so the cursor can sit past the current text end.
  const padded = () => {
    const l = props.line
    return props.cursorX >= l.length ? l + " ".repeat(props.cursorX - l.length + 1) : l
  }
  return (
    <Show when={props.showCursor} fallback={<text style={props.fg ? { fg: props.fg } as never : undefined}>{props.line}</text>}>
      <text style={props.fg ? { fg: props.fg } as never : undefined}>
        <span>{padded().slice(0, props.cursorX)}</span>
        <span style={CURSOR_STYLE}>{padded().slice(props.cursorX, props.cursorX + 1) || " "}</span>
        <span>{padded().slice(props.cursorX + 1)}</span>
      </text>
    </Show>
  )
}

// span fg/bg must be passed through `style` (spread props are ignored at runtime).
const CURSOR_STYLE = { fg: "#000000", bg: "#00afff" } as never

function roleColor(role: ChatEntry["role"]): string {
  switch (role) {
    case "user": return "#ffffff"
    case "assistant": return "#00d787"
    case "command": return "#00d787"
    case "tool": return "#8888ff"
  }
}

function rolePrefix(role: ChatEntry["role"]): string {
  switch (role) {
    case "user": return "you › "
    case "assistant": return "ai  › "
    case "command": return "     "
    case "tool": return "     "
  }
}
