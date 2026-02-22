#!/bin/bash

echo "=== Removing system Node.js installations ==="
sudo apt remove -y nodejs npm
sudo apt purge -y nodejs npm
sudo snap remove node --purge 2>/dev/null

echo "=== Cleaning old binaries ==="
sudo rm -f /usr/bin/node
sudo rm -f /usr/local/bin/node
sudo rm -f /usr/bin/npm
sudo rm -f /usr/local/bin/npm

echo "=== Installing NVM (Node Version Manager) ==="
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash

echo "=== Loading NVM into current shell ==="
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"

echo "=== Installing Node.js v16 ==="
nvm install 16
nvm alias default 16
nvm use 16

echo "=== Making Node v16 permanent ==="
echo 'export NVM_DIR="$HOME/.nvm"' >> ~/.bashrc
echo '[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"' >> ~/.bashrc
echo 'nvm use 16 >/dev/null' >> ~/.bashrc

echo "=== DONE ==="
echo "Node version now set to:"
node -v

