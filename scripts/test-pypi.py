"""Exercise a built wheel using a temporary home and no npm, npx or live API."""

import argparse
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
import tempfile
import threading
import venv
import zipfile


ROOT = Path(__file__).resolve().parents[1]
VERSION = json.loads((ROOT / "package.json").read_text())["version"]


class SearchStub(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        self.server.verified = (
            self.path == '/api/v1/companies/search-advanced'
            and self.headers.get('Authorization') == 'ApiKey sk-local-test'
            and self.headers.get('X-Okki-Skill-Version') == VERSION
            and 'X-Okki-Install-Handoff' not in self.headers
            and 'X-Okki-Source-Type' not in self.headers
        )
        self.send_response(200 if self.server.verified else 400)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(b'{"total":0,"list":[]}')


def check_wheel(wheel):
    with zipfile.ZipFile(wheel) as archive:
        expected = set()
        for path in [ROOT / "python/okki_go/__init__.py", ROOT / "bin/install.js", *(ROOT / "skill").rglob("*")]:
            if path.is_file() and not path.name.startswith("."):
                relative = path.relative_to(ROOT).as_posix()
                expected.add(relative)
                name = relative.removeprefix("python/") if relative.startswith("python/") else "okki_go/" + relative
                if archive.read(name) != path.read_bytes():
                    raise RuntimeError(f"Packaged file differs from source: {name}")
        files = {name.removeprefix("okki_go/") for name in archive.namelist()
                 if not name.startswith(f"okki_go-{VERSION}.dist-info/")}
        if files != (expected - {"python/okki_go/__init__.py"}) | {"__init__.py"}:
            raise RuntimeError("Unexpected wheel contents")
    with tarfile.open(wheel.with_name(f"okki_go-{VERSION}.tar.gz")) as archive:
        expected.update({"package.json", "PYPI.md", "pyproject.toml", ".gitignore", "PKG-INFO"})
        members = {entry.name.removeprefix(f"okki_go-{VERSION}/"): entry for entry in archive}
        if set(members) != expected:
            raise RuntimeError(f"Unexpected source archive contents: {set(members) ^ expected}")
        for name, entry in members.items():
            if not entry.isfile() or (name != "PKG-INFO" and archive.extractfile(entry).read() != (ROOT / name).read_bytes()):
                raise RuntimeError(f"Invalid source archive file: {name}")


def exercise(wheel, home, with_node, previous):
    tools = home / "tools"
    tools.mkdir()
    for tool in ("bash", "dirname"):
        (tools / tool).symlink_to(shutil.which(tool))
    env = {
        "HOME": str(home), "PATH": str(tools), "XDG_CONFIG_HOME": str(home / "config"),
        "OKKIGO_ANALYTICS_DISABLED": "1", "OKKIGO_BASE_URL": "http://127.0.0.1:1",
        "OKKIGO_API_KEY": "sk-local-test", "LANG": "en_US.UTF-8",
    }

    def run(*args, expected=0, read_stderr=False, stdin=''):
        result = subprocess.run(args, env=env, cwd=home, input=stdin,
                                capture_output=True, text=True, timeout=60)
        if result.returncode != expected:
            raise RuntimeError(f"{Path(args[0]).name} returned {result.returncode}: {result.stderr} {result.stdout}")
        return (result.stderr if read_stderr else result.stdout).strip()

    if with_node:
        # Test the optional extra separately so normal release checks stay offline.
        (tools / "realpath").symlink_to(shutil.which("realpath"))
        uvx = shutil.which("uvx") or Path(sys.executable).with_name("uvx")
        uv = Path(uvx).with_name("uv")
        env["UV_CACHE_DIR"] = subprocess.check_output([uv, "cache", "dir"], text=True).strip()
        cmd = [uvx, "--offline", "--python", sys.executable, "--from", f"{wheel}[node]", "okki-go"]
    else:
        venv.create(home / "venv", with_pip=True)
        python = home / "venv/bin/python"
        run(python, "-m", "pip", "install", "--no-index", "--no-deps", wheel)
        cmd = [python.with_name("okki-go")]
        assert 'Node.js' in run(*cmd, '--help')
        run(*cmd, "--global", "--codex", expected=127)
        if (home / ".codex").exists():
            raise RuntimeError("Missing Node.js must fail before installation")
        node_path = shutil.which("node")
        if not node_path:
            raise RuntimeError("The default release test requires Node.js LTS on PATH")
        (tools / "node").symlink_to(node_path)

    if run(*cmd, "--version") != VERSION or "okki-go --global" not in run(*cmd, "--help"):
        raise RuntimeError("Wrong CLI version or usage")
    target = home / "agent with spaces"
    skill = target / "skills/okki-go"
    flags = ["--path", target, "--codex"]
    if previous:
        if with_node:
            old = [*cmd[:-2], f"{previous}[node]", "okki-go"]
        else:
            venv.create(home / "old", with_pip=True)
            old = [home / "old/bin/okki-go"]
            run(home / "old/bin/python", "-m", "pip", "install", "--no-index", "--no-deps", previous)
        run(*old, *flags)
        before = json.loads((skill / ".okki-go-manifest.json").read_text())
        assert before['version'] == '1.4.0'
        del env['OKKIGO_API_KEY']
        old_node = skill / ".runtime/node" if with_node else "node"
        run(old_node, skill / 'scripts/okki-auth.js', 'login', '--with-api-key', stdin='sk-local-test\n')
        config = home / 'config/okki-go'
        saved = {p: (config / p).read_bytes() for p in ('credentials.json', 'auth-source.json', 'install-id')}
        (skill / 'SKILL.md').write_text('user edit')
    run(*cmd, *flags)
    manifest = json.loads((skill / ".okki-go-manifest.json").read_text())
    if manifest["version"] != VERSION or manifest["sourcePackage"] != "okki-go":
        raise RuntimeError("Unexpected installation metadata")
    if previous:
        assert before['installId'] == manifest['installId']
        assert (skill / '.okki-go-patches/SKILL.md').read_text() == 'user edit'
        assert all((config / p).read_bytes() == data for p, data in saved.items())
    if (skill / ".runtime/node").is_file() != with_node:
        raise RuntimeError("Only the optional runtime should install a local node executable")
    if run("bash", skill / "scripts/resolve-api-key.sh", "--check") != "KEY_SET":
        raise RuntimeError("Installed credential resolver failed")
    node = skill / ".runtime/node" if with_node else "node"
    payload = run(node, skill / "scripts/search-companies.js", "--json",
                  '{"productKeywords":["玻璃"]}', "--print-payload", read_stderr=True)
    if json.loads(payload)["payload"]["productKeywords"] != ["玻璃"]:
        raise RuntimeError("Installed search wrapper failed")
    with HTTPServer(('127.0.0.1', 0), SearchStub) as server:
        env['OKKIGO_BASE_URL'] = f'http://127.0.0.1:{server.server_port}'
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            run(node, skill / 'scripts/search-companies.js', '--json',
                '{"productKeywords":["玻璃"],"size":1}', '--compact')
            assert server.verified
        finally:
            server.shutdown()
            thread.join()
            env['OKKIGO_BASE_URL'] = 'http://127.0.0.1:1'
    run(*cmd, *flags)
    updated = json.loads((skill / ".okki-go-manifest.json").read_text())
    if updated["installId"] != manifest["installId"]:
        raise RuntimeError("Update changed the installation ID")
    run(*cmd, *flags, "--uninstall")
    if skill.exists():
        raise RuntimeError("Uninstall left a skill directory")
    if previous:
        assert next(skill.parent.glob('.okki-go-patches-*/SKILL.md')).read_text() == 'user edit'
        assert all((config / p).read_bytes() == data for p, data in saved.items())
        print('Passed 1.4.0 wheel upgrade, credentials, installation ID and patch backup after uninstall.')
        if not with_node:
            # Exercise the archived Node installer with the old wrapper's metadata only.
            with zipfile.ZipFile(previous) as archive:
                archive.extractall(home / 'legacy')
            env.update(OKKIGO_SOURCE_PACKAGE='@okki-global/okki-go-taroball',
                       OKKIGO_CHANNEL_CODE='taroball', OKKIGO_CAMPAIGN_ID='op_taroball_default')
            run('node', home / 'legacy/okki_go/bin/install.js', *flags)
            for name in ('OKKIGO_SOURCE_PACKAGE', 'OKKIGO_CHANNEL_CODE', 'OKKIGO_CAMPAIGN_ID'):
                del env[name]
            attribution = skill / 'scripts/lib/runtime-attribution.js'
            assert json.loads(run('node', attribution))['X-Okki-Source-Type'] == 'npm_wrapper'
            run(*cmd, *flags)
            migrated = json.loads((skill / '.okki-go-manifest.json').read_text())
            assert migrated['sourcePackage'] == 'okki-go' and migrated['channelCode'] == 'organic'
            assert migrated['installId'] == before['installId']
            assert 'X-Okki-Source-Type' not in json.loads(run('node', attribution))
            assert all((config / p).read_bytes() == data for p, data in saved.items())
            run(*cmd, *flags, '--uninstall')
            print('Passed archived Node installer with simulated npm metadata to organic PyPI upgrade.')
    env.update(OKKIGO_CHANNEL_CODE='taroball', OKKIGO_CAMPAIGN_ID='op_taroball_default')
    run(*cmd, '--global', '--codex', '--opencode', '--install-handoff=ih_' + 'a' * 43)
    for base in (home / '.codex', home / 'config/opencode'):
        installed = base / 'skills/okki-go'
        local = installed / '.runtime/node'
        assert local.is_file() == with_node
        headers = json.loads(run(local if with_node else 'node', installed / 'scripts/lib/runtime-attribution.js'))
        assert headers['X-Okki-Source-Type'] == 'pypi_wrapper'
        assert headers['X-Okki-Channel-Code'] == 'taroball'
        assert headers['X-Okki-Campaign-Id'] == 'op_taroball_default'
        assert 'X-Okki-Install-Handoff' not in headers
    assert len(list((home / 'config/okki-go/registration-handoffs').iterdir())) == 2
    assert not (home / '.claude').exists()
    run(*cmd, '--global', '--codex', '--opencode', '--uninstall')
    assert not list((home / 'config/okki-go/registration-handoffs').iterdir())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("wheel", type=Path)
    parser.add_argument('--previous', type=Path, help='Test upgrading an archived 1.4.0 wheel')
    parser.add_argument("--with-node", action="store_true", help="Use the optional runtime from uv's cache")
    args = parser.parse_args()
    check_wheel(args.wheel)
    with tempfile.TemporaryDirectory(prefix="okki-go-pypi-") as directory:
        exercise(args.wheel.resolve(), Path(directory), args.with_node, args.previous and args.previous.resolve())
    print("Passed archive contents, CLI, install, credentials, mock search, update and uninstall.")
