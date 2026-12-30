#!/usr/bin/env bash
set -Euo pipefail

LOCK_FILE="/tmp/autopilot.lock"

# Double-start protection & cleanup on exit
if [ -e "$LOCK_FILE" ]; then
    echo "=== ERROR: Autopilot is already running (Lock file exists: $LOCK_FILE) ==="
    exit 1
fi

touch "$LOCK_FILE"
trap 'rm -f "$LOCK_FILE"; echo "=== Autopilot exited ==="' EXIT

FAIL_COUNT=0

get_completed_tasks_count() {
    grep -o -- "- \[x\]" TASKS.md 2>/dev/null | wc -l | tr -d '[:space:]'
}

echo "=== Autopilot started with bulletproof resilience ==="

while grep -q -- "- \[ \]" TASKS.md; do
    echo "=================================================="
    echo "=== Autopilot: Checking state before new task ==="
    echo "=================================================="

    # Self-Healing: Run node test.js. If broken code lingers, checkout uncommitted changes (except TASKS.md and autopilot.log)
    if ! node test.js; then
        echo "=== Self-Healing: test.js failed. Restoring clean state with git checkout... ==="
        git checkout -- . || true
        # Ensure TASKS.md is preserved
        git checkout HEAD -- TASKS.md || true
    fi

    prev_completed=$(get_completed_tasks_count)
    echo "=== Current completed tasks count: $prev_completed ==="
    echo "=== Starting Cline task execution (timeout 600s, non-interactive TTY fix)... ==="

    set +e
    timeout 600s cline -y "Lies TASKS.md, arbeite den ersten offenen Punkt (- [ ]) durch alle 4 Studio-Rollen ab, teste mit node test.js, hake ihn als (- [x]) ab und mache git commit." < /dev/null
    cline_exit=$?
    set -e

    curr_completed=$(get_completed_tasks_count)

    if [ "$curr_completed" -gt "$prev_completed" ]; then
        echo "=== SUCCESS: Task completed and checked off! ==="
        FAIL_COUNT=0
        echo "=== Pushing changes to git... ==="
        git push || echo "=== WARNING: git push failed (no network?), continuing... ==="
        echo "=== Waiting 60 seconds before next task... ==="
        sleep 60
    else
        FAIL_COUNT=$((FAIL_COUNT + 1))
        echo "=== WARNING: No task completed or run failed (Cline exit code: $cline_exit). Fail count: $FAIL_COUNT / 10 ==="

        if [ "$FAIL_COUNT" -ge 10 ]; then
            echo "=== ERROR: 10 consecutive failures reached (~35 min disruption / limit). Stopping autopilot safely. ==="
            exit 1
        fi

        # Smart exponential backoff waiting
        if [ "$FAIL_COUNT" -le 3 ]; then
            wait_time=60
        elif [ "$FAIL_COUNT" -le 6 ]; then
            wait_time=180
        else
            wait_time=300
        fi

        echo "=== Waiting $wait_time seconds before retry (backoff safeguard)... ==="
        sleep "$wait_time"
    fi
done

echo "=== All tasks successfully completed! Final git push... ==="
git push || echo "=== WARNING: Final git push failed (no network?), skipping... ==="
echo "=== Autopilot completed successfully ==="


