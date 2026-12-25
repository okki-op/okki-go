#!/usr/bin/env bash
# Build and test by default. Only --publish with an explicit destination uploads.
set +x  # Never trace token assignments, even with bash -x.
set -euo pipefail

usage() {
  echo 'Usage: bash scripts/publish-pypi.sh [--dry-run | --publish testpypi | --publish pypi]'
}

upload_url=''
if [[ $# == 0 || ( $# == 1 && $1 == --dry-run ) ]]; then
  :
elif [[ $# == 1 && ( $1 == --help || $1 == -h ) ]]; then
  usage
  exit 0
elif [[ $# == 2 && $1 == --publish && $2 == testpypi ]]; then
  upload_url='https://test.pypi.org/legacy/'
elif [[ $# == 2 && $1 == --publish && $2 == pypi ]]; then
  upload_url='https://upload.pypi.org/legacy/'
else
  usage >&2
  exit 2
fi

upload_token=''
if [[ -n $upload_url ]]; then
  if [[ $2 == pypi ]]; then
    upload_token=${PYPI_KEY:-}
    # Non-interactive Bash may not inherit zsh exports. Never source the user's shell profile.
    if [[ -z $upload_token && -n ${HOME:-} && -f $HOME/.zshrc && -r $HOME/.zshrc ]]; then
      value='[[:alnum:]_.=-]+'
      assignment="^[[:space:]]*(export[[:space:]]+)?PYPI_KEY=($value|\"$value\"|'$value')[[:space:]]*(#.*)?$"
      while IFS= read -r line || [[ -n $line ]]; do
        if [[ $line =~ $assignment ]]; then
          upload_token=${BASH_REMATCH[2]//[\"\']/}
        fi
      done < "$HOME/.zshrc"
      unset line
    fi
    key_name=PYPI_KEY
  else
    upload_token=${TESTPYPI_KEY:-}
    key_name=TESTPYPI_KEY
  fi
  if [[ -z $upload_token ]]; then
    echo "Missing $key_name for $2. No upload." >&2
    exit 1
  fi
fi

# Only the final Twine upload needs a credential.
unset PYPI_KEY TESTPYPI_KEY TWINE_PASSWORD
cd "$(dirname "$0")/.."
python=python3
if [[ -x .venv/bin/python ]]; then python=.venv/bin/python; fi
version=$("$python" -c 'import json; print(json.load(open("package.json"))["version"])')
mkdir -p dist
stage=$(mktemp -d dist/.pypi-XXXXXX)
trap 'rm -rf "$stage"' EXIT
wheel="okki_go-${version}-py3-none-any.whl"
sdist="okki_go-${version}.tar.gz"

"$python" -m build --no-isolation --outdir "$stage"
"$python" -m twine check --strict "$stage/$wheel" "$stage/$sdist"
"$python" scripts/test-pypi.py "$stage/$wheel"
cp "$stage/$wheel" "$stage/$sdist" dist/

if [[ -z $upload_url ]]; then
  echo "Verified dist/$wheel and dist/$sdist. No upload."
  exit 0
fi

"$python" - "$2" "$version" <<'PY'
import sys
import urllib.error
import urllib.request

host = 'test.pypi.org' if sys.argv[1] == 'testpypi' else 'pypi.org'
try:
    with urllib.request.urlopen(f'https://{host}/pypi/okki-go/{sys.argv[2]}/json', timeout=15):
        raise SystemExit('Version already exists. No upload.')
except urllib.error.HTTPError as exc:
    if exc.code != 404:
        raise
PY
echo "Publishing okki-go $version to $upload_url"
TWINE_PASSWORD="$upload_token" "$python" -m twine upload --non-interactive \
  --repository-url "$upload_url" --username __token__ \
  "$stage/$wheel" "$stage/$sdist"
