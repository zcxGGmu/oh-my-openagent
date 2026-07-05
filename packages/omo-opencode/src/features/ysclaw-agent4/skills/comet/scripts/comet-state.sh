#!/bin/bash
# Comet State — unified interface for .comet.yaml state management
# Usage: comet-state.sh <subcommand> <change-name> [args...]
#
# Subcommands:
#   init <change-name> <workflow>  — Initialize .comet.yaml with workflow defaults
#   get <change-name> <field>       — Read a field value from .comet.yaml
#   set <change-name> <field> <val> — Update a field value
#   transition <change-name> <event> — Apply a validated state transition
#   check <change-name> <phase>    — Verify entry requirements for a phase
#   scale <change-name>             — Assess and set verification mode based on metrics
#   canonicalize-blueprint <change-name> [source-path] [--force]
#                                      — Copy Agent3 blueprint into the change-scoped canonical path
#
# Workflows: full, hotfix, tweak
# Phases for check: open, design, build, verify, review, archive

set -euo pipefail

# --- Color output helpers ---

red() { echo -e "\033[31m$1\033[0m" >&2; }
green() { echo -e "\033[32m$1\033[0m" >&2; }
yellow() { echo -e "\033[33m$1\033[0m" >&2; }

# --- Script location ---

# shellcheck disable=SC2034
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# --- Input validation ---

validate_change_name() {
  local name="$1"
  # Reject empty names
  if [ -z "$name" ]; then
    red "ERROR: Change name cannot be empty" >&2
    exit 1
  fi
  # Only allow alphanumeric, hyphens, and underscores
  if [[ ! "$name" =~ ^[a-zA-Z0-9_-]+$ ]]; then
    red "ERROR: Invalid change name: '$name'" >&2
    red "Valid characters: a-z, A-Z, 0-9, -, _" >&2
    exit 1
  fi
  # Reject path traversal attempts
  if [[ "$name" =~ \.\. ]]; then
    red "ERROR: Change name cannot contain '..' (path traversal not allowed)" >&2
    exit 1
  fi
}

validate_enum() {
  local value="$1"
  shift
  local valid_values=("$@")

  for valid in "${valid_values[@]}"; do
    if [ "$value" = "$valid" ]; then
      return 0
    fi
  done

  red "ERROR: Invalid value: '$value'" >&2
  red "Valid values: ${valid_values[*]}" >&2
  exit 1
}

# --- Helper functions ---

yaml_field() {
  local field="$1"
  local yaml_file="$2"
  if [ -f "$yaml_file" ]; then
    local value
    value=$(grep "^${field}:" "$yaml_file" 2>/dev/null | sed "s/^${field}: *//" || true)
    value=$(strip_inline_comment "$value")
    strip_wrapping_quotes "$value"
  fi
}

strip_inline_comment() {
  local value="$1"
  printf '%s\n' "$value" | awk -v squote="'" '
    {
      out = ""
      quote = ""
      for (i = 1; i <= length($0); i++) {
        c = substr($0, i, 1)
        if (quote == "") {
          if (c == "\"" || c == squote) {
            quote = c
          } else if (c == "#" && (i == 1 || substr($0, i - 1, 1) ~ /[[:space:]]/)) {
            sub(/[[:space:]]+$/, "", out)
            print out
            next
          }
        } else if (c == quote) {
          quote = ""
        }
        out = out c
      }
      print out
    }
  '
}

strip_wrapping_quotes() {
  local value="$1"
  case "$value" in
    \"*\")
      printf '%s\n' "${value:1:${#value}-2}"
      ;;
    \'*\')
      printf '%s\n' "${value:1:${#value}-2}"
      ;;
    *)
      printf '%s\n' "$value"
      ;;
  esac
}

replace_yaml_field() {
  local yaml_file="$1"
  local field="$2"
  local value="$3"
  local tmp_file

  tmp_file=$(mktemp)
  awk -v field="$field" -v value="$value" '
    index($0, field ":") == 1 { print field ": " value; next }
    { print }
  ' "$yaml_file" > "$tmp_file"
  mv "$tmp_file" "$yaml_file"
}

file_nonempty() {
  [ -f "$1" ] && [ -s "$1" ]
}

change_dir_for() {
  local change_name="$1"
  if [ -d "openspec/changes/$change_name" ]; then
    echo "openspec/changes/$change_name"
  elif [ -d "openspec/changes/archive/$change_name" ]; then
    echo "openspec/changes/archive/$change_name"
  else
    echo "openspec/changes/$change_name"
  fi
}

