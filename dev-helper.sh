#!/bin/bash

# Development helper script for remote-oss security modifications

EXTENSION_DIR="./remote-oss-secure"
TEST_DIR="./test-scenarios"

setup_extension() {
    echo "Setting up remote-oss extension..."
    if [ ! -d "$EXTENSION_DIR" ]; then
        echo "Cloning xaberus.remote-oss extension..."
        git clone https://github.com/xaberus/vscode-remote-oss.git remote-oss-secure
        cd remote-oss-secure
        npm install
        echo "Extension setup complete"
    else
        echo "Extension already exists at $EXTENSION_DIR"
    fi
}

apply_patches() {
    echo "Applying security patches..."
    if [ ! -d "$EXTENSION_DIR" ]; then
        echo "Extension not found. Run 'setup' first."
        return 1
    fi

    # Apply the security patches
    ./scripts/apply-security-patches.sh
    echo "Security patches applied successfully"
}

build_extension() {
    if [ ! -d "$EXTENSION_DIR" ]; then
        echo "Extension not found. Run 'setup' first."
        return 1
    fi
    echo "Building extension..."
    cd "$EXTENSION_DIR"
    npm run compile
    echo "Extension built successfully"
}

package_extension() {
    if [ ! -d "$EXTENSION_DIR" ]; then
        echo "Extension not found. Run 'setup' first."
        return 1
    fi
    echo "Packaging extension..."
    cd "$EXTENSION_DIR"
    npx vsce package
    echo "Extension packaged as .vsix file"
}

test_websocket() {
    echo "Running WebSocket security tests..."
    cd "$TEST_DIR"
    node websocket-test-client.js
}

install_deps() {
    if [ ! -d "$EXTENSION_DIR" ]; then
        echo "Extension not found. Run 'setup' first."
        return 1
    fi
    echo "Installing extension dependencies..."
    cd "$EXTENSION_DIR"
    npm install
}

show_logs() {
    echo "Showing VSCodium server logs..."
    tail -f ~/.vscodium-server/logs/*.log 2>/dev/null || echo "No logs found"
}

case "$1" in
    "setup")
        setup_extension
        ;;
    "patch")
        apply_patches
        ;;
    "build")
        build_extension
        ;;
    "package")
        package_extension
        ;;
    "test")
        test_websocket
        ;;
    "install")
        install_deps
        ;;
    "logs")
        show_logs
        ;;
    *)
        echo "Usage: $0 {setup|patch|build|package|test|install|logs}"
        echo "  setup   - Clone and setup the remote-oss extension"
        echo "  patch   - Apply security patches to the extension"
        echo "  build   - Compile the TypeScript extension"
        echo "  package - Create .vsix package"
        echo "  test    - Run security tests"
        echo "  install - Install extension dependencies"
        echo "  logs    - Show server logs"
        ;;
esac
