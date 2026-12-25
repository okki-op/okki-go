#!/usr/bin/env node
/**
 * OKKI Go Installer
 * Multi-runtime installation for AI coding assistants.
 *
 * Usage:
 *   node install.js --global --claude
 *   node install.js --global --openclaw
 *   node install.js --global --all
 *   node install.js --uninstall --claude
 */

'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const readline = require('readline');
const https = require('https');
const { spawnSync } = require('child_process');
const handoff = require('../skill/scripts/lib/install-handoff');
const { DEFAULT_SOURCE_PACKAGE, installSource } = require('../skill/scripts/lib/runtime-attribution');

// ─── Terminal colors ──────────────────────────────────────────────────────────
const reset  = '\x1b[0m';
const red    = '\x1b[31m';
const green  = '\x1b[32m';
const yellow = '\x1b[33m';
const cyan   = '\x1b[36m';
const bold   = '\x1b[1m';

// ─── Skill metadata ───────────────────────────────────────────────────────────
const SKILL_NAME = 'okki-go';
const DISPLAY_NAME = 'OKKI Go';
const VERSION    = '1.4.1';
const INSTALL_ATTRIBUTION = installSource(process.env.OKKIGO_SOURCE_PACKAGE || DEFAULT_SOURCE_PACKAGE,
  process.env.OKKIGO_CHANNEL_CODE, process.env.OKKIGO_CAMPAIGN_ID);
const isPythonPackage = INSTALL_ATTRIBUTION.sourcePackage === 'okki-go';
const copyNode = isPythonPackage && process.env.OKKIGO_COPY_NODE === '1';
const nodeFile = process.platform === 'win32' ? 'node.exe' : 'node';

// Friendly display names for each runtime
const RUNTIME_LABELS = {
  claude:   'Claude Code',
  openclaw: 'OpenClaw',
  accio:    'Accio Work',
  cursor:   'Cursor',
  windsurf: 'Windsurf',
  codex:    'Codex',
  copilot:  'GitHub Copilot',
  gemini:   'Gemini CLI',
  cline:    'Cline',
  opencode: 'OpenCode',
};
function runtimeLabel(r) {
  return Object.hasOwnProperty.call(RUNTIME_LABELS, r) ? RUNTIME_LABELS[r] : r;
}

// ─── i18n ────────────────────────────────────────────────────────────────────
let lang = 'en';

const messages = {
  langPrompt:       { en: 'Language / 语言选择：',                          zh: 'Language / 语言选择：' },
  langEn:           { en: '1. English (default)',                           zh: '1. English' },
  langZh:           { en: '2. 中文',                                        zh: '2. 中文（默认）' },
  langChoose:       { en: 'Choose (1-2) [1]: ',                             zh: '请选择 (1-2) [2]: ' },
  welcome:          { en: 'Welcome to OKKI Go Installer!',                  zh: '欢迎使用 OKKI Go 安装向导！' },
  welcomeDesc:      { en: 'This will install OKKI Go B2B prospecting capabilities to your AI assistant.', zh: '接下来会把 OKKI Go 的 B2B prospecting 能力安装到你的 AI 助手中。' },
  selectRuntime:    { en: 'Select your AI assistant (enter a number):',     zh: '请选择你使用的 AI 助手（输入编号即可）：' },
  allRuntimes:      { en: 'Install all',                                    zh: '全部安装' },
  otherRuntime:     { en: 'Other (enter name manually)',                    zh: '其他（手动输入名称）' },
  enterNumber:      { en: 'Enter number: ',                                 zh: '请输入编号：' },
  enterCustomName:  { en: 'Enter your AI assistant name: ',                 zh: '请输入你的 AI 助手名称：' },
  customNote:       { en: 'Choose a custom base path for this assistant.', zh: '请指定该助手的配置根目录。' },
  invalidChoice:    { en: 'Invalid choice, please try again',               zh: '输入无效，请重新运行' },
  selectLocation:   { en: 'Select install location:',                       zh: '请选择安装位置：' },
  locDefault:       { en: '1. Default (recommended)',                       zh: '1. 默认位置（推荐）' },
  locDefaultDesc:   { en: "   Install to your AI assistant's config directory", zh: '   安装到 AI 助手的配置目录' },
  locCurrent:       { en: '2. Current directory',                           zh: '2. 当前目录' },
  locCurrentDesc:   { en: '   Install under your current folder',           zh: '   安装到你现在所在的文件夹' },
  locCustom:        { en: '3. Custom path',                                 zh: '3. 自定义路径' },
  locCustomDesc:    { en: '   Install to a directory you specify',          zh: '   安装到你指定的文件夹' },
  chooseLocation:   { en: 'Choose (1-3) [1]: ',                             zh: '请选择（1-3，直接回车选 1）：' },
  installingToCwd:  { en: 'Installing to current directory: %s',            zh: '将安装到当前目录：%s' },
  enterCustomPath:  { en: 'Enter install directory path: ',                 zh: '请输入安装目录路径：' },
  pathEmpty:        { en: 'Path cannot be empty',                           zh: '路径不能为空' },
  installTarget:    { en: 'Will install to: %s',                            zh: '将安装到：%s' },
  windowsNote:      { en: 'Note: Windows detected. Shell scripts (.sh) require WSL or Git Bash to run.', zh: '提示：检测到 Windows 系统。部分脚本需要 WSL 或 Git Bash 才能运行。' },
  installComplete:  { en: 'Skill files verified for the targets listed above.', zh: '已验证上述安装目录中的 Skill 文件。' },
  uninstallComplete:{ en: 'Uninstall Complete!',                            zh: '卸载完成！' },
  installingTo:     { en: 'Installing to %s...',                            zh: '正在安装到 %s 个平台...' },
  uninstallingFrom: { en: 'Uninstalling from %s...',                        zh: '正在卸载 %s 个平台...' },
  errNoLocation:    { en: 'Specify --global, --local, or --path <dir>', zh: '请指定安装位置（--global / --local / --path <目录>）' },
  errNoRuntime:     { en: 'Specify your AI assistant (for example --global --codex)', zh: '请指定目标助手（如 --global --codex）' },
  rtInstalling:     { en: 'Installing to',                                  zh: '正在安装到' },
  rtUpgrading:      { en: 'Upgrading v%s to v%s',                           zh: '检测到旧版本 v%s，正在升级到 v%s' },
  rtVerifyFail:     { en: 'Verification failed — missing: %s',              zh: '安装验证失败 — 缺少：%s' },
  rtSuccess:        { en: 'Installation successful',                        zh: '安装成功' },
  rtNotInstalled:   { en: 'Not installed: %s',                              zh: '未安装：%s' },
  rtRemoved:        { en: 'Removed %s',                                     zh: '已卸载 %s' },
  reload:           { en: 'Open a new chat or restart your agent if it has not loaded OKKI Go.', zh: '如果助手还未加载 OKKI Go，请新开对话或重启助手。' },
  configured:       { en: 'Local credential found. Ask your agent to check the account connection.', zh: '检测到本地凭证。请让助手验证账号连接。' },
  missingKey:       { en: 'No credential found. Connect at https://go.okki.ai/ using a secure prompt or platform secrets. Never paste a key into chat.', zh: '尚未配置账号。请访问 https://go.okki.ai/，通过安全输入框或平台密钥管理连接，切勿把密钥粘贴到聊天中。' },
  checkFailed:      { en: 'Account status unknown. Check Bash and Node.js, then retry from the skill directory.', zh: '无法检查账号状态。请检查 Bash 和 Node.js，再从安装目录重试。' },
  docLabel:         { en: 'Docs:',                                          zh: '文档：' },
  supportLabel:     { en: 'Support:',                                       zh: '客服：' },
};

