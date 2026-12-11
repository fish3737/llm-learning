#!/bin/zsh
set -eu
cd -- "${0:A:h}"

site_url='http://localhost:4173'
course_url="$site_url/courses/transformer#heads"
course_ready() {
  /usr/bin/curl --noproxy localhost --fail --silent --max-time 2 \
    --output /dev/null "$site_url/api/courses/transformer"
}

if ! course_ready; then
  for node_bin in "${commands[node]:-}" /opt/homebrew/bin/node /usr/local/bin/node \
    "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node"; do
    if [[ -x "$node_bin" ]] && "$node_bin" -e \
      'if (parseInt(process.versions.node) < 24) process.exit(1); require("rollup")' 2>/dev/null; then
      break
    fi
    node_bin=''
  done
  if [[ -z "$node_bin" ]]; then
    print -u2 '未找到能运行课程的 Node.js 24 或更高版本。请按项目 README 中的「在本机运行」安装依赖。'
    exit 1
  fi

  log_file="$HOME/Library/Logs/llm-learning.log"
  "$node_bin" --input-type=module - "$log_file" <<'JS'
import { spawn } from 'node:child_process';
import { openSync } from 'node:fs';

const log = openSync(process.argv[2], 'w');
const server = spawn(process.execPath, ['server/index.mjs', '--dev'], {
  detached: true,
  env: { ...process.env, HOST: '127.0.0.1', PORT: '4173' },
  stdio: ['ignore', log, log],
});
server.unref();
JS
  for attempt in {1..40}; do
    if course_ready; then break; fi
    sleep 0.25
  done
  if ! course_ready; then
    print -u2 "课程未能启动，详情见 $log_file"
    exit 1
  fi
fi

/usr/bin/open -a 'Google Chrome' "$course_url"
