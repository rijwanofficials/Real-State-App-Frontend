"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deactivate = exports.activate = void 0;
const vscode = require("vscode");
const path = require("path");
const node_1 = require("vscode-languageclient/node");
let client;
const configurationKey = 'cssVariableHint';
function createClient(context, watchedFiles) {
    const serverModule = context.asAbsolutePath(path.resolve('out', 'server', 'server.js'));
    const serverOptions = {
        run: {
            module: serverModule,
            transport: node_1.TransportKind.ipc,
        },
        debug: {
            module: serverModule,
            transport: node_1.TransportKind.ipc,
            options: {
                execArgv: ['--nolazy', '--inspect-brk=6010'],
            },
        },
    };
    const watchers = watchedFiles.map((glob) => {
        const pattern = new vscode.RelativePattern(vscode.workspace.workspaceFolders[0].uri, glob);
        return vscode.workspace.createFileSystemWatcher(pattern, false, false, false);
    });
    const clientOptions = {
        documentSelector: [
            {
                scheme: 'file',
                language: 'scss',
            },
            {
                scheme: 'file',
                language: 'css',
            },
        ],
        synchronize: {
            fileEvents: watchers,
        },
    };
    // to test watchers
    // watchers.forEach((watcher) => {
    //   watcher.onDidChange((uri) => {
    //     console.log('change', uri);
    //   });
    // });
    client = new node_1.LanguageClient('css-variable-hint', 'CSS Variable Hint', serverOptions, clientOptions);
    return client;
}
function activate(context) {
    if (!vscode.workspace ||
        !vscode.workspace.workspaceFolders ||
        !vscode.workspace.workspaceFolders[0]) {
        return;
    }
    const config = vscode.workspace.getConfiguration(configurationKey);
    const lookupFiles = config.get('lookupFiles');
    client = createClient(context, lookupFiles);
    client.start();
    const restartServerComd = vscode.commands.registerCommand('css-variable-hint.restartServer', () => {
        client.stop();
        const config = vscode.workspace.getConfiguration(configurationKey);
        const lookupFiles = config.get('lookupFiles');
        client = createClient(context, lookupFiles);
        client.start();
    });
    context.subscriptions.push(restartServerComd);
}
exports.activate = activate;
function deactivate() {
    if (!client) {
        return undefined;
    }
    return client.stop();
}
exports.deactivate = deactivate;
//# sourceMappingURL=extension.js.map