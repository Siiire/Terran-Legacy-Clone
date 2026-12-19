#!/bin/bash
# Copy the project's current files into the GitHub repository, commit and push to main.
# Usage: publish.sh "<commit subject>" ["<commit body>"]     (no changes = no commit; at most one push every ~4 hours)
# Owner's rule (2026-12-15 15:18): GitHub gets NO per-check-in notes any more. A push happens only when there is a new
# clone version, and it carries ONE consolidated recap of the main account's play since the last push: write it to
# /home/claude/work/remote/recap-next.md before calling this script (bot play only, like a check-in note).
set -e
R=/home/claude/terran-legacy-clone
O=/mnt/user-data/outputs/tl
cd "$R"
git checkout -q main
# The owner wants pushes about every four hours, not at every check-in (2026-12-14). FORCE=1 overrides.
LAST=$(git log -1 --format=%ct 2>/dev/null || echo 0); AGE=$(( $(date +%s) - LAST ))
if [ "${FORCE:-0}" != "1" ] && [ "$AGE" -lt 13500 ]; then echo "not publishing yet: last push $((AGE/60)) minutes ago (every 4 hours)"; exit 0; fi
# the bot that is published is the one that is live on the main account (a newer build may still be in testing)
BOT=/home/claude/out/terran-legacy-recorder-$(head -1 /home/claude/work/remote/live-bot-version).user.js
CLONE=$(ls -d /home/claude/work/terran-legacy-clone-v3.* | sort -t. -k2,2n | tail -1)
CV=$(basename "$CLONE" | sed 's/terran-legacy-clone-//')
if [ "$(head -1 clone/README.txt 2>/dev/null)" = "$(head -1 "$CLONE"/README.txt)" ]; then echo "not publishing: no new clone version since the last push ($CV)"; exit 0; fi
RECAP=/home/claude/work/remote/recap-next.md
if [ ! -s "$RECAP" ]; then echo "STOP: write the consolidated recap to $RECAP first"; exit 1; fi
rm -rf clone && mkdir -p clone bot tools/checkin logs/checkins && cp -r "$CLONE"/. clone/
cp "$BOT" bot/terran-legacy-bot.js
# the list of deliberate differences from the live game (owner 2026-12-16): at the repo root and inside the clone folder
cp /home/claude/work/remote/DIFFERENCES.md . && cp /home/claude/work/remote/DIFFERENCES.md clone/
cp $O/bot/tampermonkey-loader.user.js bot/
# campaign mode: the campaign build under the name the campaign loader reads, its loader and the setup guide
# the campaign bot is the 3.14 build (3.15 is 3.13 plus item handling, without the campaign mode)
cp /home/claude/out/terran-legacy-recorder-3.14.user.js bot/terran-legacy-bot-campaign.js
cp $O/bot/tampermonkey-loader-campaign.user.js $O/bot/CAMPAIGN-SETUP.md bot/
# level mode (second account, 3.30): the levelling build, its loader and the setup guide
cp /home/claude/out/terran-legacy-recorder-3.30.user.js bot/terran-legacy-bot-level.js
cp $O/bot/tampermonkey-loader-level.user.js $O/bot/LEVEL-SETUP.md bot/
cp $O/tools/tl_analyze.py $O/tools/captcha-rebuild.py $O/tools/captcha-letters.json tools/
cp /home/claude/work/remote/{digest_core.js,make_digest_js.py,power_survey.js,power_context.js,rng_rounds.js,checkin_core.js,campaign.js,build_314.py,RUNBOOK.md,publish.sh} tools/checkin/
# the observation table, the clone-data generator and the replay tests (no logs, no names: enemy kinds, gear and numbers only)
mkdir -p tools/obs && cp /home/claude/work/obs/{run_digest.js,build_obs.py,gen_pools.py,shops.py,dump_clone.js,replay_hits.py,replay_mine.py,obs_kills.csv,obs_hits.csv,obs_rank.json,shops.json} tools/obs/ && cp /home/claude/work/obs/gen/*.md /home/claude/work/obs/gen/enemy_pools.generated.js tools/obs/
# one consolidated recap per clone push (the 30-minute notes stay on the owner's PC only)
RECAPNAME=recap-$(date -u +%Y-%m-%d-%H%M)Z-clone-$CV.md
cp "$RECAP" logs/checkins/$RECAPNAME
# nothing personal goes public: Windows user name, game user name, passwords
sed -i 's#C:/Users/[^/]*/Documents#C:/Users/YOU/Documents#' bot/tampermonkey-loader.user.js bot/tampermonkey-loader-campaign.user.js bot/tampermonkey-loader-level.user.js
grep -rIl -i 'users[/\\]seb' . --exclude-dir=.git --exclude=publish.sh | xargs -r sed -i 's#\([Uu]sers[/\\]\)seb#\1YOU#g'
grep -rIl -i 'marine\|MARINE' . --exclude-dir=.git | xargs -r sed -i 's/marine/marine/gI; s/MARINE/MARINE/gI'
if grep -rIn -i 'users[/\\]\+seb\|\bc_test\b\|name="PASS" value="[^"x\[]' . --exclude-dir=.git --exclude=publish.sh | head -3 | grep .; then echo "STOP: personal detail found"; exit 1; fi
# the owner sometimes edits files on GitHub: take their commits first (never force)
git stash -q -u && git pull -q --rebase origin main && git stash pop -q
git add -A
if git diff --cached --quiet; then echo "nothing to publish"; exit 0; fi
git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit -q -m "$1" ${2:+-m "$2"}
git log --oneline -1
git -c push.negotiate=true push origin main 2>&1 | tail -3
mkdir -p /home/claude/work/remote/recaps && mv "$RECAP" /home/claude/work/remote/recaps/$RECAPNAME
