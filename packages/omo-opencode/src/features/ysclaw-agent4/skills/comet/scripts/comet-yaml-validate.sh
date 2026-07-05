#!/bin/bash
# Comet YAML Schema Validator — validates .comet.yaml structure
# Usage: comet-yaml-validate.sh <change-name>
# Exit 0 = valid, exit 1 = errors found (printed to stderr)

set -euo pipefail

red()   { echo -e "\033[31m$1\033[0m" >&2; }
green() { echo -e "\033[32m$1\033[0m" >&2; }
warn()  { echo -e "\033[33m$1\033[0m" >&2; }

# Input validation - prevent path traversal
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

validate_change_name "$1"

CHANGE="$1"
CHANGE_DIR="openspec/changes/$CHANGE"
if [ ! -d "$CHANGE_DIR" ] && [ -d "openspec/changes/archive/$CHANGE" ]; then
  CHANGE_DIR="openspec/changes/archive/$CHANGE"
fi
YAML="$CHANGE_DIR/.comet.yaml"

ERRORS=0
WARNINGS=0

# Helper: get value of a top-level field (handles null, empty, quoted)
field_value() {
  local value
  value=$(grep "^${1}:" "$YAML" 2>/dev/null | sed "s/^${1}: *//" || true)
  value=$(strip_inline_comment "$value")
  strip_wrapping_quotes "$value"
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
    fail "$field='$value' must be relative and cannot contain '..'"
    return 1
  fi

  if [ -n "$expected_path" ]; then
    if [ "$value" != "$expected_path" ]; then
      fail "$field='$value' must be '$expected_path'"
      return 1
    fi
  else
    case "$value" in
      "$allowed_prefix"*) ;;
      *)
        fail "$field='$value' must stay under '$allowed_prefix'"
        return 1
        ;;
    esac
  fi

  if path_has_symlink_component "$value"; then
    fail "$field='$value' cannot include symlink components"
    return 1
  fi
}

fail()  { red "  FAIL: $1"; ERRORS=$((ERRORS + 1)); }
warn_msg() { warn "  WARN: $1"; WARNINGS=$((WARNINGS + 1)); }

echo "[VALIDATE] $YAML" >&2

# --- Required fields ---
REQUIRED_FIELDS="workflow phase design_doc plan build_mode isolation verify_mode verify_result verified_at archived"
for field in $REQUIRED_FIELDS; do
  if ! grep -q "^${field}:" "$YAML" 2>/dev/null; then
    fail "missing required field '$field'"
  fi
done

# --- Enum validation ---
validate_enum() {
  local field="$1" value="$2"
  shift 2
  local valid_values="$*"

  # null or empty is always acceptable
  if [ -z "$value" ] || [ "$value" = "null" ]; then
    return 0
  fi

  for v in $valid_values; do
    if [ "$value" = "$v" ]; then
      return 0
    fi
  done
  fail "$field='$value' is not valid. Expected: $valid_values"
}

workflow=$(field_value "workflow")
phase=$(field_value "phase")
build_mode=$(field_value "build_mode")
isolation=$(field_value "isolation")
verify_mode=$(field_value "verify_mode")
verify_result=$(field_value "verify_result")
branch_status=$(field_value "branch_status")
archived=$(field_value "archived")
direct_override=$(field_value "direct_override")
design_doc=$(field_value "design_doc")
plan=$(field_value "plan")
handoff_context=$(field_value "handoff_context")
handoff_hash=$(field_value "handoff_hash")
development_summary=$(field_value "development_summary")
agent5_patch=$(field_value "agent5_patch")
agent5_package=$(field_value "agent5_package")
root_cause_blueprint=$(field_value "root_cause_blueprint")
review_mode=$(field_value "review_mode")
review_result=$(field_value "review_result")
review_report=$(field_value "review_report")
review_json=$(field_value "review_json")
reviewed_at=$(field_value "reviewed_at")

validate_enum "workflow"      "$workflow"      "full hotfix tweak"
validate_enum "phase"         "$phase"          "open design build verify review archive"
validate_enum "build_mode"    "$build_mode"     "subagent-driven-development executing-plans direct"
validate_enum "isolation"     "$isolation"      "branch worktree"
validate_enum "verify_mode"   "$verify_mode"    "light full"
validate_enum "verify_result" "$verify_result"  "pending pass fail"
validate_enum "review_mode"   "$review_mode"    "required skip"
validate_enum "review_result" "$review_result"  "pending pass fail needs-changes skipped"
validate_enum "branch_status" "$branch_status"  "pending handled"
validate_enum "archived"      "$archived"       "true false"
validate_enum "direct_override" "$direct_override" "true false"