yaml_file_for() {
  local change_name="$1"
  local change_dir
  change_dir=$(change_dir_for "$change_name")
  echo "$change_dir/.comet.yaml"
}

path_has_parent_segment() {
  local value="$1"
  case "/$value/" in
    */../*|*/..)
      return 0
      ;;
    *)
      return 1
      ;;
  esac
}

path_is_absolute() {
  local value="$1"
  case "$value" in
    /*|~*|[A-Za-z]:*|\\\\*)
      return 0
      ;;
    *)
      return 1
      ;;
  esac
}

path_has_symlink_component() {
  local value="$1"
  local current=""
  local part

  IFS='/' read -r -a parts <<< "$value"
  for part in "${parts[@]}"; do
    [ -z "$part" ] && continue
    if [ -z "$current" ]; then
      current="$part"
    else
      current="$current/$part"
    fi
    if [ -L "$current" ]; then
      return 0
    fi
  done

  return 1
}

agent4_tools_path() {
  if [ -n "${YSCLAW_AGENT4_TOOLS:-}" ]; then
    printf '%s\n' "$YSCLAW_AGENT4_TOOLS"
    return 0
  fi

  if [ -f "tools/ysclaw-agent4-tools.js" ]; then
    printf '%s\n' "tools/ysclaw-agent4-tools.js"
    return 0
  fi

  local bundled_tools
  bundled_tools="$(cd "$SCRIPT_DIR/../../.." && pwd)/tools/ysclaw-agent4-tools.js"
  if [ -f "$bundled_tools" ]; then
    printf '%s\n' "$bundled_tools"
    return 0
  fi

  red "ERROR: Cannot locate ysclaw-agent4-tools.js" >&2
  red "Set YSCLAW_AGENT4_TOOLS to the tool path, or run from a repository containing tools/ysclaw-agent4-tools.js." >&2
  exit 1
}

validate_root_cause_blueprint_file() {
  local file="$1"
  local tool_path
  tool_path=$(agent4_tools_path)
  if ! node "$tool_path" validate root-cause-blueprint "$file" >/dev/null; then
    red "ERROR: RootCauseBlueprint schema validation failed: $file" >&2
    exit 1
  fi
}

validate_managed_path() {
  local change_name="$1"
  local field="$2"
  local value="$3"
  local allowed_prefix=""
  local expected_path=""

  if [ -z "$value" ] || [ "$value" = "null" ]; then
    return 0
  fi

  case "$field" in
    design_doc)
      allowed_prefix="docs/superpowers/specs/"
      ;;
    plan)
      allowed_prefix="docs/superpowers/plans/"
      ;;
    verification_report)
      expected_path=".yuan-sheng/$change_name/reports/test-report.md"
      ;;
    development_summary)
      expected_path=".yuan-sheng/$change_name/reports/development-summary.md"
      ;;
    agent5_patch)
      expected_path=".yuan-sheng/$change_name/agent5/patch.diff"
      ;;
    agent5_package)
      expected_path=".yuan-sheng/$change_name/agent5/verified-patch-package.json"
      ;;
    root_cause_blueprint)
      expected_path=".yuan-sheng/$change_name/agent3/root-cause-blueprint.json"
      ;;
    review_report)
      expected_path=".yuan-sheng/$change_name/reviews/opencode-patch-review.md"
      ;;
    review_json)
      expected_path=".yuan-sheng/$change_name/reviews/opencode-patch-review.json"
      ;;
    handoff_context)
      allowed_prefix="openspec/changes/$change_name/.comet/handoff/"
      ;;
    *)
      return 0
      ;;
  esac

  if path_is_absolute "$value" || path_has_parent_segment "$value"; then
    red "ERROR: Unsafe path for $field: '$value'" >&2
    red "Managed paths must be relative and cannot contain '..'." >&2
    exit 1
  fi

  if [ -n "$expected_path" ]; then
    if [ "$value" != "$expected_path" ]; then
      red "ERROR: Invalid path for $field: '$value'" >&2
      red "Expected exact path: $expected_path" >&2
      exit 1
    fi
  else
    case "$value" in
      "$allowed_prefix"*) ;;
      *)
        red "ERROR: Invalid path for $field: '$value'" >&2
        red "Expected path under: $allowed_prefix" >&2
        exit 1
        ;;
    esac
  fi

  if path_has_symlink_component "$value"; then
    red "ERROR: Unsafe path for $field: '$value'" >&2
    red "Managed paths cannot include symlink components." >&2
    exit 1
  fi
}

# --- Subcommands ---

cmd_init() {
  local change_name="$1"
  local workflow="$2"

  validate_change_name "$change_name"
  validate_enum "$workflow" "full" "hotfix" "tweak"

  local change_dir yaml_file
  change_dir=$(change_dir_for "$change_name")
  yaml_file=$(yaml_file_for "$change_name")

  # Check if .comet.yaml already exists
  if [ -f "$yaml_file" ]; then
    red "ERROR: .comet.yaml already exists at $yaml_file"
    exit 1
  fi

  # Create change directory if it doesn't exist
  mkdir -p "$change_dir"

  # Set workflow-appropriate defaults
  local phase build_mode isolation verify_mode
  phase="open"

  case "$workflow" in
    full)
      build_mode="null"
      isolation="null"
      verify_mode="null"
      ;;
    hotfix|tweak)
      build_mode="direct"
      isolation="branch"
      verify_mode="light"
      ;;
  esac

  # Write .comet.yaml
  cat > "$yaml_file" <<EOF
workflow: $workflow
phase: $phase
build_mode: $build_mode
isolation: $isolation
verify_mode: $verify_mode
design_doc: null
plan: null
verify_result: pending
verification_report: null
review_mode: required
review_result: pending
review_report: null
review_json: null
reviewed_at: null
development_summary: null
agent5_patch: null
agent5_package: null
root_cause_blueprint: null
branch_status: pending
verified_at: null
archived: false
EOF

  green "Initialized: $yaml_file (workflow=$workflow)"
}

cmd_get() {
  local change_name="$1"
  local field="$2"

  validate_change_name "$change_name"

  local yaml_file
  yaml_file=$(yaml_file_for "$change_name")

  # Check if .comet.yaml exists
  if [ ! -f "$yaml_file" ]; then
    red "ERROR: .comet.yaml not found at $yaml_file"
    exit 1
  fi

  # Read and output the field value
  local value
  value=$(yaml_field "$field" "$yaml_file")
  echo "${value:-}"
}

cmd_set() {
  local change_name="$1"
  local field="$2"
  local value="$3"

  validate_change_name "$change_name"

  local yaml_file
  yaml_file=$(yaml_file_for "$change_name")

  # Check if .comet.yaml exists
  if [ ! -f "$yaml_file" ]; then
    red "ERROR: .comet.yaml not found at $yaml_file"
    exit 1
  fi

  # Validate field name
  case "$field" in
    workflow|phase|build_mode|isolation|verify_mode|verify_result|verification_report|review_mode|review_result|review_report|review_json|reviewed_at|development_summary|agent5_patch|agent5_package|root_cause_blueprint|branch_status|archived|design_doc|plan|verified_at|direct_override|build_command|verify_command|handoff_context|handoff_hash)
      # Valid field
      ;;
    *)
      red "ERROR: Unknown field: '$field'" >&2
      red "Valid fields:" >&2
      red "  workflow, phase, design_doc, plan, build_mode, isolation," >&2
      red "  verify_mode, verify_result, verification_report, review_mode," >&2
      red "  review_result, review_report, review_json, reviewed_at, development_summary," >&2
      red "  agent5_patch, agent5_package, root_cause_blueprint, branch_status," >&2
      red "  verified_at, archived, direct_override, build_command," >&2
      red "  verify_command, handoff_context, handoff_hash" >&2
      exit 1
      ;;
  esac

  # Validate enum values
  case "$field" in
    workflow)
      validate_enum "$value" "full" "hotfix" "tweak"
      ;;
    phase)
      validate_enum "$value" "open" "design" "build" "verify" "review" "archive"
      ;;
    build_mode)
      validate_enum "$value" "subagent-driven-development" "executing-plans" "direct"
      ;;
    isolation)
      validate_enum "$value" "branch" "worktree"
      ;;
    verify_mode)
      validate_enum "$value" "light" "full"
      ;;
    verify_result)
      validate_enum "$value" "pending" "pass" "fail"
      ;;
    review_mode)
      validate_enum "$value" "required" "skip"
      ;;
    review_result)
      validate_enum "$value" "pending" "pass" "fail" "needs-changes" "skipped"
      ;;
    branch_status)
      validate_enum "$value" "pending" "handled"
      ;;
    archived)
      validate_enum "$value" "true" "false"
      ;;
    direct_override)
      validate_enum "$value" "true" "false"
      ;;
    design_doc|plan|verification_report|review_report|review_json|development_summary|agent5_patch|agent5_package|root_cause_blueprint|verified_at|reviewed_at|build_command|verify_command|handoff_context|handoff_hash)
      # Managed path fields are validated below; date, hash, and command strings stay free-form.
      ;;
  esac

  validate_managed_path "$change_name" "$field" "$value"

  # Write or update the field
  if grep -q "^${field}:" "$yaml_file"; then
    replace_yaml_field "$yaml_file" "$field" "$value"
  else
    # Field doesn't exist, append it
    echo "${field}: ${value}" >> "$yaml_file"
  fi

  green "[SET] ${field}=${value}"
}

require_phase() {
  local change_name="$1"
  local expected="$2"
  local actual
  actual=$(cmd_get "$change_name" "phase")
  if [ "$actual" != "$expected" ]; then
    red "ERROR: Cannot transition '$change_name': expected phase ${expected}, got ${actual}" >&2
    exit 1
  fi
}

require_verification_evidence() {
  local change_name="$1"
  local report branch_status
  report=$(cmd_get "$change_name" "verification_report")
  branch_status=$(cmd_get "$change_name" "branch_status")
  validate_managed_path "$change_name" "verification_report" "$report"

  if [ -z "$report" ] || [ "$report" = "null" ] || [ ! -s "$report" ]; then
    red "ERROR: Cannot transition '$change_name': verification_report must point to an existing report file" >&2
    exit 1
  fi

  if [ "$branch_status" != "handled" ]; then
    red "ERROR: Cannot transition '$change_name': branch_status must be handled" >&2
    exit 1
  fi
}

require_review_evidence() {
  local change_name="$1"
  local review_mode review_result review_report review_json
  review_mode=$(cmd_get "$change_name" "review_mode")
  review_result=$(cmd_get "$change_name" "review_result")
  review_report=$(cmd_get "$change_name" "review_report")
  review_json=$(cmd_get "$change_name" "review_json")

  validate_managed_path "$change_name" "review_report" "$review_report"
  validate_managed_path "$change_name" "review_json" "$review_json"

  case "$review_mode" in
    required)
      if [ "$review_result" != "pass" ]; then
        red "ERROR: Cannot transition '$change_name': review_result must be pass when review_mode=required" >&2
        exit 1
      fi
      ;;
    skip)
      if [ "$review_result" != "skipped" ]; then
        red "ERROR: Cannot transition '$change_name': review_result must be skipped when review_mode=skip" >&2
        exit 1
      fi
      ;;
    *)
      red "ERROR: Cannot transition '$change_name': review_mode must be required or skip" >&2
      exit 1
      ;;
  esac

  if [ -z "$review_report" ] || [ "$review_report" = "null" ] || [ ! -s "$review_report" ]; then
    red "ERROR: Cannot transition '$change_name': review_report must point to an existing report file" >&2
    exit 1
  fi

  if [ -z "$review_json" ] || [ "$review_json" = "null" ] || [ ! -s "$review_json" ]; then
    red "ERROR: Cannot transition '$change_name': review_json must point to an existing JSON file" >&2
    exit 1
  fi
}

require_build_decisions() {
  local change_name="$1"
  local workflow build_mode isolation direct_override
  workflow=$(cmd_get "$change_name" "workflow")
  build_mode=$(cmd_get "$change_name" "build_mode")
  isolation=$(cmd_get "$change_name" "isolation")
  direct_override=$(cmd_get "$change_name" "direct_override" 2>/dev/null || true)

  case "$isolation" in
    branch|worktree) ;;
    *)
      red "ERROR: Cannot transition '$change_name': isolation must be branch or worktree, got '${isolation:-null}'" >&2
      exit 1
      ;;
  esac

  case "$build_mode" in
    subagent-driven-development|executing-plans|direct) ;;
    *)
      red "ERROR: Cannot transition '$change_name': build_mode must be selected before leaving build, got '${build_mode:-null}'" >&2
      exit 1
      ;;
  esac

  if [ "$build_mode" = "direct" ] && [ "$workflow" != "hotfix" ] && [ "$workflow" != "tweak" ] && [ "$direct_override" != "true" ]; then
    red "ERROR: Cannot transition '$change_name': build_mode=direct is only allowed for hotfix/tweak unless direct_override=true" >&2
    exit 1
  fi
}

cmd_transition() {
  local change_name="$1"
  local event="$2"

  validate_change_name "$change_name"
  validate_enum "$event" "open-complete" "design-complete" "build-complete" "verify-pass" "verify-fail" "review-pass" "review-fail" "archived"

  case "$event" in
    open-complete)
      require_phase "$change_name" "open"
      local workflow
      workflow=$(cmd_get "$change_name" "workflow")
      if [ "$workflow" = "full" ]; then
        cmd_set "$change_name" phase design
      else
        cmd_set "$change_name" phase build
      fi
      ;;
    design-complete)
      require_phase "$change_name" "design"
      cmd_set "$change_name" phase build
      ;;
    build-complete)
      require_phase "$change_name" "build"
      require_build_decisions "$change_name"
      cmd_set "$change_name" phase verify
      cmd_set "$change_name" verify_result pending
      cmd_set "$change_name" verification_report null
      cmd_set "$change_name" review_mode required
      cmd_set "$change_name" review_result pending
      cmd_set "$change_name" review_report null
      cmd_set "$change_name" review_json null
      cmd_set "$change_name" reviewed_at null
      cmd_set "$change_name" development_summary null
      cmd_set "$change_name" agent5_patch null
      cmd_set "$change_name" agent5_package null
      cmd_set "$change_name" branch_status pending
      ;;
    verify-pass)
      require_phase "$change_name" "verify"
      require_verification_evidence "$change_name"
      cmd_set "$change_name" verify_result pass
      cmd_set "$change_name" phase review
      cmd_set "$change_name" verified_at "$(date +%Y-%m-%d)"
      cmd_set "$change_name" review_mode required
      cmd_set "$change_name" review_result pending
      cmd_set "$change_name" review_report null
      cmd_set "$change_name" review_json null
      cmd_set "$change_name" reviewed_at null
      ;;
    verify-fail)
      require_phase "$change_name" "verify"
      cmd_set "$change_name" verify_result fail
      cmd_set "$change_name" phase build
      cmd_set "$change_name" branch_status pending
      ;;
    review-pass)
      require_phase "$change_name" "review"
      require_review_evidence "$change_name"
      cmd_set "$change_name" phase archive
      ;;
    review-fail)
      require_phase "$change_name" "review"
      local review_result
      review_result=$(cmd_get "$change_name" "review_result")
      case "$review_result" in
        fail|needs-changes) ;;
        *)
          red "ERROR: Cannot transition '$change_name': review_result must be fail or needs-changes before review-fail" >&2
          exit 1
          ;;
      esac
      cmd_set "$change_name" phase build
      cmd_set "$change_name" verify_result pending
      cmd_set "$change_name" branch_status pending
      ;;
    archived)
      require_phase "$change_name" "archive"
      cmd_set "$change_name" archived true
      ;;
  esac

  green "[TRANSITION] ${event}"
}

# --- Check helpers for entry verification ---

CHECK_BLOCK=0

check_pass() {
  local msg="$1"
  echo "  $(green "[PASS]") $msg"
}

check_fail() {
  local msg="$1"
  echo "  $(red "[FAIL]") $msg"
  CHECK_BLOCK=1
}

check_nonempty() {
  local desc="$1"
  local path="$2"
  if file_nonempty "$path"; then
    check_pass "$desc non-empty"
  else
    check_fail "$desc missing or empty"
  fi
}

check_yaml_is() {
  local field="$1"
  local expected="$2"
  local change_name="$3"
  local actual
  actual=$(cmd_get "$change_name" "$field")
  if [ "$actual" = "$expected" ]; then
    check_pass "${field}=${actual} (expected: ${expected})"
  else
    check_fail "${field}=${actual} (expected: ${expected})"
  fi
}

check_yaml_empty() {
  local field="$1"
  local change_name="$2"
  local value
  value=$(cmd_get "$change_name" "$field")
  if [ -z "$value" ] || [ "$value" = "null" ]; then
    check_pass "${field} is empty/null"
  else
    check_fail "${field}=${value} (expected: empty/null)"
  fi
}

check_file_not_exists() {
  local desc="$1"
  local path="$2"
  if [ ! -f "$path" ]; then
    check_pass "$desc does not exist"
  else
    check_fail "$desc exists (should not exist)"
  fi
}

cmd_check() {
  local change_name="$1"
  local phase="$2"

  validate_change_name "$change_name"
  validate_enum "$phase" "open" "design" "build" "verify" "review" "archive"

  local change_dir="openspec/changes/$change_name"
  local yaml_file="$change_dir/.comet.yaml"
  local proposal_file="$change_dir/proposal.md"
  local design_file="$change_dir/design.md"
  local tasks_file="$change_dir/tasks.md"

  echo "=== Entry Check: comet-${phase} ==="

  # .comet.yaml must exist for all phases (state machine core)
  if [ ! -f "$yaml_file" ]; then
    red "ERROR: .comet.yaml not found at $yaml_file"
    exit 1
  fi

  # Phase-specific checks
  case "$phase" in
    open)
      check_pass ".comet.yaml exists"
      check_yaml_is "phase" "open" "$change_name"
      ;;
    design)
      check_pass ".comet.yaml exists"
      check_yaml_is "phase" "design" "$change_name"
      check_yaml_is "workflow" "full" "$change_name"
      check_yaml_empty "design_doc" "$change_name"
      check_nonempty "proposal.md" "$proposal_file"
      check_nonempty "design.md" "$design_file"
      check_nonempty "tasks.md" "$tasks_file"
      ;;
    build)
      check_pass ".comet.yaml exists"
      check_yaml_is "phase" "build" "$change_name"
      # design_doc required for full workflow only
      local workflow
      workflow=$(cmd_get "$change_name" "workflow")
      if [ "$workflow" = "full" ]; then
        local design_doc
        design_doc=$(cmd_get "$change_name" "design_doc")
        if [ -n "$design_doc" ] && [ "$design_doc" != "null" ] && [ -f "$design_doc" ]; then
          check_pass "design_doc=${design_doc} (file exists)"
        else
          check_fail "design_doc=${design_doc} (expected: non-null and file exists)"
        fi
      else
        check_pass "workflow=${workflow} (design_doc not required)"
      fi
      check_nonempty "proposal.md" "$proposal_file"
      check_nonempty "tasks.md" "$tasks_file"
      ;;
    verify)
      check_pass ".comet.yaml exists"
      check_yaml_is "phase" "verify" "$change_name"
      # Check verify_result is pending or null
      local verify_result
      verify_result=$(cmd_get "$change_name" "verify_result")
      if [ "$verify_result" = "pending" ] || [ -z "$verify_result" ] || [ "$verify_result" = "null" ]; then
        check_pass "verify_result=${verify_result} (expected: pending or null)"
      else
        check_fail "verify_result=${verify_result} (expected: pending or null)"
      fi
      ;;
    archive)
      check_pass ".comet.yaml exists"
      check_yaml_is "phase" "archive" "$change_name"
      check_yaml_is "verify_result" "pass" "$change_name"
      # Check archived is NOT true
      local archived
      archived=$(cmd_get "$change_name" "archived")
      if [ "$archived" != "true" ]; then
        check_pass "archived=${archived} (expected: not true)"
      else
        check_fail "archived=${archived} (expected: not true)"
      fi
      ;;
    review)
      check_pass ".comet.yaml exists"
      check_yaml_is "phase" "review" "$change_name"
      check_yaml_is "verify_result" "pass" "$change_name"
      local review_result
      review_result=$(cmd_get "$change_name" "review_result")
      if [ "$review_result" = "pending" ] || [ -z "$review_result" ] || [ "$review_result" = "null" ] || [ "$review_result" = "pass" ] || [ "$review_result" = "skipped" ]; then
        check_pass "review_result=${review_result} (valid for review phase)"
      else
        check_fail "review_result=${review_result} (expected: pending, pass, skipped, or null)"
      fi
      ;;
    *)
      red "ERROR: Unknown phase for check: $phase"
      exit 1
      ;;
  esac

  echo ""
  if [ "$CHECK_BLOCK" -eq 1 ]; then
    red "BLOCKED — fix failing checks before proceeding"
    exit 1
  else
    green "ALL CHECKS PASSED — ready to proceed"
    exit 0
  fi
}

cmd_scale() {
  local change_name="$1"

  validate_change_name "$change_name"

  local change_dir="openspec/changes/$change_name"
  local yaml_file="$change_dir/.comet.yaml"

  # Verify .comet.yaml exists
  if [ ! -f "$yaml_file" ]; then
    red "ERROR: .comet.yaml not found at $yaml_file"
    exit 1
  fi

  # Read metrics
  # 1. Task count: count lines matching `- [` in tasks.md
  local tasks_file="$change_dir/tasks.md"
  local task_count=0
  if [ -f "$tasks_file" ]; then
    task_count=$(grep -c '^\- \[' "$tasks_file" 2>/dev/null || echo "0")
  fi

  # 2. Delta spec count: count files named spec.md under specs/*/spec.md
  local delta_spec_count=0
  if [ -d "$change_dir/specs" ]; then
    delta_spec_count=$(find "$change_dir/specs" -name "spec.md" -type f 2>/dev/null | wc -l | tr -d ' ')
  fi

  # 3. Changed files: prefer plan base-ref, fall back to worktree diff
  local changed_files=0
  if git rev-parse --git-dir > /dev/null 2>&1; then
    local plan_file base_ref
    plan_file=$(cmd_get "$change_name" "plan" 2>/dev/null || true)
    if [ -n "$plan_file" ] && [ "$plan_file" != "null" ] && [ -f "$plan_file" ]; then
      base_ref=$(grep '^base-ref:' "$plan_file" 2>/dev/null | head -1 | sed 's/^base-ref: *//')
    fi

    if [ -n "${base_ref:-}" ] && git rev-parse --verify "$base_ref" >/dev/null 2>&1; then
      changed_files=$(git diff --name-only "$base_ref"...HEAD 2>/dev/null | wc -l | tr -d ' ')
    else
      changed_files=$(git diff --name-only HEAD 2>/dev/null | wc -l | tr -d ' ')
    fi
  fi

  # Decision rules
  local result="light"
  if [ "$task_count" -gt 3 ] || [ "$delta_spec_count" -gt 1 ] || [ "$changed_files" -gt 5 ]; then
    result="full"
  fi

  # Output assessment to stderr
  echo "=== Scale Assessment: $change_name ===" >&2
  echo "  Tasks: $task_count (threshold: 3)" >&2
  echo "  Delta specs: $delta_spec_count capabilities (threshold: 1)" >&2
  echo "  Changed files: $changed_files (threshold: 5)" >&2
  echo "  → Result: $result" >&2

  # Update verify_mode in .comet.yaml
  replace_yaml_field "$yaml_file" "verify_mode" "$result"

  green "[SCALE] verify_mode=$result"
}