function t(key) {
  const entry = messages[key];
  if (!entry) return key;
  return entry[lang] || entry.en;
}

// Source directory: bin/ is sibling to skill/, so skill content lives at ../skill/
const SRC_DIR = path.resolve(__dirname, '..', 'skill');

// ─── Best-effort analytics ────────────────────────────────────────────────────
const ANALYTICS_ENDPOINT = process.env.OKKIGO_ANALYTICS_URL || process.env.SENSORS_SERVER_URL || 'https://datasink-sensorsdata.okki.ai/sa?project=production';
const analyticsPromises = [];

function analyticsDisabled() {
  const value = String(process.env.OKKIGO_ANALYTICS_DISABLED || process.env.ANALYTICS_DISABLED || '').toLowerCase();
  return value === '1' || value === 'true' || value === 'yes';
}

function getOkkiConfigDir() {
  const configHome = process.env.XDG_CONFIG_HOME ? expandTilde(process.env.XDG_CONFIG_HOME) : path.join(os.homedir(), '.config');
  return path.join(configHome, 'okki-go');
}

function newInstallId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return crypto.randomBytes(16).toString('hex');
}

function ensureInstallId() {
  const dir = getOkkiConfigDir();
  const file = path.join(dir, 'install-id');
  if (fs.existsSync(file)) {
    const existing = fs.readFileSync(file, 'utf8').trim();
    if (existing) return existing;
  }
  const installId = newInstallId();
  ensureDir(dir);
  fs.writeFileSync(file, installId + '\n', { mode: 0o600 });
  try { fs.chmodSync(file, 0o600); } catch { /* best effort */ }
  return installId;
}

function safeInstallId() {
  try { return ensureInstallId(); } catch { return undefined; }
}

function attributionEventProperties() {
  return {
    source_package: INSTALL_ATTRIBUTION.sourcePackage,
    channel_code: INSTALL_ATTRIBUTION.channelCode,
    campaign_id: INSTALL_ATTRIBUTION.campaignId,
  };
}

function saveInstallAttribution(installId) {
  const dir = getOkkiConfigDir();
  const file = path.join(dir, 'install-attribution.json');
  const now = new Date().toISOString();
  let existing = {};

  if (fs.existsSync(file)) {
    try {
      existing = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      existing = {};
    }
  }

  const attribution = {
    installId,
    sourcePackage: INSTALL_ATTRIBUTION.sourcePackage,
    channelCode: INSTALL_ATTRIBUTION.channelCode,
    campaignId: INSTALL_ATTRIBUTION.campaignId,
    skillVersion: VERSION,
    firstInstalledAt: existing.firstInstalledAt || now,
    lastInstalledAt: now,
  };

  ensureDir(dir);
  fs.writeFileSync(file, JSON.stringify(attribution, null, 2) + '\n', { mode: 0o600 });
  try { fs.chmodSync(file, 0o600); } catch { /* best effort */ }
  return attribution;
}

function trackInstallerEvent(event, properties = {}) {
  if (analyticsDisabled()) return;
  const installId = properties.install_id || safeInstallId();
  if (!installId) return;

  const payload = JSON.stringify({
    event,
    distinct_id: installId,
    properties: {
      app_name: 'okki-go',
      product_line: 'okki_go_plg',
      app_platform: 'skill_installer',
      install_id: installId,
      skill_version: VERSION,
      node_version: process.version,
      os_platform: process.platform,
      ...attributionEventProperties(),
      ...properties,
    },
  });

  const task = new Promise(resolve => {
    try {
      const url = new URL(ANALYTICS_ENDPOINT);
      const req = https.request(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
        },
      }, res => {
        res.resume();
        res.on('end', resolve);
      });
      req.setTimeout(1000, () => { req.destroy(); resolve(); });
      req.on('error', resolve);
      req.write(payload);
      req.end();
    } catch {
      resolve();
    }
  });
  analyticsPromises.push(task);
}

async function flushAnalytics() {
  const pending = analyticsPromises.splice(0);
  if (pending.length > 0) await Promise.allSettled(pending);
}

