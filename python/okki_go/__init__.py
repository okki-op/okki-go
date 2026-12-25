"""Launch the bundled OKKI Go installer without a package registry lookup."""

import os
import shutil
import subprocess
import sys
from importlib.metadata import version
from pathlib import Path


def main() -> int:
    args = sys.argv[1:]
    if args in (["--version"], ["-V"]):
        print(version("okki-go"))
        return 0

    installer = Path(__file__).resolve().parent / "bin" / "install.js"
    env = os.environ.copy()
    env["OKKIGO_SOURCE_PACKAGE"] = "okki-go"
    env.pop("OKKIGO_COPY_NODE", None)
    node = shutil.which("node")
    if not node:
        try:
            from nodejs_wheel import node as run_node
        except ImportError:
            help_only = args in (["--help"], ["-h"])
            if help_only:
                print("Usage: okki-go --global --codex (or run okki-go interactively)")
            print(
                "Node.js was not found. Install Node.js LTS or, on supported platforms, "
                "use python -m pip install --upgrade 'okki-go[node]' or "
                "uvx --from 'okki-go[node]' okki-go --global --codex. "
                "Keep your original agent and location flags. Bash is needed for shell scripts. "
                "Run okki-go --help with Node.js for all agents. npm is not required.",
                file=sys.stdout if help_only else sys.stderr,
            )
            return 0 if help_only else 127
        # uvx environments are temporary. Keep the executable with the installed skill.
        env["OKKIGO_COPY_NODE"] = "1"
        return run_node([str(installer), *args], env=env)

    return subprocess.run([node, str(installer), *args], env=env).returncode
