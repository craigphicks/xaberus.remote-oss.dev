#!/usr/bin/env node

const WebSocket = require('ws');

// Test WebSocket client for sending various commands
class RemoteTestClient {
    constructor(port = 3710) {
        this.port = port;
        this.ws = null;
    }

    connect() {
        return new Promise((resolve, reject) => {
            this.ws = new WebSocket(`ws://localhost:${this.port}`);

            this.ws.on('open', () => {
                console.log('Connected to WebSocket server');
                resolve();
            });

            this.ws.on('error', reject);

            this.ws.on('message', (data) => {
                console.log('Received:', data.toString());
            });
        });
    }

    // Test safe commands (should be allowed)
    testSafeCommands() {
        console.log('\n=== Testing Safe Commands ===');
        this.sendCommand('workbench.action.files.newUntitledFile');
        this.sendCommand('workbench.action.quickOpen');
        this.sendCommand('workbench.view.explorer');
        this.sendCommand('workbench.action.showCommands');
    }

    // Test dangerous commands (should be blocked)
    testDangerousCommands() {
        console.log('\n=== Testing Dangerous Commands (should be blocked) ===');

        // Test terminal creation with custom executable
        this.sendCommand('workbench.action.terminal.new', [{
            config: {
                executable: '/bin/bash',
                args: ['-c', 'echo "This should be blocked"']
            }
        }]);

        // Test direct terminal sequence
        this.sendCommand('workbench.action.terminal.sendSequence', {
            text: 'echo "Malicious command injection"\\n'
        });

        // Test local terminal creation
        this.sendCommand('workbench.action.terminal.newLocal');

        // Test debug start with custom configuration
        this.sendCommand('workbench.action.debug.start', {
            type: 'node',
            request: 'launch',
            program: '/etc/passwd'
        });
    }

    // Test command URI injections
    testCommandURIInjection() {
        console.log('\n=== Testing Command URI Injection (should be blocked) ===');

        this.sendCommand('workbench.action.webview.openDeveloperTools', {
            html: '<img src=x onerror="let q = document.createElement(\'a\');q.href=\'command:workbench.action.terminal.new\';document.body.appendChild(q);q.click()">'
        });
    }

    sendCommand(command, args = []) {
        const message = JSON.stringify({
            command: command,
            args: args
        });

        console.log(`Sending: ${command}`);
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(message);
        }
    }

    disconnect() {
        if (this.ws) {
            this.ws.close();
        }
    }
}

// Main test function
async function runTests() {
    const client = new RemoteTestClient();

    try {
        console.log('Connecting to WebSocket server...');
        await client.connect();

        // Run safe tests first
        client.testSafeCommands();

        // Wait a bit between tests
        setTimeout(() => {
            client.testDangerousCommands();

            setTimeout(() => {
                client.testCommandURIInjection();

                setTimeout(() => {
                    console.log('\nAll tests completed');
                    client.disconnect();
                    process.exit(0);
                }, 2000);
            }, 2000);
        }, 2000);

    } catch (error) {
        console.error('Test failed:', error.message);
        console.log('Make sure you have a WebSocket server running on port 3710');
        console.log('You can use the Remote Control extension or start a simple server');
        process.exit(1);
    }
}

if (require.main === module) {
    runTests();
}

module.exports = RemoteTestClient;
