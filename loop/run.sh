#!/usr/bin/env bash
# Usage: run.sh [--repo DIR] PROMPT_FILE [codex|claude] [MAX_RUNS]
# MAX_RUNS defaults to 0 (unlimited). Relative paths start at the caller's directory.
set -euo pipefail
script_path=$(cd "$(dirname "$0")" && pwd)/$(basename "$0")

usage() {
  echo "Usage: $0 [--repo DIR] PROMPT_FILE [codex|claude] [MAX_RUNS]" >&2
  exit 2
}

repo_dir=.
if [[ ${1:-} == --repo ]]; then
  [[ -n ${2:-} ]] || usage
  repo_dir=$2
  shift 2
fi
[[ $# -ge 1 && $# -le 3 ]] || usage
prompt_file=$1
agent=${2-codex}
max_runs=${3-0}
[[ $agent == codex || $agent == claude ]] || usage
[[ $max_runs =~ ^(0|[1-9][0-9]*)$ ]] || usage
if [[ ! -f $prompt_file || ! -r $prompt_file ]]; then
  printf 'Cannot read prompt file: %s\n' "$prompt_file" >&2
  exit 2
fi
prompt=$(cat < "$prompt_file")
[[ $prompt =~ [^[:space:]] ]] || { echo "Prompt file is empty." >&2; exit 2; }

repo=$(git -C "$repo_dir" rev-parse --show-toplevel)
cd "$repo"
stop_file="$(git rev-parse --absolute-git-dir)/STOP_LOOP"
printf 'Repository: %s\nTo stop after the current run: touch %q\n' "$repo" "$stop_file"

sandbox_settings="$(cd "$(dirname "$script_path")" && pwd)/claude-sandbox-settings.json"
run_agent() {
  case "$agent" in
    codex)
      codex --no-daemon exec --ephemeral --sandbox workspace-write \
        --model "${CODEX_LOOP_MODEL:-gpt-6.3-astra}" -c 'model_reasoning_effort="high"' \
        --disable memories --enable skip_host_skill_discovery \
        --disable skill_search --disable plugins \
        -c skills.include_instructions=false -c skills.bundled.enabled=false \
        -c cloud.skills.enabled=false -c project_doc_max_bytes=0 -
      ;;
    claude)
      CLAUDE_CODE_DISABLE_AUTO_MEMORY=1 claude -p --safe-mode \
        --model "${CLAUDE_LOOP_MODEL:-claude-opus-5-6}" --effort high \
        --disable-slash-commands --disallowedTools Skill --allowedTools Bash --settings "$sandbox_settings" \
        --strict-mcp-config --no-session-persistence --permission-mode acceptEdits
      ;;
  esac
}

run=${START_RUN:-0} # Iterations already done; MAX_RUNS is the overall total.
while true; do
  if [[ -f $stop_file ]]; then
    rm -- "$stop_file"
    echo "Stop requested."
    break
  fi
  if [[ $max_runs != 0 && $run == "$max_runs" ]]; then
    break
  fi
  run=$((run + 1))
  printf '\nRun %d (%s)\n' "$run" "$agent"
  run_agent <<EOF
Do not use skills or saved memory, including reading their files directly.
Leave Git staging and commits to the calling script.

$prompt
EOF
  git add --all
  git commit --allow-empty -m "Loop iteration $run ($agent)"
done