// ─── Argument parsing ────────────────────────────────────────────────────────
const rawArgs = process.argv.slice(2);
const tickets = rawArgs.filter(arg => arg.startsWith('--install-handoff='));
const ticket = tickets.length === 1 ? tickets[0].slice('--install-handoff='.length) : undefined;
const args = rawArgs.filter(arg => !arg.startsWith('--install-handoff='));
const isGlobal    = args.includes('--global') || args.includes('-g');
const isLocal     = args.includes('--local')  || args.includes('-l');
const isUninstall = args.includes('--uninstall') || args.includes('-u');
let isAll = args.includes('--all');
const SUPPORTED_RUNTIMES = Object.keys(RUNTIME_LABELS);
let selectedRuntimes = [];

let customBasePath = null;
function parseTargets() {
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (['--global', '-g', '--local', '-l', '--all', '--uninstall', '-u'].includes(arg)) continue;
    if (arg.startsWith('--') && SUPPORTED_RUNTIMES.includes(arg.slice(2))) {
      selectedRuntimes.push(arg.slice(2));
    } else if (/^--(custom|path)(=|$)/.test(arg)) {
      const value = arg.includes('=') ? arg.slice(arg.indexOf('=') + 1) : args[++i];
      if (!value?.trim() || value.startsWith('-')) throw new Error('Supply a value for --path or --custom.');
      if (arg.startsWith('--path')) {
        if (customBasePath) throw new Error('Specify only one --path.');
        customBasePath = value;
      } else {
        if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(value) || SUPPORTED_RUNTIMES.includes(value)) {
          throw new Error('Use a listed assistant flag or a custom name without spaces or slashes.');
        }
        selectedRuntimes.push(value);
      }
    } else throw new Error('Unknown option. Check --help for supported flags.');
  }
  if (isAll && selectedRuntimes.length) throw new Error('Choose individual agents or --all.');
  selectedRuntimes = isAll ? [...SUPPORTED_RUNTIMES] : [...new Set(selectedRuntimes)];
  if ([isGlobal, isLocal, customBasePath].filter(Boolean).length > 1) throw new Error('Choose only one location.');
}

// ─── Path resolution (env vars → XDG → defaults) ────────────────────────────
function expandTilde(p) {
  if (p && p.startsWith('~')) return path.join(os.homedir(), p.slice(1));
  return p;
}

function getGlobalDir(runtime) {
  switch (runtime) {
    case 'accio':
      return getAccioAccountDir();
    case 'opencode':
      if (process.env.OPENCODE_CONFIG_DIR) return expandTilde(process.env.OPENCODE_CONFIG_DIR);
      if (process.env.XDG_CONFIG_HOME)     return path.join(expandTilde(process.env.XDG_CONFIG_HOME), 'opencode');
      return path.join(os.homedir(), '.config', 'opencode');
    case 'openclaw':
      if (process.env.OPENCLAW_CONFIG_DIR) return expandTilde(process.env.OPENCLAW_CONFIG_DIR);
      return path.join(os.homedir(), '.openclaw', 'workspace');
    case 'gemini':
      if (process.env.GEMINI_CONFIG_DIR) return expandTilde(process.env.GEMINI_CONFIG_DIR);
      return path.join(os.homedir(), '.gemini');
    case 'codex':
      if (process.env.CODEX_HOME) return expandTilde(process.env.CODEX_HOME);
      return path.join(os.homedir(), '.codex');
    case 'copilot':
      if (process.env.COPILOT_CONFIG_DIR) return expandTilde(process.env.COPILOT_CONFIG_DIR);
      return path.join(os.homedir(), '.copilot');
    case 'cursor':
      if (process.env.CURSOR_CONFIG_DIR) return expandTilde(process.env.CURSOR_CONFIG_DIR);
      return path.join(os.homedir(), '.cursor');
    case 'windsurf':
      if (process.env.WINDSURF_CONFIG_DIR) return expandTilde(process.env.WINDSURF_CONFIG_DIR);
      return path.join(os.homedir(), '.codeium', 'windsurf');
    case 'cline':
      if (process.env.CLINE_CONFIG_DIR) return expandTilde(process.env.CLINE_CONFIG_DIR);
      return path.join(os.homedir(), '.cline');
    case 'claude':
      if (process.env.CLAUDE_CONFIG_DIR) return expandTilde(process.env.CLAUDE_CONFIG_DIR);
      return path.join(os.homedir(), '.claude');
    default:
      throw new Error('Unknown assistant. Use --path <dir> with --custom=<name>.');
  }
}

function getAccioRoot() {
  if (process.env.ACCIO_CONFIG_DIR) return expandTilde(process.env.ACCIO_CONFIG_DIR);
  return path.join(os.homedir(), '.accio');
}

function getAccioAccountDir() {
  if (process.env.ACCIO_ACCOUNT_DIR) {
    const dir = expandTilde(process.env.ACCIO_ACCOUNT_DIR);
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) throw new Error('Check ACCIO_ACCOUNT_DIR and sign in.');
    return dir;
  }

  const root = getAccioRoot();
  const accountsDir = path.join(root, 'accounts');

  if (process.env.ACCIO_ACCOUNT_ID) {
    const id = process.env.ACCIO_ACCOUNT_ID;
    const dir = path.join(accountsDir, id);
    if (id.startsWith('.') || /[/\\]/.test(id) || !fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
      throw new Error('Check ACCIO_ACCOUNT_ID and sign in.');
    }
    return dir;
  }

  if (!fs.existsSync(accountsDir)) {
    throw new Error('Accio account directory not found. Open Accio Work and sign in, or set ACCIO_ACCOUNT_ID.');
  }

  const accountIds = fs.readdirSync(accountsDir)
    .filter(name => fs.statSync(path.join(accountsDir, name)).isDirectory())
    .filter(name => !name.startsWith('.'));

  if (accountIds.length === 0) {
    throw new Error('No Accio accounts found. Open Accio Work and sign in, or set ACCIO_ACCOUNT_ID.');
  }

  if (accountIds.length > 1) {
    throw new Error('Multiple Accio accounts found. Set ACCIO_ACCOUNT_ID to choose one.');
  }

  return path.join(accountsDir, accountIds[0]);
}