cmd_canonicalize_blueprint() {
  local change_name="$1"
  shift || true

  validate_change_name "$change_name"

  local source_arg=""
  local force="false"
  local arg
  for arg in "$@"; do
    case "$arg" in
      --force)
        force="true"
        ;;
      *)
        if [ -n "$source_arg" ]; then
          red "ERROR: Only one source path is allowed" >&2
          exit 1
        fi
        source_arg="$arg"
        ;;
    esac
  done

  if [ "$force" = "true" ] && [ -z "$source_arg" ]; then
    red "ERROR: --force requires an explicit source path" >&2
    exit 1
  fi

  local yaml_file
  yaml_file=$(yaml_file_for "$change_name")
  if [ ! -f "$yaml_file" ]; then
    red "ERROR: .comet.yaml not found at $yaml_file" >&2
    exit 1
  fi

  local canonical_path=".yuan-sheng/$change_name/agent3/root-cause-blueprint.json"
  local inbox_path=".yuan-sheng/inbox/root-cause-blueprint.json"
  local selected_source=""
  local selected_label=""

  if [ "$force" != "true" ] && file_nonempty "$canonical_path"; then
    selected_source="$canonical_path"
    selected_label="canonical"
  elif [ "$force" = "true" ] && [ -n "$source_arg" ]; then
    selected_source="$source_arg"
    selected_label="explicit"
  elif [ -n "$source_arg" ]; then
    selected_source="$source_arg"
    selected_label="explicit"
  elif file_nonempty "$inbox_path"; then
    selected_source="$inbox_path"
    selected_label="inbox"
  else
    red "ERROR: RootCauseBlueprint source not found" >&2
    red "Expected one of:" >&2
    red "  $canonical_path" >&2
    red "  $inbox_path" >&2
    red "  an explicit source path argument" >&2
    exit 1
  fi

  if path_is_absolute "$selected_source" || path_has_parent_segment "$selected_source"; then
    red "ERROR: Unsafe RootCauseBlueprint source path: '$selected_source'" >&2
    red "Source paths must be relative and cannot contain '..'." >&2
    exit 1
  fi

  if path_has_symlink_component "$selected_source"; then
    red "ERROR: Unsafe RootCauseBlueprint source path: '$selected_source'" >&2
    red "Source paths cannot include symlink components." >&2
    exit 1
  fi

  if ! file_nonempty "$selected_source"; then
    red "ERROR: RootCauseBlueprint source is missing or empty: $selected_source" >&2
    exit 1
  fi

  if path_has_symlink_component "$canonical_path"; then
    red "ERROR: Unsafe canonical RootCauseBlueprint path: '$canonical_path'" >&2
    red "Canonical paths cannot include symlink components." >&2
    exit 1
  fi

  validate_root_cause_blueprint_file "$selected_source"

  mkdir -p "$(dirname "$canonical_path")"
  if [ "$selected_source" != "$canonical_path" ]; then
    if [ "$force" != "true" ] && file_nonempty "$canonical_path"; then
      red "ERROR: Refusing to overwrite existing canonical RootCauseBlueprint: $canonical_path" >&2
      red "Use --force only after explicitly confirming replacement." >&2
      exit 1
    fi
    if [ "$selected_label" = "inbox" ]; then
      mv "./$selected_source" "$canonical_path"
    else
      cp "./$selected_source" "$canonical_path"
    fi
  fi

  cmd_set "$change_name" root_cause_blueprint "$canonical_path"
  green "[BLUEPRINT] source=$selected_label path=$canonical_path"
}

