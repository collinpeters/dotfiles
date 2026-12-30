#!/usr/bin/env bash

# Physical Layout of Monitors
# - Left   = Asus PB287Q (KVM)
# - Middle = Asus MG28U
# - Right  = Dell P2415Q

# Stratosphere - work laptop
#| Position | Monitor     | Output | Monitor Port | I2C
#| Left     | Asus PB287Q | HDMI-0 | HDMI-2 (KVM) | /dev/i2c-19
#| Middle   | Asus MG28U  | DP-4   | DP           | /dev/i2c-20
#| Right    | Dell P2415Q | DP-0   | DP           | /dev/i2c-17

# FROM STRATOSPHERE, FOR STRATOSPHERE
#ddcutil --bus 20 setvcp 60 0x0f # set Asus MG28U (middle) to HDMI-2
#ddcutil --bus 17 setvcp 60 0x0f # set Dell P2415Q (right) to DP
# FROM STRATOSPHERE, FOR MANDALAY
#ddcutil --bus 20 setvcp 60 0x11 # set Asus MG28U (middle) to HDMI-1
#ddcutil --bus 17 setvcp 60 0x10 # set Dell P2415Q (right) to mDP


# Mandalay - personal desktop
#| Position | Monitor     | Output | Monitor Port | I2C
#| Left     | Asus PB287Q | DP-1   | HDMI-2 (KVM) | /dev/i2c-8
#| Middle   | Asus MG28U  | HDMI-0 | HDMI-1       | /dev/i2c-7
#| Right    | Dell P2415Q | DP-2   | mDP          | /dev/i2c-9

# FROM MANDALAY, FOR MANDALAY
#ddcutil --bus 7 setvcp 60 0x11 # set Asus MG28U (middle) to HDMI-1
#ddcutil --bus 9 setvcp 60 0x10 # set Dell P2415Q (right) to mDP
# FROM MANDALAY, FOR STRATOSPHERE
#ddcutil --bus 7 setvcp 60 0x0f # set Asus MG28U (middle) to DP
#ddcutil --bus 9 setvcp 60 0x0f # set Dell P2415Q (right) to DP

CURRENT_HOSTNAME=$(hostname)

if [ ${CURRENT_HOSTNAME} == "stratosphere" ]; then
  echo "current is stratosphere, switching to mandalay"
  ddcutil --bus 20 setvcp 60 0x11 & # set Asus MG28U (middle) to HDMI-1
  ddcutil --bus 17 setvcp 60 0x10 & # set Dell P2415Q (right) to mDP
fi
if [ ${CURRENT_HOSTNAME} == "mandalay" ]; then
  echo "current is mandalay, switching to stratosphere"
  ddcutil --bus 7 setvcp 60 0x0f & # set Asus MG28U (middle) to DP
  ddcutil --bus 9 setvcp 60 0x0f & # set Dell P2415Q (right) to DP
fi
