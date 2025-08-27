# Remote OSS Security Development Kit

This directory contains all the files needed to modify the `xaberus.remote-oss` extension with security enhancements to prevent CVE-2024-49049 exploitation.

## Quick Start

1. **Setup the extension**:
   ```bash
   ./dev-helper.sh setup
   ```

2. **Apply security patches**:
   ```bash
   ./dev-helper.sh patch
   ```

3. **Build and test**:
   ```bash
   ./dev-helper.sh build
   ./dev-helper.sh test
   ```

4. **Package for installation**:
   ```bash
   ./dev-helper.sh package
   ```

## Directory Structure

```
xaberus.remote-oss.dev/
├── dev-helper.sh                    # Main development script
├── scripts/
│   └── apply-security-patches.sh    # Security patch application
├── security-patches/
│   ├── secure-extension.ts          # Enhanced extension with security filtering
│   └── package-security-config.json # Security configuration for package.json
├── test-scenarios/
│   ├── websocket-test-client.js     # WebSocket command testing
│   ├── cve-2024-49049-test.ipynb    # Jupyter notebook test cases
│   └── test-commands.sh             # Simple command tests
└── remote-oss-secure/               # Cloned and patched extension (created by setup)
```

## Development Commands

| Command | Description |
|---------|-------------|
| `./dev-helper.sh setup` | Clone original extension and install dependencies |
| `./dev-helper.sh patch` | Apply security patches to the extension |
| `./dev-helper.sh build` | Compile TypeScript extension |
| `./dev-helper.sh package` | Create .vsix package for installation |
| `./dev-helper.sh test` | Run WebSocket security tests |
| `./dev-helper.sh logs` | Show VSCodium server logs |

## Security Features

The security patch adds the following protections:

### 1. WebSocket Message Filtering
- Intercepts all WebSocket messages before they reach VSCode's command dispatcher
- Blocks dangerous commands like `workbench.action.terminal.newLocal`
- Filters command URI executions that could bypass security

### 2. Configurable Security Settings
- `remote.OSS.security.enabled` - Enable/disable security filtering
- `remote.OSS.security.logBlocked` - Log blocked commands
- `remote.OSS.security.showWarnings` - Show warning notifications
- `remote.OSS.security.blockedCommands` - Custom blocked commands list

### 3. Comprehensive Logging
- All blocked commands are logged with timestamps
- Security events are shown in a dedicated output channel
- Optional warning notifications for blocked attempts

### 4. Graceful Degradation
- If filtering fails, messages pass through to avoid breaking functionality
- User can disable security if needed (with warnings)
- Preserves all normal remote development capabilities

## Testing the Security Patch

### Automated Testing
```bash
# Run WebSocket command tests
./dev-helper.sh test
```

### Manual Testing
1. Install the packaged extension (.vsix file) in VSCode/VSCodium
2. Connect to a remote host using the extension
3. Monitor the "Remote OSS Security" output channel
4. Try executing dangerous commands - they should be blocked

### Test Scenarios
- **Safe Commands**: Normal file operations, editor commands should work
- **Dangerous Commands**: Terminal creation with custom executables should be blocked
- **Command URIs**: Malicious command: URIs should be filtered
- **Configuration**: Security settings should be respected

## Integration with Remote Development

### Using with Docker Development Environment

1. **Build the Docker development environment**:
   ```bash
   docker build -t remote-oss-dev .
   ```

2. **Run with volume mounts**:
   ```bash
   docker run -it -p 8000:8000 -p 3710:3710 -p 11111:11111 \
     -v $(pwd)/xaberus.remote-oss.dev:/workspace/dev \
     remote-oss-dev
   ```

3. **Inside the container**:
   ```bash
   cd /workspace/dev
   ./dev-helper.sh setup
   ./dev-helper.sh patch
   ./dev-helper.sh build
   ```

### Using Locally

1. **Prerequisites**:
   - Node.js 18.x or later
   - npm
   - VSCode or VSCodium with the extension development host

