"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
class TreeCacheNode {
    constructor(value) {
        this.value = value;
        this.childMap = new Map();
    }
    has(keys, index) {
        const currentKey = keys[index];
        if (index === keys.length - 1) {
            // last level
            if (this.childMap.has(currentKey)) {
                return true;
            }
            else {
                return false;
            }
        }
        else {
            // not last level
            if (this.childMap.has(currentKey)) {
                return this.childMap.get(currentKey).has(keys, index + 1);
            }
            else {
                return false;
            }
        }
    }
    get(keys, index) {
        const currentKey = keys[index];
        if (index === keys.length - 1) {
            // last level
            if (this.childMap.has(currentKey)) {
                return this.childMap.get(currentKey).value;
            }
            else {
                return undefined;
            }
        }
        else {
            // not last level
            if (this.childMap.has(currentKey)) {
                return this.childMap.get(currentKey).get(keys, index + 1);
            }
            else {
                return undefined;
            }
        }
    }
    getNode(keys, index) {
        const currentKey = keys[index];
        if (index === keys.length - 1) {
            if (this.childMap.has(currentKey)) {
                return this.childMap.get(currentKey);
            }
            else {
                return null;
            }
        }
        else {
            if (this.childMap.has(currentKey)) {
                return this.childMap.get(currentKey).getNode(keys, index + 1);
            }
            else {
                return null;
            }
        }
    }
    set(keys, value, index) {
        const currentKey = keys[index];
        if (index === keys.length - 1) {
            // last level
            if (!this.childMap.has(currentKey)) {
                this.childMap.set(currentKey, new TreeCacheNode(value));
            }
            else {
                this.childMap.get(currentKey).value = value;
            }
        }
        else {
            // not last level
            if (!this.childMap.has(currentKey)) {
                const emptyNode = new TreeCacheNode(null);
                this.childMap.set(currentKey, emptyNode);
                emptyNode.set(keys, value, index + 1);
            }
            else {
                this.childMap.get(currentKey).set(keys, value, index + 1);
            }
        }
    }
    delete(keys, index) {
        const currentKey = keys[index];
        if (!this.childMap.has(currentKey)) {
            return;
        }
        if (index === keys.length - 1) {
            // last level
            const node = this.childMap.get(currentKey);
            if (node.childMap.size === 0) {
                // leaf
                this.childMap.delete(currentKey);
            }
            else {
                node.value = null;
            }
        }
        else {
            // not last level
            this.childMap.get(currentKey).delete(keys, index + 1);
        }
    }
    deleteSubTree(keys, index) {
        const currentKey = keys[index];
        if (!this.childMap.has(currentKey)) {
            return;
        }
        if (index === keys.length - 1) {
            this.childMap.delete(currentKey);
        }
        else {
            this.childMap.get(currentKey).deleteSubTree(keys, index + 1);
        }
    }
}
class TreeCache {
    constructor() {
        this.root = new TreeCacheNode(null);
    }
    has(keys) {
        return this.root.has(keys, 0);
    }
    get(keys) {
        return this.root.get(keys, 0);
    }
    getNode(keys) {
        return this.root.getNode(keys, 0);
    }
    set(keys, value) {
        this.root.set(keys, value, 0);
    }
    delete(keys) {
        this.root.delete(keys, 0);
    }
    deleteSubTree(keys) {
        this.root.deleteSubTree(keys, 0);
    }
    clear() {
        this.root = new TreeCacheNode(null);
    }
}
exports.default = TreeCache;
//# sourceMappingURL=TreeCache.js.map