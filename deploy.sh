#!/usr/bin/env bash
# =============================================================================
#  Drum Pad Mini Games — One-click deploy to GitHub + GitHub Pages
#
#  Before running:
#    1. Fill in GH_TOKEN below with a fresh GitHub Personal Access Token
#       (needs 'repo' + 'workflow' scopes).
#    2. Confirm GH_USER matches your GitHub username.
#
#  Usage:  bash deploy.sh
# =============================================================================

set -euo pipefail

# ── Config ────────────────────────────────────────────────────────────────────
GH_TOKEN=""
GH_USER="ravitejagurram1234"
REPO="drum-pad-mini-games"
REMOTE_URL="https://${GH_TOKEN}@github.com/${GH_USER}/${REPO}.git"
PAGES_URL="https://${GH_USER}.github.io/${REPO}/"

if [ -z "${GH_TOKEN}" ]; then
  echo "❌  GH_TOKEN is empty. Edit deploy.sh and paste a GitHub PAT first."
  exit 1
fi

echo ""
echo "🥁  Drum Pad Mini Games — GitHub Deploy"
echo "────────────────────────────────────────"

# ── Step 1: Create GitHub repository ─────────────────────────────────────────
echo ""
echo "▶  Step 1/4: Creating GitHub repository..."

HTTP_STATUS=$(curl -s -o /tmp/gh_create_response.json -w "%{http_code}" \
  -X POST \
  -H "Authorization: token ${GH_TOKEN}" \
  -H "Accept: application/vnd.github+json" \
  -H "Content-Type: application/json" \
  https://api.github.com/user/repos \
  -d "{
    \"name\": \"${REPO}\",
    \"description\": \"Drum Pad Mini Games — three rhythm-training games (Name That Drum, Tap to the Beat, Echo the Pattern) in a single Angular 17 app\",
    \"homepage\": \"${PAGES_URL}\",
    \"private\": false,
    \"auto_init\": false
  }")

if [ "$HTTP_STATUS" = "201" ]; then
  echo "   ✅  Repository created: https://github.com/${GH_USER}/${REPO}"
elif [ "$HTTP_STATUS" = "422" ]; then
  echo "   ℹ️   Repository already exists — continuing with push..."
else
  echo "   ❌  Failed to create repository (HTTP $HTTP_STATUS)"
  cat /tmp/gh_create_response.json
  exit 1
fi

# ── Step 2: Initialise git ────────────────────────────────────────────────────
echo ""
echo "▶  Step 2/4: Initialising git..."

git init -b main
git config user.email "deploy@drum-pad-mini-games"
git config user.name  "Drum Pad Mini Games Deploy"

# ── Step 3: Commit all source files ──────────────────────────────────────────
echo ""
echo "▶  Step 3/4: Committing source files..."

echo "   🔒  Clearing token from deploy.sh before commit..."
sed -i.bak 's|^GH_TOKEN="[^"]*"$|GH_TOKEN=""|' deploy.sh
rm -f deploy.sh.bak

git add .
git commit -m "feat: initial Drum Pad Mini Games — Angular 17 app

- Hub landing page with 3 game cards
- Game 1 — Name That Drum: 4 levels (Core Four / Standard Kit / Extended
  Kit / Full Kit). Plays a drum sound, user picks from multiple-choice grid.
- Game 2 — Tap to the Beat: 3 BPM levels (60 / 90 / 120). Metronome clicks,
  user taps in sync. Green/yellow/red grading by ms accuracy.
- Game 3 — Echo the Pattern: 3 levels by pad count (2 / 3 / 4 pads).
  Simon-style pattern memory with second-chance retry.
- Web Audio API drum synthesis — kick, snare, hi-hat, crash, ride, toms,
  splash, metronome click. All synthesised, no audio files.
- localStorage stats per game and per level (best streaks, plays, accuracy).
- Animated success bursts, shake-on-fail, staggered card fade-ins.
- Info modals on each game explaining the concept.
- Keyboard hotkeys: Space (tap), A/S/D/F (echo pads).
- Responsive: desktop, tablet, and mobile layouts.
- GitHub Actions CI/CD — auto builds & deploys on every push to main."

# ── Step 4: Push to GitHub ────────────────────────────────────────────────────
echo ""
echo "▶  Step 4/4: Pushing to GitHub..."

git remote add origin "${REMOTE_URL}"
git push -u origin main

# ── Enable GitHub Pages (source: gh-pages branch) ────────────────────────────
echo ""
echo "▶  Enabling GitHub Pages..."

curl -s -o /dev/null -w "   Pages API: %{http_code}\n" \
  -X POST \
  -H "Authorization: token ${GH_TOKEN}" \
  -H "Accept: application/vnd.github+json" \
  -H "Content-Type: application/json" \
  "https://api.github.com/repos/${GH_USER}/${REPO}/pages" \
  -d '{"source":{"branch":"gh-pages","path":"/"}}'

# ── Done ──────────────────────────────────────────────────────────────────────
echo ""
echo "════════════════════════════════════════"
echo "  ✅  All done!"
echo ""
echo "  📦  Repository : https://github.com/${GH_USER}/${REPO}"
echo "  ⚙️   Actions    : https://github.com/${GH_USER}/${REPO}/actions"
echo "  🌐  Live URL   : ${PAGES_URL}"
echo ""
echo "  GitHub Actions is now building your app."
echo "  The live URL will be ready in ~2 minutes."
echo "════════════════════════════════════════"
echo ""
echo "  ⚠️   Security tip: Revoke your PAT after deployment:"
echo "      github.com → Settings → Developer settings → Personal access tokens"
echo ""