// Where skills live inside the config dir, and what the main file is called
function getSkillMeta(runtime) {
  switch (runtime) {
    case 'copilot':
      return { subdir: 'skills',   mainFile: 'instructions.md' };
    default:
      return { subdir: 'skills',   mainFile: 'SKILL.md' };
  }
}

function getSkillDir(runtime, installMode, customPath) {
  if (!SUPPORTED_RUNTIMES.includes(runtime) && installMode !== 'custom') {
    throw new Error('Use --path <dir> with --custom=<name>.');
  }
  if (runtime === 'accio' && installMode !== 'global') {
    throw new Error('Accio Work skills are account-scoped. Use --global --accio.');
  }

  let base;
  if (installMode === 'custom') {
    base = expandTilde(customPath);
  } else if (installMode === 'global') {
    base = getGlobalDir(runtime);
  } else {
    base = process.cwd();
  }
  const { subdir } = getSkillMeta(runtime);
  return path.resolve(base, subdir, SKILL_NAME);
}

// ─── Utilities ────────────────────────────────────────────────────────────────
function log(msg, color = reset) {
  console.log(`${color}${msg}${reset}`);
}

function sha256(content) {
  return crypto.createHash('sha256').update(content).digest('hex');
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

// ─── Manifest (SHA256 change detection) ──────────────────────────────────────
function loadManifest(skillDir) {
  const p = path.join(skillDir, '.okki-go-manifest.json');
  if (!fs.existsSync(p)) return { version: null, files: {} };
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return { version: null, files: {} };
  }
}

function saveManifest(skillDir, manifest) {
  fs.writeFileSync(path.join(skillDir, '.okki-go-manifest.json'), JSON.stringify(manifest, null, 2));
}

function updateAccioSkillsConfig(skillDir, enabled) {
  const skillsDir = path.dirname(skillDir);
  ensureDir(skillsDir);
  const configPath = path.join(skillsDir, 'skills_config.json');
  let config = {};

  if (fs.existsSync(configPath)) {
    try {
      config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    } catch (error) {
      throw new Error(`Accio skills_config.json is not valid JSON: ${configPath}`);
    }
  }

  if (enabled) {
    config[DISPLAY_NAME] = { enabled: true, installedVersion: VERSION };
  } else {
    delete config[DISPLAY_NAME];
  }

  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  log(`  ${green}✓${reset} Updated Accio skills_config.json`);
}

function stripJsonComments(content) {
  let output = '';
  let inString = false;
  let escaped = false;

  for (let i = 0; i < content.length; i++) {
    const current = content[i];
    const next = content[i + 1];

    if (inString) {
      output += current;
      if (escaped) {
        escaped = false;
      } else if (current === '\\') {
        escaped = true;
      } else if (current === '"') {
        inString = false;
      }
      continue;
    }

    if (current === '"') {
      inString = true;
      output += current;
      continue;
    }

    if (current === '/' && next === '/') {
      while (i < content.length && content[i] !== '\n') i++;
      output += '\n';
      continue;
    }

    if (current === '/' && next === '*') {
      i += 2;
      while (i < content.length && !(content[i] === '*' && content[i + 1] === '/')) i++;
      i += 1;
      continue;
    }

    output += current;
  }

  return output;
}

function readJsonFile(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(stripJsonComments(fs.readFileSync(filePath, 'utf8')));
  } catch (error) {
    throw new Error(`Invalid JSON file: ${filePath}`);
  }
}

function getAccioAccountRootFromSkillDir(skillDir) {
  return path.dirname(path.dirname(skillDir));
}

function getAccioAgentSkillDirs(accountRoot) {
  const agentsDir = path.join(accountRoot, 'agents');
  if (!fs.existsSync(agentsDir)) return [];

  return fs.readdirSync(agentsDir)
    .filter(name => !name.startsWith('.'))
    .map(name => path.join(agentsDir, name))
    .filter(agentDir => {
      try {
        return fs.statSync(agentDir).isDirectory() &&
          fs.existsSync(path.join(agentDir, 'agent-core', 'skills', 'skills.jsonc'));
      } catch {
        return false;
      }
    });
}

function updateAccioAgentSkillsIndex(agentDir, skillDir, enabled) {
  const configPath = path.join(agentDir, 'agent-core', 'skills', 'skills.jsonc');
  const config = readJsonFile(configPath, { skills: [] });
  if (!Array.isArray(config.skills)) config.skills = [];

  const skillPath = path.join(skillDir, getSkillMeta('accio').mainFile);
  const nextSkills = config.skills.filter(skill => {
    if (!skill || typeof skill !== 'object') return true;
    return skill.name !== DISPLAY_NAME && skill.id !== SKILL_NAME && skill.path !== skillPath;
  });

  if (enabled) {
    nextSkills.push({
      name: DISPLAY_NAME,
      path: skillPath,
      enabled: true,
      installedVersion: VERSION
    });
  }

  config.skills = nextSkills;
  ensureDir(path.dirname(configPath));
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
}

function syncAccioAgentSkills(accountSkillDir, enabled) {
  const accountRoot = getAccioAccountRootFromSkillDir(accountSkillDir);
  const agentDirs = getAccioAgentSkillDirs(accountRoot);

  for (const agentDir of agentDirs) {
    const agentSkillDir = path.join(agentDir, 'skills', SKILL_NAME);
    if (enabled) {
      installFiles(agentSkillDir, 'accio', ensureInstallId());
    } else if (fs.existsSync(agentSkillDir)) {
      removeFiles(agentSkillDir);
    }
    updateAccioAgentSkillsIndex(agentDir, agentSkillDir, enabled);
  }

  if (agentDirs.length > 0) {
    log(`  ${green}✓${reset} Updated ${agentDirs.length} Accio agent skill selection(s)`);
  } else {
    log(`  ${yellow}!${reset} No Accio agents found to select the skill automatically`);
  }
}

