#!/usr/bin/env bash
# run-logged.sh NAME COMMAND [ARGS...]
#
# Runs COMMAND and copies its combined stdout and stderr to
# "${RUNNER_TEMP:-$TMPDIR}/test-logs/NAME.log" (appended if NAME is reused in the job).
# The exit status of COMMAND is returned unchanged; the log is kept on success too.
# A job uploads the test-logs directory as an artifact only when it fails
# (R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231).
#
# Exit: the status of COMMAND; 2 for a usage or name error.
# The status is taken from PIPESTATUS[0] (COMMAND), not from tee; pipefail is set too,
# so a failing pipeline is never reported as success by accident.
set -uo pipefail

if [ "$#" -lt 2 ]; then
  echo "usage: run-logged.sh NAME COMMAND [ARGS...]" >&2
  exit 2
fi

name="$1"
shift

case "$name" in
  "" | *[!A-Za-z0-9._-]*)
    echo "run-logged.sh: NAME must be non-empty and use only A-Z a-z 0-9 . _ -: '$name'" >&2
    exit 2
    ;;
esac

log_dir="${RUNNER_TEMP:-${TMPDIR:-/tmp}}/test-logs"
if ! mkdir -p "$log_dir"; then
  echo "run-logged.sh: cannot create $log_dir" >&2
  exit 2
fi

"$@" 2>&1 | tee -a "$log_dir/$name.log"
exit "${PIPESTATUS[0]}"
