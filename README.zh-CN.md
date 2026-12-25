# OKKI Go

[English](./README.md) · **简体中文** · [繁體中文（台灣）](./README.zh-TW.md)

![在你常用的 AI 助手里找海外买家](assets/cover-zh.png)

## 在你常用的 AI 助手中使用 OKKI Go

告诉助手你想找哪类买家，先免费查看候选公司。看中哪家，再用积分解锁哪家，查看可用的业务联系人。扣积分或发送邮件前，助手都会先请你确认。

![在助手中搜索公司、查看名单的产品演示](assets/official-agent-demo.gif)

## 让 AI 助手安装（推荐）

在[安装页](https://go.okki.ai/install)选择你的 AI 助手，复制安装指令并发送给它。使用 Codex 时，直接复制下面这段话。

```text
请帮我在 Codex 中安装 OKKI Go Skill。先检查这台电脑能否安装，再运行下面的命令。

uvx okki-go@latest --global --codex

如果缺少必要工具，请说明原因并引导我处理。安装后请验证结果，再引导我连接 OKKI Go 账号。
```

如果助手无法执行本机命令，请在终端中运行指令里的命令。安装后助手还找不到 Skill 时，请新开对话或重启助手。

## 连接账号

先让助手检查已有连接。新用户可以[在官网注册](https://go.okki.ai/register)，也可以请助手引导阅读条款并验证邮箱。需要 API Key 时，在[控制台](https://go.okki.ai/dashboard)选择 **Create Key**。只在安全输入框或本机私密提示中输入密钥，切勿粘贴到聊天中。配置后请助手验证连接。

## 第一次搜索

> 帮我找德国的汽车零部件进口商。先给我看公司名单，不解锁联系人，也不发邮件。

查看名单免费。你可以追问哪些公司更像进口商、判断依据是什么，或先问解锁第 1 和第 3 家需要多少积分。也可以请助手先拟一封开发信。发送需有[支持发信的套餐](https://go.okki.ai/pricing)，并单独确认。

## 支持的助手

| 助手 | 参数 | 助手 | 参数 |
| --- | --- | --- | --- |
| Claude Code | `--claude` | OpenClaw | `--openclaw` |
| Accio Work | `--accio` | Cursor | `--cursor` |
| Windsurf | `--windsurf` | Codex | `--codex` |
| GitHub Copilot | `--copilot` | Gemini CLI | `--gemini` |
| Cline | `--cline` | OpenCode | `--opencode` |

## 其他安装方式

准备 `uvx`（随 uv 提供）、Bash 和 Node.js LTS，在终端中任选一条命令。使用 Accio Work 前请先登录。全选时，如果没有登录或无法确定账号，安装器会跳过 Accio Work。

```sh
uvx okki-go@latest
uvx okki-go@latest --global --claude --cursor
uvx okki-go@latest --global --all
```

没有系统 Node.js 时，受支持的平台可用 `uvx --from 'okki-go[node]' okki-go --global --codex` 下载第三方运行时，仍需 Bash。在 Python 3.10+ 虚拟环境中，可先运行 `python -m pip install --upgrade okki-go`，再运行 `okki-go --global --codex`。使用可信源码时运行 `node bin/install.js`。更新时沿用原助手和位置，卸载时追加 `--uninstall`。

## 技术资料

[安装目录和故障排查](./INSTALL.md) · [PyPI](https://pypi.org/project/okki-go/) · [Python 包说明](./PYPI.md) · [Skill 工作流](./skill/SKILL.md) · [API 参考](./skill/references/api-reference.md) · [联系支持](mailto:go@okki.ai)

采用 MIT 许可证。
