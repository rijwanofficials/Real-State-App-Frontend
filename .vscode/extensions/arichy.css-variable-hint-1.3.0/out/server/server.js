"use strict";
// go to declaration
// completion
Object.defineProperty(exports, "__esModule", { value: true });
const vscode_languageserver_textdocument_1 = require("vscode-languageserver-textdocument");
const node_1 = require("vscode-languageserver/node");
const fs = require("fs");
const path = require("path");
const fb = require("fast-glob");
const postcss_1 = require("postcss");
const postcss_scss_1 = require("postcss-scss");
const postcss_less_1 = require("postcss-less");
const utils_1 = require("../utils");
const TreeCache_1 = require("../utils/TreeCache");
const configurationKey = 'cssVariableHint';
const connection = (0, node_1.createConnection)(node_1.ProposedFeatures.all);
const documents = new node_1.TextDocuments(vscode_languageserver_textdocument_1.TextDocument);
let root = '';
let targetCssFiles = [];
let completionItems = [];
const variableMap = new TreeCache_1.default();
const fileMap = new Map();
const getRootPath = (node) => {
    const path = [];
    while (node.parent) {
        node = node.parent;
        switch (node.type) {
            case 'rule':
                path.push(node.selector);
                break;
            case 'atrule':
                const { params, name } = node;
                path.push(`@${name} ${params}`);
                break;
        }
    }
    return path.reverse();
};
connection.onInitialize(async (params) => {
    if (!params.workspaceFolders) {
        return {
            capabilities: {},
        };
    }
    root = (0, utils_1.uriToFilePath)(params.workspaceFolders[0].uri);
    return {
        capabilities: {
            textDocumentSync: node_1.TextDocumentSyncKind.Incremental,
            definitionProvider: true,
            completionProvider: {
                resolveProvider: true,
                completionItem: {
                    labelDetailsSupport: true,
                },
            },
            workspace: {
                workspaceFolders: {
                    supported: true,
                },
            },
        },
    };
});
function createCompletionItemByDecl(decl) {
    const variableName = decl.prop;
    const value = decl.value;
    const paths = getRootPath(decl);
    let pathString = '';
    for (let i = 0; i < paths.length; i++) {
        for (let j = 0; j < i * 4; j++) {
            pathString += ' ';
        }
        if (i > 0) {
            pathString += '|';
            pathString += '— ';
        }
        pathString += paths[i] + '\n';
    }
    const item = {
        kind: (0, utils_1.isColor)(value)
            ? node_1.CompletionItemKind.Color
            : node_1.CompletionItemKind.Variable,
        data: {
            filePath: decl.source.input.from,
            range: extractRangeFromDecl(decl),
        },
        label: variableName,
        labelDetails: {
            description: value, // hint at right
        },
        // `detail` for colored background: https://github.com/microsoft/vscode/blob/main/src/vs/editor/contrib/suggest/browser/suggestWidgetRenderer.ts#L176
        detail: value,
        documentation: {
            kind: node_1.MarkupKind.PlainText,
            value: `
${variableName}: ${value}

source: ${path.relative(root, decl.source.input.file)}

${pathString}
                `.trim(),
        },
    };
    return item;
}
function extractRangeFromDecl(decl) {
    return {
        start: decl.source.start,
        end: decl.source.end,
    };
}
function generateCompletionItems() {
    const result = [];
    for (const items of fileMap.values()) {
        result.push(...items);
    }
    completionItems = result;
}
function getAst(cssFilePath) {
    const content = fs.readFileSync(cssFilePath, 'utf-8');
    const extname = path.extname(cssFilePath);
    try {
        switch (extname) {
            case '.scss':
                return (0, postcss_scss_1.parse)(content, { from: cssFilePath });
            case '.less':
                return (0, postcss_less_1.parse)(content, { from: cssFilePath });
            default:
                return (0, postcss_1.parse)(content, { from: cssFilePath });
        }
    }
    catch (err) {
        console.log(err);
        return undefined;
    }
}
function handleCssFileCreated(cssFilePath) {
    fileMap.set(cssFilePath, []);
    const ast = getAst(cssFilePath);
    if (!ast) {
        return;
    }
    ast.walkDecls((decl) => {
        if (!decl.variable) {
            return;
        }
        const item = createCompletionItemByDecl(decl);
        const variableName = decl.prop;
        if (!variableMap.has([variableName, cssFilePath])) {
            variableMap.set([variableName, cssFilePath], []);
        }
        variableMap.get([variableName, cssFilePath]).push(item);
        fileMap.get(cssFilePath).push(item);
        completionItems.push(item);
    });
}
function handleCssFileChanged(cssFilePath) {
    const prevItems = fileMap.get(cssFilePath);
    const toBeRemovedVariables = new Set(prevItems.map((item) => item.label)); // variables not in this file after change
    fileMap.delete(cssFilePath);
    fileMap.set(cssFilePath, []);
    const ast = getAst(cssFilePath);
    if (!ast) {
        return;
    }
    const visitedVariableNames = new Set();
    ast.walkDecls((decl) => {
        if (!decl.variable) {
            return;
        }
        const item = createCompletionItemByDecl(decl);
        const variableName = decl.prop;
        toBeRemovedVariables.delete(variableName);
        if (!variableMap.has([variableName, cssFilePath])) {
            // new variable
            variableMap.set([variableName, cssFilePath], []);
        }
        else {
            if (!visitedVariableNames.has(variableName)) {
                // remove old items
                variableMap.set([variableName, cssFilePath], []);
                visitedVariableNames.add(variableName);
            }
        }
        // new items
        variableMap.get([variableName, cssFilePath]).push(item);
        fileMap.get(cssFilePath).push(item);
    });
    for (const variableName of toBeRemovedVariables) {
        variableMap.deleteSubTree([variableName, cssFilePath]);
        if (variableMap.getNode([variableName]).childMap.size === 0) {
            variableMap.deleteSubTree([variableName]);
        }
    }
    generateCompletionItems();
}
function handleCssFileDeleted(cssFilePath) {
    const prevItems = fileMap.get(cssFilePath);
    const toBeRemovedVariables = new Set(prevItems.map((item) => item.label));
    fileMap.delete(cssFilePath);
    let i = 0;
    for (const variableName of toBeRemovedVariables) {
        variableMap.deleteSubTree([variableName, cssFilePath]);
        try {
            if (variableMap.getNode([variableName]).childMap.size === 0) {
                variableMap.deleteSubTree([variableName]);
            }
        }
        catch (err) {
            console.error(err);
        }
    }
    generateCompletionItems();
}
connection.onInitialized(async () => {
    const config = (await connection.workspace.getConfiguration(configurationKey));
    connection.client.register(node_1.DidChangeConfigurationNotification.type);
    targetCssFiles = fb.sync(config.lookupFiles, {
        absolute: true,
        cwd: root,
    });
    targetCssFiles.forEach((cssFilePath) => handleCssFileCreated(cssFilePath));
});
connection.onCompletion((params) => {
    // completion at inputting value
    const { position, textDocument } = params;
    const document = documents.get(textDocument.uri);
    if (!document) {
        return null;
    }
    const text = document.getText();
    let flag = false;
    let reg = /var\([^\)]*$/;
    for (let j = position.character; j >= 0; j--) {
        let curInput = text.slice(document.offsetAt({ line: position.line, character: j }), document.offsetAt(position));
        if (reg.test(curInput)) {
            flag = true;
            break;
        }
    }
    return flag ? completionItems : null;
});
connection.onCompletionResolve((item) => {
    return item;
});
connection.onDefinition((params) => {
    const document = documents.get(params.textDocument.uri);
    if (!document) {
        return null;
    }
    const currentWord = (0, utils_1.getCurrentWord)(document, document.offsetAt(params.position));
    if (!variableMap.root.childMap.has(currentWord)) {
        return null;
    }
    const items = [];
    for (const node of variableMap.root.childMap
        .get(currentWord)
        .childMap.values()) {
        items.push(...node.value);
    }
    return items.map((item) => {
        const range = item.data.range;
        const source = item.data.filePath;
        const start = {
            line: range.start.line - 1,
            character: range.start.column - 1,
        };
        const end = {
            line: range.end.line - 1,
            character: range.end.column - 1,
        };
        return node_1.Location.create((0, utils_1.filePathToUri)(source), {
            start,
            end,
        });
    });
});
connection.onDidChangeWatchedFiles(({ changes }) => {
    for (const { type, uri } of changes) {
        switch (type) {
            case node_1.FileChangeType.Created:
                handleCssFileCreated((0, utils_1.uriToFilePath)(uri));
                break;
            case node_1.FileChangeType.Changed:
                handleCssFileChanged((0, utils_1.uriToFilePath)(uri));
                break;
            case node_1.FileChangeType.Deleted:
                handleCssFileDeleted((0, utils_1.uriToFilePath)(uri));
                break;
        }
    }
});
connection.onDidChangeConfiguration(async (params) => {
    const config = (await connection.workspace.getConfiguration(configurationKey));
    const prevCssFiles = [...targetCssFiles];
    targetCssFiles = fb.sync(config.lookupFiles, {
        absolute: true,
        cwd: root,
    });
    const addedFiles = targetCssFiles.filter((file) => !prevCssFiles.includes(file));
    const removedFiles = prevCssFiles.filter((file) => !targetCssFiles.includes(file));
    for (const file of addedFiles) {
        handleCssFileCreated(file);
    }
    for (const file of removedFiles) {
        handleCssFileDeleted(file);
    }
});
documents.listen(connection);
connection.listen();
//# sourceMappingURL=server.js.map