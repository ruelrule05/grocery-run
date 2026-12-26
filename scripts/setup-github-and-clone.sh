#!/usr/bin/env bash
# Run this on your Mac (with GitHub CLI logged in as ruelrule05).
set -euo pipefail

GITHUB_USER="${GITHUB_USER:-ruelrule05}"
REPO_NAME="${REPO_NAME:-grocery-run}"
PROJECTS_DIR="${PROJECTS_DIR:-$HOME/Projects}"
CLONE_DIR="$PROJECTS_DIR/$REPO_NAME"

if ! command -v gh >/dev/null 2>&1; then
  echo "Install GitHub CLI: brew install gh && gh auth login"
  exit 1
fi

if ! gh auth status >/dev/null 2>&1; then
  echo "Log in first: gh auth login"
  exit 1
fi

LOGIN="$(gh api user --jq .login)"
if [[ "$LOGIN" != "$GITHUB_USER" ]]; then
  echo "gh is logged in as $LOGIN, not $GITHUB_USER. Run: gh auth login"
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

if gh repo view "$GITHUB_USER/$REPO_NAME" >/dev/null 2>&1; then
  echo "GitHub repo $GITHUB_USER/$REPO_NAME already exists."
  if ! git -C "$REPO_ROOT" remote get-url github >/dev/null 2>&1; then
    git -C "$REPO_ROOT" remote add github "git@github.com:$GITHUB_USER/$REPO_NAME.git"
  fi
  git -C "$REPO_ROOT" push github --all
  git -C "$REPO_ROOT" push github --tags 2>/dev/null || true
else
  echo "Creating https://github.com/$GITHUB_USER/$REPO_NAME ..."
  gh repo create "$GITHUB_USER/$REPO_NAME" --public \
    --description "Grocery Run — local-first grocery tracker (Expo + legacy web)" \
    --source "$REPO_ROOT" --remote=github --push
fi

if [[ -d "$CLONE_DIR/.git" ]]; then
  echo "Already cloned at $CLONE_DIR — pulling latest."
  git -C "$CLONE_DIR" fetch --all
  git -C "$CLONE_DIR" pull origin main 2>/dev/null || git -C "$CLONE_DIR" pull github main || true
else
  mkdir -p "$PROJECTS_DIR"
  echo "Cloning to $CLONE_DIR ..."
  gh repo clone "$GITHUB_USER/$REPO_NAME" "$CLONE_DIR"
fi

echo ""
echo "Done. Open the app:"
echo "  cd $CLONE_DIR/mobile && npm install && npx expo start"
echo "  cd $CLONE_DIR/mobile && npx expo run:ios    # iOS Simulator (Mac + Xcode)"