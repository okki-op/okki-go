# OKKI Go

[English](./README.md) · [简体中文](./README.zh-CN.md) · **繁體中文（台灣）**

![用你熟悉的 AI 助手開發海外客戶](assets/cover-zh-TW.png)

## 在你常用的 AI 助手中使用 OKKI Go

告訴助手你想找哪一類買家，先免費查看候選公司。選好公司後，再用點數解鎖，查看現有的業務聯絡人資料。扣點或寄信前，助手都會先請你確認。

![在助手中搜尋公司、查看名單的操作示範](assets/official-agent-demo.gif)

## 請 AI 助手安裝（推薦）

在[安裝頁面](https://go.okki.ai/install)選擇你的 AI 助手，複製安裝指令並傳給它。使用 Codex 時，直接複製下方這段話。

```text
請幫我在 Codex 中安裝 OKKI Go Skill。先檢查這台電腦能否安裝，再執行下方指令。

uvx okki-go@latest --global --codex

如果缺少必要工具，請說明原因並引導我處理。安裝後請驗證結果，再引導我連接 OKKI Go 帳號。
```

如果助手無法在你的電腦上執行指令，請自行在終端機執行。安裝後助手仍找不到 Skill 時，請開啟新對話或重新啟動助手。

## 連接帳號

先請助手檢查現有的連線。新使用者可以[在官網註冊](https://go.okki.ai/register)，也可以請助手引導閱讀條款並驗證電子郵件。需要 API 金鑰時，請在[控制台](https://go.okki.ai/dashboard)選擇 **Create Key**。只在安全輸入欄位或本機的私密提示中輸入金鑰，切勿貼到對話中。設定後請助手驗證連線。

## 第一次搜尋

> 幫我找德國的汽車零組件進口商。先讓我看公司名單，不要解鎖聯絡人，也不要寄信。

查看名單免費。你可以追問哪些公司更像進口商、判斷依據是什麼，或先問解鎖第 1 和第 3 家需要多少點數。也可以請助手先草擬一封開發信。寄信需有[支援寄信的方案](https://go.okki.ai/pricing)，並另外確認。

## 支援的助手

| 助手 | 參數 | 助手 | 參數 |
| --- | --- | --- | --- |
| Claude Code | `--claude` | OpenClaw | `--openclaw` |
| Accio Work | `--accio` | Cursor | `--cursor` |
| Windsurf | `--windsurf` | Codex | `--codex` |
| GitHub Copilot | `--copilot` | Gemini CLI | `--gemini` |
| Cline | `--cline` | OpenCode | `--opencode` |

## 其他安裝方式

準備 `uvx`（隨 uv 提供）、Bash 和 Node.js LTS，在終端機中任選一條指令。使用 Accio Work 前請先登入。全選時，若尚未登入或無法確認帳號，安裝程式會略過 Accio Work。

```sh
uvx okki-go@latest
uvx okki-go@latest --global --claude --cursor
uvx okki-go@latest --global --all
```

系統沒有 Node.js 時，支援的平台可用 `uvx --from 'okki-go[node]' okki-go --global --codex` 下載第三方執行環境，仍需 Bash。在 Python 3.10+ 虛擬環境中，可先執行 `python -m pip install --upgrade okki-go`，再執行 `okki-go --global --codex`。使用可信任的原始碼時執行 `node bin/install.js`。更新時沿用原本的助手和位置，移除時加上 `--uninstall`。

## 技術資料

[安裝目錄與疑難排解](./INSTALL.md) · [PyPI](https://pypi.org/project/okki-go/) · [Python 套件說明](./PYPI.md) · [Skill 工作流程](./skill/SKILL.md) · [API 參考](./skill/references/api-reference.md) · [聯絡支援](mailto:go@okki.ai)

採用 MIT 授權條款。