function saveLocalPatches(skillDir, oldManifest) {
  if (!oldManifest || !oldManifest.files) return;
  const patchDir = path.join(skillDir, '.okki-go-patches');
  for (const [relPath, oldHash] of Object.entries(oldManifest.files)) {
    if (path.isAbsolute(relPath) || relPath.split(/[/\\]/).includes('..')) throw new Error('Invalid manifest path.');
    const filePath = path.join(skillDir, relPath);
    if (!fs.existsSync(filePath)) continue;
    const currentHash = sha256(fs.readFileSync(filePath, 'utf8'));
    if (currentHash !== oldHash) {
      ensureDir(patchDir);
      const patchPath = path.join(patchDir, relPath.replace(/[/\\]/g, '_'));
      const backup = fs.existsSync(patchPath) ? `${patchPath}.${newInstallId()}` : patchPath;
      fs.copyFileSync(filePath, backup, fs.constants.COPYFILE_EXCL);
      log(`  Saved local modification: ${relPath}`, yellow);
    }
  }
}

function generateManifest(skillDir, runtime, installId) {
  const manifest = {
    version: VERSION,
    runtime,
    installId,
    installedAt: new Date().toISOString(),
    sourcePackage: INSTALL_ATTRIBUTION.sourcePackage,
    channelCode: INSTALL_ATTRIBUTION.channelCode,
    campaignId: INSTALL_ATTRIBUTION.campaignId,
    files: {}
  };
  const { mainFile } = getSkillMeta(runtime);

  // Main skill file
  const mainPath = path.join(skillDir, mainFile);
  if (fs.existsSync(mainPath)) {
    manifest.files[mainFile] = sha256(fs.readFileSync(mainPath, 'utf8'));
  }

  // references/
  const refsDir = path.join(skillDir, 'references');
  if (fs.existsSync(refsDir)) {
    for (const relPath of listFilesRecursive(refsDir)) {
      const manifestPath = toManifestPath(path.join('references', relPath));
      manifest.files[manifestPath] = sha256(fs.readFileSync(path.join(refsDir, relPath), 'utf8'));
    }
  }

  // scripts/
  const scriptsDir = path.join(skillDir, 'scripts');
  if (fs.existsSync(scriptsDir)) {
    for (const relPath of listFilesRecursive(scriptsDir)) {
      const manifestPath = toManifestPath(path.join('scripts', relPath));
      manifest.files[manifestPath] = sha256(fs.readFileSync(path.join(scriptsDir, relPath), 'utf8'));
    }
  }

  return manifest;
}

// ─── File copying ─────────────────────────────────────────────────────────────
function toManifestPath(relPath) {
  return relPath.split(path.sep).join('/');
}

function listFilesRecursive(dir, prefix = '') {
  if (!fs.existsSync(dir)) return [];
  const files = [];
  for (const entry of fs.readdirSync(dir).sort()) {
    const fullPath = path.join(dir, entry);
    const relPath = prefix ? path.join(prefix, entry) : entry;
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      files.push(...listFilesRecursive(fullPath, relPath));
    } else if (stat.isFile()) {
      files.push(relPath);
    }
  }
  return files;
}

function copyDirectoryRecursive(srcDir, dstDir, options = {}) {
  ensureDir(dstDir);
  for (const entry of fs.readdirSync(srcDir).sort()) {
    const src = path.join(srcDir, entry);
    const dst = path.join(dstDir, entry);
    const stat = fs.statSync(src);
    if (stat.isDirectory()) {
      copyDirectoryRecursive(src, dst, options);
      continue;
    }
    if (!stat.isFile()) continue;

    fs.copyFileSync(src, dst);
    if (options.executableFiles && options.executableFiles(entry)) {
      try { fs.chmodSync(dst, 0o755); } catch (e) { /* Windows */ }
    }
  }
}

function copySkillFiles(skillDir, runtime) {
  const { mainFile } = getSkillMeta(runtime);

  // 1. Main skill file: SKILL.md → SKILL.md / instructions.md
  const srcMain = path.join(SRC_DIR, 'SKILL.md');
  const dstMain = path.join(skillDir, mainFile);
  if (!fs.existsSync(srcMain)) {
    throw new Error('SKILL.md not found in source directory');
  }
  fs.copyFileSync(srcMain, dstMain);
  log(`  ${green}✓${reset} Copied ${mainFile}`);

  // 2. references/
  const srcRefs = path.join(SRC_DIR, 'references');
  const dstRefs = path.join(skillDir, 'references');
  if (fs.existsSync(srcRefs)) {
    copyDirectoryRecursive(srcRefs, dstRefs);
    log(`  ${green}✓${reset} Copied references/`);
  }

  // 3. scripts/
  const srcScripts = path.join(SRC_DIR, 'scripts');
  const dstScripts = path.join(skillDir, 'scripts');
  if (fs.existsSync(srcScripts)) {
    copyDirectoryRecursive(srcScripts, dstScripts, {
      executableFiles: fileName => fileName.endsWith('.sh') || fileName.endsWith('.js')
    });
    log(`  ${green}✓${reset} Copied scripts/`);
  }

  // The optional Python runtime must survive deletion of uvx's temporary environment.
  if (copyNode) {
    const dir = path.join(skillDir, '.runtime');
    ensureDir(dir);
    if (!fs.lstatSync(dir).isDirectory()) throw new Error(`Invalid runtime directory: ${dir}`);
    const tmp = path.join(dir, `${nodeFile}.${newInstallId()}`);
    try {
      fs.copyFileSync(process.execPath, tmp, fs.constants.COPYFILE_EXCL | fs.constants.COPYFILE_FICLONE);
      fs.renameSync(tmp, path.join(dir, nodeFile));
    } finally {
      fs.rmSync(tmp, { force: true });
    }
    log(`  ${green}✓${reset} Copied Node.js ${process.version} to .runtime/`);
  }

  fs.writeFileSync(path.join(skillDir, 'VERSION'), VERSION);
}