# --- Main ---

SUBCOMMAND="${1:-}"
shift || true

case "$SUBCOMMAND" in
  init)
    if [ $# -lt 2 ]; then
      red "Usage: comet-state.sh init <change-name> <workflow>" >&2
      red "Workflows: full, hotfix, tweak" >&2
      exit 1
    fi
    cmd_init "$@"
    ;;
  get)
    if [ $# -lt 2 ]; then
      red "Usage: comet-state.sh get <change-name> <field>" >&2
      exit 1
    fi
    cmd_get "$@"
    ;;
  set)
    if [ $# -lt 3 ]; then
      red "Usage: comet-state.sh set <change-name> <field> <value>" >&2
      exit 1
    fi
    cmd_set "$@"
    ;;
  transition)
    if [ $# -lt 2 ]; then
      red "Usage: comet-state.sh transition <change-name> <event>" >&2
      red "Events: open-complete, design-complete, build-complete, verify-pass, verify-fail, review-pass, review-fail, archived" >&2
      exit 1
    fi
    cmd_transition "$@"
    ;;
  check)
    if [ $# -lt 2 ]; then
      red "Usage: comet-state.sh check <change-name> <phase>" >&2
      red "Phases: open, design, build, verify, review, archive" >&2
      exit 1
    fi
    cmd_check "$@"
    ;;
  scale)
    if [ $# -lt 1 ]; then
      red "Usage: comet-state.sh scale <change-name>" >&2
      exit 1
    fi
    cmd_scale "$@"
    ;;
  canonicalize-blueprint)
    if [ $# -lt 1 ]; then
      red "Usage: comet-state.sh canonicalize-blueprint <change-name> [source-path] [--force]" >&2
      exit 1
    fi
    cmd_canonicalize_blueprint "$@"
    ;;
  *)
    red "Unknown subcommand: $SUBCOMMAND" >&2
    echo "" >&2
    echo "Usage: comet-state.sh <subcommand> <change-name> [args...]" >&2
    echo "" >&2
    echo "Subcommands:" >&2
    echo "  init <change-name> <workflow>  — Initialize .comet.yaml with workflow defaults" >&2
    echo "  get <change-name> <field>       — Read a field value from .comet.yaml" >&2
    echo "  set <change-name> <field> <val> — Update a field value in .comet.yaml" >&2
    echo "  transition <change-name> <event> — Apply a validated state transition" >&2
    echo "  check <change-name> <phase>    — Verify entry requirements for a phase" >&2
    echo "  scale <change-name>             — Assess and set verification mode based on metrics" >&2
    echo "  canonicalize-blueprint <change-name> [source-path] [--force]" >&2
    echo "                                  — Copy Agent3 blueprint into .yuan-sheng/<change-name>/agent3/" >&2
    echo "" >&2
    echo "Workflows: full, hotfix, tweak" >&2
    echo "Phases for check: open, design, build, verify, review, archive" >&2
    exit 1
    ;;
esac
