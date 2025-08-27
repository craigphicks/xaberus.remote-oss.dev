#!/bin/bash

# apply-security-patches.sh
# Applies the security patches to the xaberus.remote-oss extension

set -e

EXTENSION_DIR="./remote-oss-secure"

if [ ! -d "$EXTENSION_DIR" ]; then
    echo "Error: Extension directory not found at $EXTENSION_DIR"
    echo "Run ./dev-helper.sh setup first"
    exit 1
fi

cd "$EXTENSION_DIR"

echo "================================================"
echo "Applying security patches to remote-oss extension"
echo "================================================"

# Backup original files
echo "Creating backups of original files..."
[ -f "src/extension.ts" ] && cp "src/extension.ts" "src/extension.ts.backup"
[ -f "package.json" ] && cp "package.json" "package.json.backup"

# Apply the security patch to extension.ts
echo "Applying security patch to src/extension.ts..."
cp "../security-patches/secure-extension.ts" "src/extension.ts"

# Update package.json with security configuration
echo "Updating package.json with security configuration..."
python3 -c "
import json
import sys

# Read current package.json
with open('package.json', 'r') as f:
    package = json.load(f)

# Read security config
with open('../security-patches/package-security-config.json', 'r') as f:
    security_config = json.load(f)

# Merge security configuration
if 'contributes' not in package:
    package['contributes'] = {}

if 'configuration' not in package['contributes']:
    package['contributes']['configuration'] = security_config['contributes']['configuration']
else:
    # Merge configurations
    existing_props = package['contributes']['configuration'].get('properties', {})
    security_props = security_config['contributes']['configuration']['properties']
    existing_props.update(security_props)
    package['contributes']['configuration']['properties'] = existing_props

# Write updated package.json
with open('package.json', 'w') as f:
    json.dump(package, f, indent=2)

print('package.json updated successfully')
"

echo "================================================"
echo "Security patches applied successfully!"
echo ""
echo "Files modified:"
echo "  - src/extension.ts (security filtering added)"
echo "  - package.json (security configuration added)"
echo ""
echo "Next steps:"
echo "  1. Run: ./dev-helper.sh build"
echo "  2. Run: ./dev-helper.sh test"
echo "  3. Run: ./dev-helper.sh package"
echo "================================================"