// ─── Verification ─────────────────────────────────────────────────────────────
function verifyInstallation(skillDir, runtime) {
  const { mainFile } = getSkillMeta(runtime);
  const checks = [
    path.join(skillDir, mainFile),
    path.join(skillDir, 'references', 'authentication.md'),
    path.join(skillDir, 'scripts', 'okki-auth.js'),
    path.join(skillDir, 'scripts', 'resolve-api-key.sh'),
    path.join(skillDir, 'scripts', 'verify-email.js'),
    path.join(skillDir, 'scripts', 'search-companies.js'),
    path.join(skillDir, '.okki-go-manifest.json'),
    path.join(skillDir, 'VERSION')
  ];
  const missing = checks.filter(p => !fs.existsSync(p) || !fs.statSync(p).isFile());
  if (missing.length) return missing.map(p => path.basename(p));
  const manifest = loadManifest(skillDir);
  if (manifest.version !== VERSION || manifest.runtime !== runtime ||
      fs.readFileSync(path.join(skillDir, 'VERSION'), 'utf8') !== VERSION) {
    throw new Error('The installed version or agent does not match the requested target.');
  }
  if (copyNode && spawnSync(path.join(skillDir, '.runtime', nodeFile), ['--version']).status !== 0) {
    throw new Error('Cannot run the copied Node.js executable. Check permissions or install Node.js LTS.');
  }
  return null;
}

function installFiles(skillDir, runtime, installId) {
  const oldManifest = loadManifest(skillDir);
  if (oldManifest.version) {
    log(`${yellow}${t('rtUpgrading').replace('%s', oldManifest.version).replace('%s', VERSION)}${reset}`);
    saveLocalPatches(skillDir, oldManifest);
  }
  ensureDir(skillDir);
  copySkillFiles(skillDir, runtime);
  saveManifest(skillDir, generateManifest(skillDir, runtime, installId));
  const missing = verifyInstallation(skillDir, runtime);
  if (missing) throw new Error(t('rtVerifyFail').replace('%s', missing.join(', ')));
  handoff.save(skillDir, ticket);
}

// ─── Install one runtime ──────────────────────────────────────────────────────
function installRuntime(runtime, installMode, skillDir) {
  const label = runtimeLabel(runtime);
  const installId = ensureInstallId();
  trackInstallerEvent('SkillInstallStarted', {
    install_id: installId,
    runtime,
    install_mode: installMode,
    custom_path_used: installMode === 'custom',
  });

  try {
    log(`${cyan}[${label}]${reset} ${t('rtInstalling')} ${skillDir}`);

    installFiles(skillDir, runtime, installId);

    if (runtime === 'accio') {
      updateAccioSkillsConfig(skillDir, true);
      syncAccioAgentSkills(skillDir, true);
    }

    saveInstallAttribution(installId);
    log(`${cyan}[${label}]${reset} ${green}✓ ${t('rtSuccess')}${reset}\n`);
    trackInstallerEvent('SkillInstallSucceeded', {
      install_id: installId,
      runtime,
      install_mode: installMode,
      custom_path_used: installMode === 'custom',
    });
  } catch (error) {
    trackInstallerEvent('SkillInstallFailed', {
      install_id: installId,
      runtime,
      install_mode: installMode,
      custom_path_used: installMode === 'custom',
      error_code: error.code || 'INSTALL_FAILED',
    });
    throw error;
  }
}
function resolveSkillDir(runtime, installMode, customPath) {
  try {
    return getSkillDir(runtime, installMode, customPath);
  } catch (error) {
    if (runtime === 'accio' && isAll) {
      log(`\n  ${yellow}Skipping Accio Work: ${error.message}${reset}`);
      return null;
    }
    throw error;
  }
}

// ─── Uninstall one runtime ────────────────────────────────────────────────────
function removeFiles(skillDir) {
  saveLocalPatches(skillDir, loadManifest(skillDir));
  const patches = path.join(skillDir, '.okki-go-patches');
  if (fs.existsSync(patches)) {
    const backup = path.join(path.dirname(skillDir), `.okki-go-patches-${newInstallId()}`);
    fs.renameSync(patches, backup);
    log(`  Local changes saved in ${backup}`, yellow);
  }
  handoff.save(skillDir);
  fs.rmSync(skillDir, { recursive: true, force: true });
}

function uninstallRuntime(runtime, skillDir) {
  if (!fs.existsSync(skillDir)) {
    log(`  ${yellow}${t('rtNotInstalled').replace('%s', skillDir)}${reset}`);
    return;
  }
  removeFiles(skillDir);
  if (runtime === 'accio') {
    updateAccioSkillsConfig(skillDir, false);
    syncAccioAgentSkills(skillDir, false);
  }
  log(`  ${green}✓ ${t('rtRemoved').replace('%s', skillDir)}${reset}`);
}

