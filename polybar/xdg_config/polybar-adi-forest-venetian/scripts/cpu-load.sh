#!/usr/bin/env bash
# Polybar tail script (custom/script, tail = true): CPU usage % plus an alert
# once the 1-minute load average exceeds the threshold.
# Usage: cpu-load.sh [threshold] [interval-seconds]
#   threshold: integer load average, defaults to the core count
# Environment:
#   ICON_COLOR  icon color outside an alert
#   WARN_COLOR  alert color
#   ALERT_FILE  optional: during an alert, draw the module on a WARN_COLOR
#               background instead of in WARN_COLOR text, and keep this file in
#               existence so other modules (date-alert.sh) can follow along.
# The alert ends only once load drops a full point below the threshold, so a
# load hovering at the threshold does not flicker.

threshold=${1:-$(nproc)}
interval=${2:-5}
color=${ICON_COLOR:-#FFFFFF}
warn=${WARN_COLOR:-#FF0000}
alert_file=${ALERT_FILE/#\~/$HOME}
icon=''

alert=0
[[ -n $alert_file && -e $alert_file ]] && alert=1

read -r _ u n s i w q sq st _ < /proc/stat
prev_total=$((u + n + s + i + w + q + sq + st))
prev_idle=$((i + w))
delay=1

while sleep "$delay"; do
	delay=$interval
	read -r _ u n s i w q sq st _ < /proc/stat
	total=$((u + n + s + i + w + q + sq + st))
	idle=$((i + w))
	dt=$((total - prev_total))
	di=$((idle - prev_idle))
	prev_total=$total
	prev_idle=$idle
	pct=$((dt > 0 ? (100 * (dt - di) + dt / 2) / dt : 0))

	# /proc/loadavg prints two decimals, so drop the dot and compare in hundredths.
	read -r load _ < /proc/loadavg
	hundredths=$((10#${load/./}))
	if ((hundredths > threshold * 100)); then
		alert=1
	elif ((hundredths <= (threshold - 1) * 100)); then
		alert=0
	fi

	if ((!alert)); then
		echo "%{F$color}$icon%{F-} $pct%"
	elif [[ -n $alert_file ]]; then
		echo "%{B$warn} $icon $pct% ($load) %{B-}"
	else
		echo "%{F$warn}$icon $pct% ($load)%{F-}"
	fi

	if [[ -n $alert_file ]]; then
		if ((alert)); then
			[[ -e $alert_file ]] || : > "$alert_file"
		else
			rm -f "$alert_file"
		fi
	fi
done
