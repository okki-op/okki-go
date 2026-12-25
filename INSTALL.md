# OKKI Go 安装指南

推荐在[官网安装页](https://go.okki.ai/install)选择助手，把完整安装指令发给它。助手会先检查环境。若它无法执行本机命令，就复制终端命令自行运行。

## 先确认安装位置

`--global` 使用当前系统用户的助手配置。安装器在下表的根目录后追加 `skills/okki-go/`，例如 Codex 默认安装到 `~/.codex/skills/okki-go/`。入口通常是 `SKILL.md`，GitHub Copilot 使用 `instructions.md`。已有配置变量会改变实际位置，以安装器输出为准。

| 助手 | 参数 | 默认根目录 | 覆盖变量 |
| --- | --- | --- | --- |
| Claude Code | `--claude` | `~/.claude` | `CLAUDE_CONFIG_DIR` |
| OpenClaw | `--openclaw` | `~/.openclaw/workspace` | `OPENCLAW_CONFIG_DIR` |
| Accio Work | `--accio` | `~/.accio/accounts/<accountId>` | `ACCIO_ACCOUNT_DIR` 或 `ACCIO_CONFIG_DIR` 下的 `accounts/<accountId>` |
| Cursor | `--cursor` | `~/.cursor` | `CURSOR_CONFIG_DIR` |
| Windsurf | `--windsurf` | `~/.codeium/windsurf` | `WINDSURF_CONFIG_DIR` |
| Codex | `--codex` | `~/.codex` | `CODEX_HOME` |
| GitHub Copilot | `--copilot` | `~/.copilot` | `COPILOT_CONFIG_DIR` |
| Gemini CLI | `--gemini` | `~/.gemini` | `GEMINI_CONFIG_DIR` |
| Cline | `--cline` | `~/.cline` | `CLINE_CONFIG_DIR` |
| OpenCode | `--opencode` | `~/.config/opencode` | `OPENCODE_CONFIG_DIR` 优先，其次为 `$XDG_CONFIG_HOME/opencode` |

Accio Work 只支持 `--global`。请先打开桌面端登录，多个账号时用 `ACCIO_ACCOUNT_ID` 选定已有账号。安装器也会同步该账号下具有 `agent-core/skills/skills.jsonc` 的助手。全选时无法确定账号会跳过 Accio Work，单独选中时会在写入前报错。

<a name="python-install"></a>

## 通过终端安装

推荐使用官方 [PyPI 包](https://pypi.org/project/okki-go/)。检查 `uvx --version`、`bash --version` 和 `node --version`。`uvx` 随 [uv](https://docs.astral.sh/uv/getting-started/installation/) 提供，可为安装器准备 Python 3.10+。建议使用 Node.js LTS，无需 npm。Windows 的 Shell 脚本需要 Git Bash 或 WSL，请在助手实际运行的环境中安装。

在交互终端中运行 `uvx okki-go@latest`，按提示选择助手和位置。已确定目标时，任选一条命令。仅在明确需要所有助手时使用 `--all`。

```bash
uvx okki-go@latest --global --codex
uvx okki-go@latest --global --opencode
uvx okki-go@latest --global --claude --cursor
uvx okki-go@latest --global --all
```

### 用 pip 安装命令

在已激活的 Python 3.10+ 虚拟环境中运行以下两步。第一步安装或更新命令，第二步将 Skill 写入助手目录。

```bash
python -m pip install --upgrade okki-go
okki-go --global --codex
```

### 系统没有 Node.js

在支持的平台上使用下面的命令，或把 pip 命令中的包名换成 `'okki-go[node]'`。首次可能需要下载第三方 [nodejs-wheel-binaries](https://pypi.org/project/nodejs-wheel-binaries/)。如果平台没有匹配的二进制包，请安装 Node.js LTS，再用普通命令重试。

```bash
uvx --from 'okki-go[node]' okki-go --global --codex
```

安装器优先复用系统 `node`。找不到时，才会把可执行文件复制到每个目标的 `.runtime/`，在 uvx 退出后仍可使用。运行脚本时用 `./.runtime/node` 替换 `node`，Windows 使用 `./.runtime/node.exe`。Shell 脚本仍需 Bash。不要把项目内的 `.runtime/` 提交到版本库。

### 项目和自定义位置

`--local` 写入当前目录下的 `skills/okki-go/`。`--path` 接受根目录，同样追加 `skills/okki-go/`。这两种模式每次选择一个助手，且不能与 `--global` 混用。未列出的助手必须同时提供 `--path` 和 `--custom`，并确认它能加载该目录。

```bash
uvx okki-go@latest --local --cursor
uvx okki-go@latest --path "$HOME/My Agent" --custom=myai
```

<a name="local-wheel"></a>

### 可信 wheel 或源码

仅使用已确认来源的文件。将示例文件名换成手中的实际版本。源码方式在[官方仓库](https://github.com/okki-op/okki-go)根目录运行 `node bin/install.js` 进入交互模式，或直接指定目标。

```bash
uvx --from ./dist/okki_go-1.4.1-py3-none-any.whl okki-go --global --codex
uvx --from './dist/okki_go-1.4.1-py3-none-any.whl[node]' okki-go --global --codex
node bin/install.js --global --codex
```

## 验证并连接账号

1. 确认安装器退出码为 0，逐个检查它列出的目录、入口文件和 `VERSION`。如有报错，请检查目标、目录权限和 `.okki-go-manifest.json`。发现已有文件且来源不明时，先备份并确认路径，避免覆盖。
2. 新开对话或重启助手，让它加载 Skill。若仍未加载，请核对配置变量和助手实际读取的目录。
3. 在安装目录运行 `bash scripts/resolve-api-key.sh --check`。`KEY_SET` 表示本地已有凭证，请助手做一次只读连接检查。`NO_KEY` 表示尚未配置。缺少 Bash 或 Node.js 时先补齐工具。
4. 新用户可以[注册](https://go.okki.ai/register)。在[控制台](https://go.okki.ai/dashboard)创建 API Key，用平台的密钥管理功能注入 `OKKIGO_API_KEY`，或同意后在本机 Bash 中执行下方命令。切勿把密钥或验证码粘贴到聊天或命令参数中。

```bash
(set +x; read -rs -p 'OKKI Go API key: ' key && printf '%s\n' "$key" | node scripts/okki-auth.js login --with-api-key)
bash scripts/resolve-api-key.sh --check
```

本地登录会在 `${XDG_CONFIG_HOME:-$HOME/.config}/okki-go/` 下以 `0600` 权限保存 `credentials.json` 和 `auth-source.json`。已登记的凭证优先于环境变量。连接验证通过后，试着说“请找德国汽车零部件进口商，只列公司，不解锁、不发信”。

## 更新、从旧版迁移与卸载

以前通过 npm 安装的用户可以直接用 PyPI 覆盖相同目标，无需先卸载。先记录旧目录、助手、配置变量和版本，备份自定义文件。沿用原来的助手与位置参数，去掉一次性官网票据。使用 pip 时先升级 Python 包。使用可选运行时时保留 `[node]`。

```bash
uvx okki-go@latest --global --codex
uvx okki-go@latest --global --codex --uninstall
```

升级保留安装 ID 和用户凭证。清单中已修改的文件会复制到 `.okki-go-patches/`，请手动合并需要的改动。卸载会移除整个目标目录及其运行时，修改备份移到同级 `.okki-go-patches-…`。自行添加的文件请先另存。用户级凭证和安装 ID 保留。只卸载 Python 包不会移除助手中的 Skill。回退时用已核验的旧 wheel 覆盖原目录，复查版本和凭证，再按需恢复修改。

## 隐私与维护

安装器记录安装 ID，默认上报安装事件、版本、平台和助手。可在安装前设置 `OKKIGO_ANALYTICS_DISABLED=1` 关闭安装统计。官网可能附带一次性安装票据，按安装目录隔离在用户配置中，最长保留 24 小时有效性，仅供官方邮箱验证。不要转发带票据的命令或把它写入日志。

### 1.4.1 发布说明

默认由 AI 助手引导安装。终端入口使用 PyPI，保留源码和可选 Node.js。新版检查目标冲突、保留本地修改备份，并区分官网注册票据与推广来源。原用户可以沿用已有凭证。

### 维护者检查

版本取自 `package.json`。在包根目录同步安装器、Skill 和测试中的版本后，运行以下检查。可选运行时测试使用 uv 的本地缓存，需先缓存对应平台的 `nodejs-wheel-binaries==24.19.0`。

```bash
python3 -m venv .venv
.venv/bin/python -m pip install build 'hatchling>=1.27,<2' twine uv
node --test skill/scripts/test/*.test.js
bash scripts/publish-pypi.sh --dry-run
.venv/bin/python scripts/test-pypi.py --with-node dist/okki_go-1.4.1-py3-none-any.whl
```

默认只构建并验证 `dist/` 中的 wheel 和源码包。提供 `--previous` 和可信 1.4.0 wheel 路径可另测升级。发布前核对目标站版本是否已占用，分别检查 GitHub、ClawHub 与 PyPI 的实际内容。无需发布 npm 包。仅在确认上传后单独选择 `bash scripts/publish-pypi.sh --publish testpypi` 或 `bash scripts/publish-pypi.sh --publish pypi`。

测试站只使用环境变量 `TESTPYPI_KEY`。正式站优先使用环境变量 `PYPI_KEY`，未继承时自动读取 `~/.zshrc` 中直接赋值的 `PYPI_KEY`，不会执行其他配置。缺少对应密钥时直接退出。禁止将密钥写入仓库。不要重复上传已发布版本。
