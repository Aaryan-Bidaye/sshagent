# Building and Installing sshagent

## Linked Bun Command

This mode is best while developing the repo. It still requires Bun at runtime.

For local development, install dependencies and register the package bin:

```bash
bun install
bun link
```

Make sure Bun's global bin directory is on your `PATH`:

```bash
export PATH="$(bun pm bin -g):$PATH"
```

Then run:

```bash
sshagent models
sshagent login
sshagent user@example.com
```

To make the `PATH` update permanent, add it to your shell config, such as
`~/.zshrc`.

## Standalone Binary

This mode creates a real executable at `dist/sshagent` using Bun's standalone
compiler. The build script uses OpenTUI's Solid transform plugin so the TUI JSX
bundles correctly.

Build a standalone executable with Bun:

```bash
bun run build
```

This creates `dist/sshagent`.

Confirm the binary exists:

```bash
ls -lh ./dist/sshagent
```

Run it directly:

```bash
./dist/sshagent models
./dist/sshagent login
./dist/sshagent user@example.com
```

Install it somewhere on your `PATH`:

```bash
mkdir -p ~/.local/bin
cp ./dist/sshagent ~/.local/bin/sshagent
chmod +x ~/.local/bin/sshagent
export PATH="$HOME/.local/bin:$PATH"
```

Then run it from any directory:

```bash
sshagent models
sshagent login
sshagent user@example.com
```

To keep `~/.local/bin` on your `PATH`, add this to your shell config:

```bash
export PATH="$HOME/.local/bin:$PATH"
```

After opening a new terminal, verify the installed binary is the one on your
`PATH`:

```bash
which sshagent
sshagent models
```
