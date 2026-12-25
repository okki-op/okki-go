# OKKI Go

**English** · [简体中文](./README.zh-CN.md) · [繁體中文（台灣）](./README.zh-TW.md)

![Find B2B buyers in your AI agent](assets/cover-en.png)

## Use OKKI Go in your favorite AI agent

Describe the buyers you want to reach. Your agent shows you a free shortlist of companies. You choose which companies to unlock with credits to see available contacts. Your agent asks before spending credits or sending email.

![Demo of a company search and shortlist in an agent chat](assets/official-agent-demo.gif)

## Install with AI (recommended)

Choose your agent on the [install page](https://go.okki.ai/install), copy the installation prompt and paste it into your chat. For Codex, copy this message.

```text
Please install the OKKI Go Skill for Codex. Check my environment first, then run the following command.

uvx okki-go@latest --global --codex

If any tools are missing, guide me through the setup. Verify the installation and help me connect my OKKI Go account.
```

If your agent cannot run local commands, run the command in a terminal. If it cannot see the installed skill, start a new chat or restart the agent.

## Connect your account

Ask your agent to check your existing connection first. New users can [sign up](https://go.okki.ai/register) or ask the agent to walk them through the terms and email verification. If you need an API key, select **Create Key** on the [dashboard](https://go.okki.ai/dashboard). Enter it only in a secure field or private local prompt. Never paste it into chat. Ask the agent to verify the connection.

## Run your first search

> Find automotive parts importers in Germany. Show me the companies first. Don’t unlock contacts or send email.

Review the list for free. Ask which companies look like importers and why, or ask how many credits it would cost to unlock rows 1 and 3. You can draft an introduction before deciding whether to send it. Sending requires an [eligible plan](https://go.okki.ai/pricing) and separate confirmation.

## Supported agents

| Agent | Flag | Agent | Flag |
| --- | --- | --- | --- |
| Claude Code | `--claude` | OpenClaw | `--openclaw` |
| Accio Work | `--accio` | Cursor | `--cursor` |
| Windsurf | `--windsurf` | Codex | `--codex` |
| GitHub Copilot | `--copilot` | Gemini CLI | `--gemini` |
| Cline | `--cline` | OpenCode | `--opencode` |

## Other installation methods

Use `uvx` (included with uv), Bash and Node.js LTS. Choose one command. Sign in to Accio Work before selecting it. `--all` skips Accio Work if the account is missing or ambiguous.

```sh
uvx okki-go@latest
uvx okki-go@latest --global --claude --cursor
uvx okki-go@latest --global --all
```

Without system Node.js, supported platforms can download a third-party runtime with `uvx --from 'okki-go[node]' okki-go --global --codex`. Bash is still required. In a Python 3.10+ virtual environment, run `python -m pip install --upgrade okki-go` followed by `okki-go --global --codex`. From a trusted source checkout, use `node bin/install.js`. Repeat the original target and location to update, or add `--uninstall` to remove the skill.

## Resources

[Installation paths and troubleshooting](./INSTALL.md) · [PyPI](https://pypi.org/project/okki-go/) · [Python package guide](./PYPI.md) · [Skill workflows](./skill/SKILL.md) · [API reference](./skill/references/api-reference.md) · [Support](mailto:go@okki.ai)

MIT license.