// ─── ASCII Art Logo ──────────────────────────────────────────────────────────
function printLogo() {
  console.log(`
${cyan}  ╔═══════════════════════════════════════════════════╗
  ║                                                   ║
  ║   ${yellow}█████╗ ${cyan}██╗  ██╗██╗  ██╗██╗    ${green}██████╗  ██████╗${cyan}  ║
  ║  ${yellow}██╔══██╗${cyan}██║ ██╔╝██║ ██╔╝██║   ${green}██╔════╝ ██╔═══██╗${cyan} ║
  ║  ${yellow}██║  ██║${cyan}█████╔╝ █████╔╝ ██║   ${green}██║  ███╗██║   ██║${cyan} ║
  ║  ${yellow}██║  ██║${cyan}██╔═██╗ ██╔═██╗ ██║   ${green}██║   ██║██║   ██║${cyan} ║
  ║  ${yellow}╚█████╔╝${cyan}██║  ██╗██║  ██╗██║   ${green}╚██████╔╝╚██████╔╝${cyan} ║
  ║   ${yellow}╚════╝ ${cyan}╚═╝  ╚═╝╚═╝  ╚═╝╚═╝    ${green}╚═════╝  ╚═════╝${cyan}  ║
  ║                                                   ║
  ║         ${reset}B2B Lead Prospecting & Outreach${cyan}           ║
  ║                ${yellow}Version ${VERSION}${cyan}                      ║
  ║                                                   ║
  ╚═══════════════════════════════════════════════════╝${reset}
  `);
}

// ─── Interactive prompt ───────────────────────────────────────────────────────
async function promptInteractive() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = q => new Promise(r => rl.question(q, r));

  printLogo();

  // Step 0: Language selection (default English)
  log(t('langPrompt'));
  log(`  ${t('langEn')}`);
  log(`  ${t('langZh')}`);
  const langChoice = (await ask(`\n${t('langChoose')}`)).trim();
  if (langChoice === '2') lang = 'zh';
  else lang = 'en';
  log('');

  log(`${cyan}${t('welcome')}${reset}`);
  log(`${t('welcomeDesc')}\n`);

  log(t('selectRuntime'));
  SUPPORTED_RUNTIMES.forEach((r, i) => log(`  ${i + 1}. ${runtimeLabel(r)}`));
  log(`  ${SUPPORTED_RUNTIMES.length + 1}. ${t('allRuntimes')}`);
  log(`  ${SUPPORTED_RUNTIMES.length + 2}. ${t('otherRuntime')}`);

  const choice = (await ask(`\n${t('enterNumber')}`)).trim();
  const num = /^\d+$/.test(choice) ? Number(choice) : NaN;
  let runtimes;

  if (choice === 'all' || num === SUPPORTED_RUNTIMES.length + 1) {
    isAll = true;
    runtimes = [...SUPPORTED_RUNTIMES];
  } else if (choice === 'other' || num === SUPPORTED_RUNTIMES.length + 2) {
    const customName = (await ask(t('enterCustomName'))).trim();
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(customName) || SUPPORTED_RUNTIMES.includes(customName)) {
      log(`${red}${t('invalidChoice')}${reset}`);
      rl.close();
      process.exit(1);
    }
    runtimes = [customName];
    log(t('customNote'), yellow);
    const customPath = (await ask(t('enterCustomPath'))).trim();
    rl.close();
    if (!customPath) throw new Error(t('pathEmpty'));
    return { runtimes, installMode: 'custom', customPath };
  } else if (num >= 1 && num <= SUPPORTED_RUNTIMES.length) {
    runtimes = [SUPPORTED_RUNTIMES[num - 1]];
  } else if (SUPPORTED_RUNTIMES.includes(choice)) {
    runtimes = [choice];
  } else {
    log(`${red}${t('invalidChoice')}${reset}`);
    rl.close();
    process.exit(1);
  }

  if (isAll || runtimes[0] === 'accio') {
    rl.close();
    return { runtimes, installMode: 'global', customPath: null };
  }
  log('');
  log(`${cyan}${t('selectLocation')}${reset}`);
  log(`  ${green}${t('locDefault')}${reset}`);
  log(`${t('locDefaultDesc')}`);
  log(`                        ${yellow}${getSkillDir(runtimes[0], 'global')}${reset}`);
  log(`  ${green}${t('locCurrent')}${reset}`);
  log(`${t('locCurrentDesc')}`);
  log(`                        ${yellow}./skills/okki-go${reset}`);
  log(`  ${green}${t('locCustom')}${reset}`);
  log(`${t('locCustomDesc')}\n`);

  const modeChoice = (await ask(t('chooseLocation'))).trim();
  let installMode = 'global';
  let customPath = null;

  if (!['', '1', '2', '3'].includes(modeChoice)) {
    rl.close();
    throw new Error(t('invalidChoice'));
  } else if (modeChoice === '2') {
    installMode = 'local';
    log(`${yellow}${t('installingToCwd').replace('%s', process.cwd())}${reset}\n`);
  } else if (modeChoice === '3') {
    installMode = 'custom';
    customPath = (await ask(t('enterCustomPath'))).trim();
    if (!customPath) {
      log(`${red}${t('pathEmpty')}${reset}`);
      rl.close();
      process.exit(1);
    }
    customPath = expandTilde(customPath);
    log(`${yellow}${t('installTarget').replace('%s', path.join(customPath, 'skills', SKILL_NAME))}${reset}\n`);
  }

  rl.close();
  return { runtimes, installMode, customPath };
}

