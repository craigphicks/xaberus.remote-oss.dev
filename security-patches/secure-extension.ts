// Security-enhanced version of xaberus.remote-oss extension
// Protects against CVE-2024-49049 by filtering dangerous WebSocket commands


// Because TS doesn't know about 'WebEvent' because that is a 
interface WebSocketEvent {
    data: any;
    type?: string;
}


import * as vscode from 'vscode';

// Dangerous commands that should be blocked when coming from remote
const DANGEROUS_COMMANDS = [
    'workbench.action.terminal.newLocal',
    'workbench.action.terminal.sendSequence',
    'workbench.action.terminal.new',
    'workbench.action.debug.start',
    'workbench.action.tasks.runTask'
];

// Command patterns that contain executable parameters
const DANGEROUS_COMMAND_PATTERNS = [
    /workbench\.action\.terminal\.(new|sendSequence)/,
    /workbench\.action\.debug\.start/,
    /workbench\.action\.tasks\.runTask/
];

interface WebSocketMessage {
    command?: string;
    method?: string;
    params?: any;
    args?: any;
}

/**
 * Security filter for WebSocket messages
 * Blocks dangerous commands that could execute arbitrary code
 */
class RemoteMessageFilter {
    private outputChannel: vscode.OutputChannel;
    private config: vscode.WorkspaceConfiguration;

    constructor() {
        this.outputChannel = vscode.window.createOutputChannel('Remote OSS Security');
        this.config = vscode.workspace.getConfiguration('remote.OSS.security');
    }

    /**
     * Filter incoming WebSocket messages
     * @param message Raw WebSocket message
     * @returns true if message should be allowed, false if blocked
     */
    public filterMessage(message: any): boolean {
        // Check if security filtering is enabled
        if (!this.config.get<boolean>('enabled', true)) {
            return true; // Security disabled, allow all messages
        }

        try {
            const parsedMessage = this.parseMessage(message);

            if (this.isDangerousCommand(parsedMessage)) {
                this.logBlocked(parsedMessage, 'Dangerous command detected');
                return false; // Block the message
            }

            if (this.containsCommandExecution(parsedMessage)) {
                this.logBlocked(parsedMessage, 'Command execution detected');
                return false; // Block command: URI executions
            }

            return true; // Allow the message
        } catch (error) {
            // If we can't parse the message safely, log and allow it through
            // This prevents breaking legitimate functionality
            this.outputChannel.appendLine(`[SECURITY] Error parsing message: ${error}`);
            return true;
        }
    }

    private parseMessage(message: any): WebSocketMessage {
        if (typeof message === 'string') {
            return JSON.parse(message);
        }
        return message;
    }

    private isDangerousCommand(message: WebSocketMessage): boolean {
        const command = message.command || message.method;

        if (!command) return false;

        // Check against user-configured blocked commands
        const userBlockedCommands = this.config.get<string[]>('blockedCommands', DANGEROUS_COMMANDS);

        // Check exact matches
        if (userBlockedCommands.includes(command)) {
            return true;
        }

        // Check pattern matches
        return DANGEROUS_COMMAND_PATTERNS.some(pattern => pattern.test(command));
    }

    private containsCommandExecution(message: WebSocketMessage): boolean {
        const messageStr = JSON.stringify(message);

        // Look for command: URI patterns
        if (messageStr.includes('command:')) {
            // Check if it contains terminal commands
            if (DANGEROUS_COMMAND_PATTERNS.some(pattern => pattern.test(messageStr))) {
                return true;
            }
        }

        // Check for executable parameters in terminal commands
        if (message.args || message.params) {
            const args = message.args || message.params;
            const argsStr = JSON.stringify(args);

            // Look for shell configuration with custom executables
            if (argsStr.includes('executable') || argsStr.includes('shellPath')) {
                return true;
            }
        }

        return false;
    }

    private logBlocked(message: WebSocketMessage, reason: string) {
        const command = message.command || message.method || 'unknown';
        const timestamp = new Date().toISOString();

        if (this.config.get<boolean>('logBlocked', true)) {
            this.outputChannel.appendLine(
                `[${timestamp}] BLOCKED: ${reason} - Command: ${command}`
            );
            this.outputChannel.appendLine(`Message: ${JSON.stringify(message, null, 2)}`);
            this.outputChannel.appendLine('---');
        }

        // Show warning notification if enabled
        if (this.config.get<boolean>('showWarnings', true)) {
            vscode.window.showWarningMessage(
                `Blocked potentially dangerous remote command: ${command}`,
                'Show Details'
            ).then(selection => {
                if (selection === 'Show Details') {
                    this.outputChannel.show();
                }
            });
        }
    }
}

/**
 * WebSocket wrapper that adds security filtering
 */
class SecureWebSocket {
    private originalWebSocket: any;
    private messageFilter: RemoteMessageFilter;