2. **Setup**:
   ```bash
   cd xaberus.remote-oss.dev
   ./dev-helper.sh setup
   ./dev-helper.sh patch
   ```

3. **Development**:
   ```bash
   ./dev-helper.sh build
   F5 # Launch extension development host in VSCode
   ```

## Installation and Deployment

### For End Users

1. **Package the extension**:
   ```bash
   ./dev-helper.sh package
   ```

2. **Install the .vsix file**:
   - In VSCode: `Extensions > Install from VSIX...`
   - Command line: `code --install-extension remote-oss-secure-*.vsix`

3. **Configure settings**:
   ```json
   {
     "remote.OSS.security.enabled": true,
     "remote.OSS.security.logBlocked": true,
     "remote.OSS.security.showWarnings": true
   }
   ```

### For Distribution

1. **Publish to Open VSX** (recommended for OSS builds):
   ```bash
   npx ovsx publish remote-oss-secure-*.vsix -p YOUR_TOKEN
   ```

2. **Or distribute the .vsix file directly** to users who need the security patch

## Troubleshooting

### Common Issues

**Extension not loading**:
- Check that all dependencies are installed: `./dev-helper.sh install`
- Verify TypeScript compilation: `./dev-helper.sh build`
- Check the developer console for errors

**Security filtering not working**:
- Verify the extension is active in the Extensions view
- Check the "Remote OSS Security" output channel for logs
- Ensure `remote.OSS.security.enabled` is set to `true`

**WebSocket tests failing**:
- Make sure you have a WebSocket server running (or use the Remote Control extension)
- Check that the port 3710 is not blocked by firewall
- Verify Node.js and the `ws` package are available

### Debug Mode

Enable debug logging by adding this to your VSCode settings:
```json
{
  "remote.OSS.security.logLevel": "debug"
}
```

## Security Considerations

### What This Patch Protects Against

- **CVE-2024-49049**: Remote code execution via malicious WebSocket commands
- **Terminal Command Injection**: Blocking custom executable parameters
- **Command URI Exploitation**: Filtering dangerous command: URI executions
- **WebSocket Message Tampering**: Validating and filtering all remote messages

### What This Patch Does NOT Protect Against

- **Other VSCode vulnerabilities**: This only addresses CVE-2024-49049
- **Operating system exploits**: Local system security is still important
- **Network-level attacks**: Use proper network security (VPN, firewall, etc.)
- **Social engineering**: Users can still disable security if tricked

### Best Practices

1. **Keep security enabled**: Only disable if absolutely necessary
2. **Monitor logs**: Regularly check the security output channel
3. **Update regularly**: Keep the extension and VSCode updated
4. **Use secure connections**: Always use encrypted connections to remote hosts
5. **Validate remote hosts**: Only connect to trusted remote environments

## Contributing

### Reporting Security Issues

If you find additional security vulnerabilities:

1. **DO NOT** open public GitHub issues for security problems
2. Contact the maintainer privately via email
3. Provide detailed reproduction steps
4. Wait for confirmation before public disclosure

### Improving the Patch

1. **Fork and modify** the security patches in `security-patches/`
2. **Test thoroughly** using the provided test scenarios
3. **Submit pull requests** with detailed descriptions
4. **Update documentation** as needed

## License and Legal

This security patch is provided as-is to help protect users from CVE-2024-49049. It modifies the original `xaberus.remote-oss` extension which is licensed under MIT.

**Disclaimer**: This patch provides additional security but cannot guarantee complete protection against all attacks. Use at your own risk and ensure you understand the security implications.

## References

- [CVE-2024-49049 Details](https://github.com/google/security-research/security/advisories/GHSA-pw56-c55x-cm9m)
- [Original xaberus.remote-oss Extension](https://github.com/xaberus/vscode-remote-oss)
- [VSCode Remote Development Security](https://code.visualstudio.com/docs/remote/troubleshooting)
- [WebSocket Security Best Practices](https://tools.ietf.org/html/rfc6455)
