#!/bin/bash

echo "================================================"
echo "Remote OSS Security Development Kit Installer"
echo "================================================"

# Check prerequisites
echo "Checking prerequisites..."

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18.x or later."
    exit 1
fi

NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version $NODE_VERSION is too old. Please install Node.js 18.x or later."
    exit 1
fi

echo "✅ Node.js $(node --version) found"

# Check npm
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm."
    exit 1
fi

echo "✅ npm $(npm --version) found"

# Install development dependencies
echo ""
echo "Installing development dependencies..."
npm install

# Make scripts executable
echo "Setting up permissions..."
chmod +x dev-helper.sh
chmod +x scripts/*.sh
chmod +x test-scenarios/*.js
chmod +x test-scenarios/*.sh

# Run initial setup
echo ""
echo "Setting up the extension..."
./dev-helper.sh setup

echo ""
echo "================================================"
echo "Installation complete! 🎉"
echo ""
echo "Next steps:"
echo "1. Apply security patches: ./dev-helper.sh patch"
echo "2. Build the extension: ./dev-helper.sh build"
echo "3. Run tests: ./dev-helper.sh test"
echo "4. Package for installation: ./dev-helper.sh package"
echo ""
echo "Or open the workspace file in VSCode:"
echo "  code remote-oss-dev.code-workspace"
echo "================================================"