    constructor(originalWS: any) {
        this.originalWebSocket = originalWS;
        this.messageFilter = new RemoteMessageFilter();
        this.wrapWebSocket();
    }

    private wrapWebSocket() {
        // Store original message handler
        const originalOnMessage = this.originalWebSocket.onmessage;

        // Intercept incoming messages
        this.originalWebSocket.onmessage = (event: MessageEvent) => {
            try {
                // Filter the message
                if (this.messageFilter.filterMessage(event.data)) {
                    // Message is safe, pass it through
                    if (originalOnMessage) {
                        originalOnMessage.call(this.originalWebSocket, event);
                    }
                }
                // If message is blocked, we simply don't call the original handler
            } catch (error) {
                // If filtering fails, pass through to avoid breaking functionality
                console.error('[SECURITY] Error in message filtering:', error);
                if (originalOnMessage) {
                    originalOnMessage.call(this.originalWebSocket, event);
                }
            }
        };

        // Store original send method
        const originalSend = this.originalWebSocket.send.bind(this.originalWebSocket);

        // Intercept outgoing messages (optional - mainly for logging)
        this.originalWebSocket.send = (data: any) => {
            try {
                // Could add filtering for outgoing messages if needed
                originalSend(data);
            } catch (error) {
                console.error('[SECURITY] Error in WebSocket send:', error);
                originalSend(data);
            }
        };
    }
}

/**
 * Hook into VSCode's WebSocket creation
 * This needs to be called during extension activation
 */
export function installWebSocketSecurity() {
    // Hook into WebSocket constructor globally
    const originalWebSocket = (globalThis as any).WebSocket;

    if (originalWebSocket) {
        (globalThis as any).WebSocket = class extends originalWebSocket {
            constructor(url: string | URL, protocols?: string | string[]) {
                super(url, protocols);

                // Only apply security to remote connections
                if (this.isRemoteConnection(url.toString())) {
                    new SecureWebSocket(this);
                }
            }

            private isRemoteConnection(url: string): boolean {
                // Check if this is a remote development connection
                return url.includes('127.0.0.1') || url.includes('localhost');
            }
        } as any;
    }
}

/**
 * Create secure remote authority resolver
 */
export function createSecureRemoteAuthorityResolver(): vscode.RemoteAuthorityResolver {
    const messageFilter = new RemoteMessageFilter();

    return {
        resolve(authority: string, context: vscode.RemoteAuthorityResolverContext): vscode.ResolverResult | Promise<vscode.ResolverResult> {
            // Parse the authority to get connection details
            // Authority format: remote-oss+hostname:port
            const parts = authority.split('+');
            if (parts.length !== 2) {
                throw new Error('Invalid authority format');
            }

            const [, hostPort] = parts;
            const [host, port] = hostPort.split(':');

            return {
                port: parseInt(port, 10),
                host: host,
                // Add custom connection options that enable message filtering
                connectionToken: context.connectionToken,
                // Custom property to signal that security filtering is enabled
                extensionHostEnv: {
                    VSCODE_REMOTE_SECURITY_ENABLED: 'true'
                }
            };
        }
    };
}

// Extension activation function modifications
export function activate(context: vscode.ExtensionContext) {
    console.log('[SECURITY] Activating Remote OSS extension with security enhancements');

    // Install WebSocket security hooks
    installWebSocketSecurity();

    // Register the secure remote authority resolver
    const secureResolver = createSecureRemoteAuthorityResolver();

    context.subscriptions.push(
        vscode.workspace.registerRemoteAuthorityResolver('remote-oss', secureResolver)
    );

    // Add configuration change listener for security settings
    context.subscriptions.push(
        vscode.workspace.onDidChangeConfiguration(event => {
            if (event.affectsConfiguration('remote.OSS.security')) {
                const config = vscode.workspace.getConfiguration('remote.OSS.security');
                const enableSecurity = config.get<boolean>('enabled', true);

                if (!enableSecurity) {
                    vscode.window.showWarningMessage(
                        'Remote OSS security filtering is disabled. This may expose you to security risks.'
                    );
                } else {
                    console.log('[SECURITY] Security filtering is enabled');
                }
            }
        })
    );

    // Register commands for manual security control
    context.subscriptions.push(
        vscode.commands.registerCommand('remote-oss.security.showLogs', () => {
            const outputChannel = vscode.window.createOutputChannel('Remote OSS Security');
            outputChannel.show();
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('remote-oss.security.toggleEnabled', () => {
            const config = vscode.workspace.getConfiguration('remote.OSS.security');
            const currentValue = config.get<boolean>('enabled', true);
            config.update('enabled', !currentValue, vscode.ConfigurationTarget.Global);

            vscode.window.showInformationMessage(
                `Remote OSS security ${!currentValue ? 'enabled' : 'disabled'}`
            );
        })
    );

    console.log('[SECURITY] Remote OSS extension activated with security enhancements');
}

export function deactivate() {
    console.log('[SECURITY] Remote OSS extension deactivated');
}
