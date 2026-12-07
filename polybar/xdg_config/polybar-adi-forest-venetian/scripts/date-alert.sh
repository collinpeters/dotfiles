#!/usr/bin/env bash
# Polybar tail script (custom/script, tail = true): the date module, drawn as a
# wide WARN_COLOR band while ALERT_FILE exists (see cpu-load.sh).
# Click toggles the long format: click-left = kill -USR1 %pid%
# Environment:
#   ALERT_FILE  flag file kept by cpu-load.sh during a load alert
#   ICON_COLOR  icon color outside an alert
#   WARN_COLOR  band color
#   PAD         band padding in pixels on each side of the date

alert_file=${ALERT_FILE/#\~/$HOME}
color=${ICON_COLOR:-#FFFFFF}
warn=${WARN_COLOR:-#FF0000}
pad=${PAD:-0}
icon=''

long=0
trap 'long=$((!long)); kill "$sleeper" 2> /dev/null' USR1

while :; do
	if ((long)); then
		printf -v text "It's %(%A, %d %B %Y at %k:%M:%S)T" -1
	else
		printf -v text '%(%A, %d %B at %I:%M %p)T' -1
	fi
	if [[ -n $alert_file && -e $alert_file ]]; then
		echo "%{B$warn}%{O$pad}$icon $text%{O$pad}%{B-}"
	else
		echo "%{F$color}$icon%{F-} $text"
	fi
	# Background sleep + wait so a click (USR1) redraws immediately.
	sleep 1 &
	sleeper=$!
	wait "$sleeper"
done
