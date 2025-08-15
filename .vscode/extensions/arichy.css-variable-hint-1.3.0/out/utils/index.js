"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isColor = exports.getCurrentWord = exports.filePathToUri = exports.uriToFilePath = exports.markdown = void 0;
const vscode_uri_1 = require("vscode-uri");
const markdown = (strings, ...expArr) => {
    let res = '';
    for (let i = 0; i < strings.length; i++) {
        res += strings[i];
        if (i < expArr.length) {
            res += expArr[i];
        }
    }
    return res.trim();
};
exports.markdown = markdown;
const uriToFilePath = (uri) => {
    const parsedURI = vscode_uri_1.URI.parse(uri);
    if (parsedURI.scheme !== 'file') {
        return '';
    }
    return parsedURI.fsPath;
};
exports.uriToFilePath = uriToFilePath;
const filePathToUri = (path) => {
    return vscode_uri_1.URI.file(path).toString();
};
exports.filePathToUri = filePathToUri;
const getCurrentWord = (document, offset) => {
    const text = document.getText();
    let left = offset;
    let right = offset;
    const check = (char) => {
        let reg = /\S/;
        return reg.test(char) && char !== '(' && char !== ')';
    };
    while (left >= 0 && check(text[left])) {
        left--;
    }
    while (right < text.length && check(text[right])) {
        right++;
    }
    left++;
    right--;
    return text.slice(left, right + 1);
};
exports.getCurrentWord = getCurrentWord;
const isColor = (value) => {
    const rgbaReg = /rgba?\(.*\)/;
    const hexReg = /#[\dabcdef]+/;
    return rgbaReg.test(value) || hexReg.test(value);
};
exports.isColor = isColor;
//# sourceMappingURL=index.js.map