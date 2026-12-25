# OKKI Go

Find companies in your AI agent, review a shortlist for free and choose which contacts to unlock. Paid unlocks and sending email require confirmation.

## Install with AI (recommended)

Choose your agent on the [install page](https://go.okki.ai/install) and paste the prompt into your chat. For Codex, send this request.

```text
Please install the OKKI Go Skill for Codex. Check my environment first, then run the following command.

uvx okki-go@latest --global --codex

If any tools are missing, guide me through the setup. Verify the installation and help me connect my OKKI Go account.
```

If your agent cannot run local commands, use a terminal. Start a new chat or restart the agent if the skill has not loaded. Ask it to check existing credentials before creating a key on the [dashboard](https://go.okki.ai/dashboard). Use platform secrets or a private local prompt. Never paste keys into chat.

## Install in a terminal

The package includes the installer and the skill. Use Python 3.10+, Bash and Node.js LTS. No npm access is required. With `uvx` (included in uv), run `uvx okki-go@latest` to choose an agent and location. For specific agents, use their flags together.

```sh
uvx okki-go@latest --global --claude --cursor
```

Alternatively, in a Python virtual environment run both steps.

```sh
python -m pip install --upgrade okki-go
okki-go --global --codex
```

If `node` is missing, the optional extra can download third-party [nodejs-wheel-binaries](https://pypi.org/project/nodejs-wheel-binaries/) on supported platforms. Each target gets a `.runtime/` executable that works after uvx exits. Bash is still required.

```sh
uvx --from 'okki-go[node]' okki-go --global --codex
```

`--global` writes to the agent configuration, for example `~/.codex/skills/okki-go/`. Use `--local` for `./skills/okki-go/` or `--path <dir> --custom=myai` for `<dir>/skills/okki-go/`. For trusted sources use `node bin/install.js`. See the [installation guide](https://github.com/okki-op/okki-go/blob/main/INSTALL.md) for agent flags and local wheels.

## Updating and privacy

To update or migrate from npm, repeat the install with the same agent and location. Back up custom files first. Add `--uninstall` to remove that skill and its runtime. The user credential cache is preserved. Removing the Python package alone leaves installed skills in place.

The installer records a local installation ID and sends installation events including version, platform and agent. Set `OKKIGO_ANALYTICS_DISABLED=1` to disable installer analytics. A website installation ticket, if supplied, is scoped to the target for up to 24 hours and used only for official email verification.