# --- Path validation ---

validate_managed_path "$CHANGE" "design_doc" "$design_doc"
validate_managed_path "$CHANGE" "plan" "$plan"
validate_managed_path "$CHANGE" "verification_report" "$(field_value "verification_report")"
validate_managed_path "$CHANGE" "development_summary" "$development_summary"
validate_managed_path "$CHANGE" "agent5_patch" "$agent5_patch"
validate_managed_path "$CHANGE" "agent5_package" "$agent5_package"
validate_managed_path "$CHANGE" "root_cause_blueprint" "$root_cause_blueprint"
validate_managed_path "$CHANGE" "review_report" "$review_report"
validate_managed_path "$CHANGE" "review_json" "$review_json"
validate_managed_path "$CHANGE" "handoff_context" "$handoff_context"

if [ -n "$design_doc" ] && [ "$design_doc" != "null" ]; then
  if [ ! -f "$design_doc" ]; then
    fail "design_doc='$design_doc' does not exist on disk"
  fi
fi

if [ -n "$plan" ] && [ "$plan" != "null" ]; then
  if [ ! -f "$plan" ]; then
    fail "plan='$plan' does not exist on disk"
  fi
fi

verification_report=$(field_value "verification_report")
if [ -n "$verification_report" ] && [ "$verification_report" != "null" ]; then
  if [ ! -f "$verification_report" ]; then
    fail "verification_report='$verification_report' does not exist on disk"
  fi
fi

if [ -n "$handoff_context" ] && [ "$handoff_context" != "null" ]; then
  if [ ! -f "$handoff_context" ]; then
    fail "handoff_context='$handoff_context' does not exist on disk"
  fi
fi

if [ -n "$development_summary" ] && [ "$development_summary" != "null" ]; then
  if [ ! -f "$development_summary" ]; then
    fail "development_summary='$development_summary' does not exist on disk"
  fi
fi

if [ -n "$agent5_patch" ] && [ "$agent5_patch" != "null" ]; then
  if [ ! -f "$agent5_patch" ]; then
    fail "agent5_patch='$agent5_patch' does not exist on disk"
  fi
fi

if [ -n "$agent5_package" ] && [ "$agent5_package" != "null" ]; then
  if [ ! -f "$agent5_package" ]; then
    fail "agent5_package='$agent5_package' does not exist on disk"
  fi
fi

if [ -n "$root_cause_blueprint" ] && [ "$root_cause_blueprint" != "null" ]; then
  if [ ! -f "$root_cause_blueprint" ]; then
    fail "root_cause_blueprint='$root_cause_blueprint' does not exist on disk"
  fi
fi

if [ -n "$review_report" ] && [ "$review_report" != "null" ]; then
  if [ ! -f "$review_report" ]; then
    fail "review_report='$review_report' does not exist on disk"
  fi
fi

if [ -n "$review_json" ] && [ "$review_json" != "null" ]; then
  if [ ! -f "$review_json" ]; then
    fail "review_json='$review_json' does not exist on disk"
  fi
fi

if [ -n "$handoff_hash" ] && [ "$handoff_hash" != "null" ]; then
  if [[ ! "$handoff_hash" =~ ^[a-f0-9]{64}$ ]]; then
    fail "handoff_hash='$handoff_hash' is not a sha256 hex digest"
  fi
fi

# --- Unknown keys check ---
KNOWN_KEYS="workflow phase design_doc plan build_mode isolation verify_mode verify_result verification_report review_mode review_result review_report review_json reviewed_at development_summary agent5_patch agent5_package root_cause_blueprint branch_status verified_at archived direct_override build_command verify_command handoff_context handoff_hash"
while IFS=: read -r key _; do
  key="${key// /}"
  [ -z "$key" ] && continue
  found=0
  for known in $KNOWN_KEYS; do
    [ "$key" = "$known" ] && found=1 && break
  done
  if [ "$found" -eq 0 ]; then
    warn_msg "unknown field '$key' found"
  fi
done < "$YAML"

# --- Summary ---
echo "" >&2
if [ "$ERRORS" -gt 0 ]; then
  red "$ERRORS error(s), $WARNINGS warning(s) — validation FAILED"
  exit 1
else
  green "0 errors, $WARNINGS warning(s) — validation PASSED"
  exit 0
fi