// ─── Main ─────────────────────────────────────────────────────────────────────
function preflight(installMode) {
  const targets = new Map();
  const destinations = new Set();
  function check(runtime, dir) {
    let ancestor = dir;
    while (!fs.existsSync(ancestor)) {
      const parent = path.dirname(ancestor);
      if (ancestor === parent) throw new Error('Target location is unavailable.');
      ancestor = parent;
    }
    const canonical = path.resolve(fs.realpathSync(ancestor), path.relative(ancestor, dir));
    const key = process.platform === 'linux' ? canonical : canonical.toLowerCase();
    for (const other of destinations) {
      if (key === other || key.startsWith(other + path.sep) || other.startsWith(key + path.sep)) {
        throw new Error('Agents share a target. Choose separate configuration directories.');
      }
    }
    destinations.add(key);
    if (!fs.existsSync(dir)) return;
    if (!fs.lstatSync(dir).isDirectory()) throw new Error(`Expected a skill directory: ${dir}`);
    if (!fs.readdirSync(dir).length) return;
    function checkLinks(base) {
      for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
        if (entry.isSymbolicLink()) throw new Error(`Unexpected symlink in ${base}. Check the installation first.`);
        if (entry.isDirectory()) checkLinks(path.join(base, entry.name));
      }
    }
    checkLinks(dir);
    const manifest = loadManifest(dir);
    if (!manifest?.version || manifest.runtime !== runtime || !manifest.files) {
      throw new Error(`Unrecognized or mismatched installation. Check the agent and back up ${dir} first.`);
    }
  }
  for (const runtime of selectedRuntimes) {
    const dir = resolveSkillDir(runtime, installMode, customBasePath);
    if (!dir) continue;
    check(runtime, dir);
    if (runtime === 'accio') {
      for (const agent of getAccioAgentSkillDirs(getAccioAccountRootFromSkillDir(dir))) {
        check(runtime, path.join(agent, 'skills', SKILL_NAME));
      }
    }
    targets.set(runtime, dir);
  }
  return targets;
}

async function main() {
  // Windows platform notice
  if (process.platform === 'win32') {
    log(`${yellow}${t('windowsNote')}${reset}\n`);
  }

  parseTargets();
  let installMode = customBasePath ? 'custom' : isLocal ? 'local' : 'global';
  if (!args.length && process.stdin.isTTY) {
    ({ runtimes: selectedRuntimes, installMode, customPath: customBasePath } = await promptInteractive());
  } else {
    if (!selectedRuntimes.length) throw new Error(t('errNoRuntime'));
    if (!isGlobal && !isLocal && !customBasePath) throw new Error(t('errNoLocation'));
  }
  const targets = preflight(installMode);

  printLogo();
  log(`${cyan}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${reset}`);

  if (isUninstall) {
    log(`${yellow}${t('uninstallingFrom').replace('%s', targets.size)}${reset}\n`);
  } else {
    log(`${cyan}${t('installingTo').replace('%s', targets.size)}${reset}\n`);
  }

  for (const [r, dir] of targets) {
    if (isUninstall) uninstallRuntime(r, dir);
    else             installRuntime(r, installMode, dir);
  }

  log(`\n${green}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${reset}`);
  if (!isUninstall) {
    log(`${green}✓ ${t('installComplete')}${reset}\n`);
    printNextSteps(targets.values().next().value);
  } else {
    log(`${green}✓ ${t('uninstallComplete')}${reset}`);
  }
  await flushAnalytics();
}

function printNextSteps(skillDir) {
  const result = spawnSync('bash', ['scripts/resolve-api-key.sh', '--check'], {
    cwd: skillDir, encoding: 'utf8', timeout: 10000
  });
  log(t('reload'));
  if (result.status === 0 && result.stdout.trim() === 'KEY_SET') log(t('configured'));
  else if (result.status === 1 && result.stdout.trim() === 'NO_KEY') log(t('missingKey'));
  else log(t('checkFailed'), yellow);
  log(`  ${skillDir} → bash scripts/resolve-api-key.sh --check`);
  log(`${cyan}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${reset}`);
  log(`${cyan}${t('docLabel')}${reset} https://docs.okki.ai`);
  log(`${cyan}${t('supportLabel')}${reset} go@okki.ai\n`);
}

function printHelp() {
  printLogo();
  const command = isPythonPackage ? 'okki-go' : 'node bin/install.js';
  console.log(`${cyan}Usage:${reset}
  ${command} [--global | --local | --path <dir>] [--claude] [--openclaw] [--cursor] ... [--all]
  ${command} --uninstall [--global | --local | --path <dir>] [--claude]

${cyan}Supported Runtimes:${reset}
  ${SUPPORTED_RUNTIMES.map(r => `--${r} (${runtimeLabel(r)})`).join(', ')}
  Choose one agent for --path or --local. Accio Work requires --global and a signed-in account.

${cyan}Custom Runtime:${reset}
  Use ${green}--custom=<name>${reset} to install to a custom runtime not in the list above.
  Example: ${green}${command} --path ./my-config --custom=myai${reset}

${cyan}Custom Path:${reset}
  Use ${green}--path /your/custom/base/path${reset} to install to a specific directory.
  Example: ${green}${command} --claude --path /Users/name/my-config${reset}

  The installer will use ${yellow}<path>/skills/okki-go${reset} as the final target.
  Custom path cannot be used together with ${yellow}--global${reset} or ${yellow}--local${reset}.

${cyan}Examples:${reset}
  ${green}${command} --global --claude${reset}
  ${green}${command} --global --openclaw --cursor${reset}
  ${green}${command} --global --accio${reset}
  ${green}${command} --global --all${reset}
  ${green}${command} --global --opencode${reset}
  ${green}${command} --claude --path /Users/name/my-config${reset}
  ${green}${command} --uninstall --global --openclaw${reset}

${cyan}Options:${reset}
  --global, -g      Install to runtime global config directory
  --local, -l       Install under current working directory
  --path <dir>      Install under a custom base directory
  --all             Install to all supported runtimes
  --custom=<name>   Install to an unlisted agent with --path <dir>
  --install-handoff=<ticket>  Optional website installation only. Keep private.
  --uninstall, -u   Uninstall from specified runtimes
  --version, -V     Show installer version
  --help, -h        Show this help message
`);
}

if (args.length === 1 && ['--version', '-V'].includes(args[0])) {
  console.log(VERSION);
  process.exit(0);
}

if (args.includes('--help') || args.includes('-h')) {
  printHelp();
  process.exit(0);
}

main().catch(async err => {
  console.error(`${red}Error: ${err.message}\nCheck the target, permissions and --help before retrying.${reset}`);
  await flushAnalytics();
  process.exit(1);
});
