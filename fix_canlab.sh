#!/bin/bash

echo "=== Removing incompatible Node.js ==="
sudo apt remove -y nodejs

echo "=== Installing Node.js 16 ==="
curl -fsSL https://deb.nodesource.com/setup_16.x | sudo -E bash -
sudo apt install -y nodejs

echo "=== Installing build tools ==="
sudo apt update
sudo apt install -y build-essential python3 make g++ gcc
sudo apt install -y linux-headers-$(uname -r)

echo "=== Reinstalling project dependencies ==="
cd ~/can-dashboard || exit
rm -rf node_modules
npm install

echo "=== Setting up virtual CAN interfaces ==="
sudo modprobe vcan
sudo ip link add dev vcan0 type vcan 2>/dev/null
sudo ip link add dev vcan1 type vcan 2>/dev/null
sudo ip link set up vcan0
sudo ip link set up vcan1

echo "=== Starting gateway.js ==="
gnome-terminal -- bash -c "cd ~/can-dashboard && node gateway.js; exec bash"

echo "=== Starting server.js ==="
gnome-terminal -- bash -c "cd ~/can-dashboard && node server.js; exec bash"

echo "=== DONE ==="
echo "Dashboard: http://localhost:3000"
echo "Gateway control: http://localhost:4000/status"
