const fs = require('fs');
const path = require('path');
const espree = require(path.resolve(__dirname, '../node_modules/espree'));
const eslintScope = require(path.resolve(__dirname, '../node_modules/eslint-scope'));

const srcRoot = path.resolve(__dirname, '../src');

function collectFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, out);
    } else if (entry.isFile() && /\.(js|jsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

const builtins = new Set([
  'window', 'document', 'console', 'Math', 'Number', 'String', 'Boolean', 'Array', 'Object',
  'JSON', 'Date', 'Promise', 'Set', 'Map', 'WeakMap', 'WeakSet', 'Symbol', 'Error', 'TypeError',
  'RangeError', 'SyntaxError', 'RegExp', 'parseInt', 'parseFloat', 'isNaN', 'isFinite',
  'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame',
  'cancelAnimationFrame', 'queueMicrotask', 'fetch', 'alert', 'confirm', 'prompt',
  'localStorage', 'sessionStorage', 'navigator', 'location', 'history', 'screen',
  'URL', 'URLSearchParams', 'Blob', 'FileReader', 'FormData', 'Event', 'CustomEvent',
  'KeyboardEvent', 'MouseEvent', 'HTMLElement', 'Element', 'Node', 'DOMParser', 'XMLSerializer',
  'encodeURIComponent', 'decodeURIComponent', 'encodeURI', 'decodeURI', 'undefined', 'NaN',
  'Infinity', 'Intl', 'AbortController', 'Headers', 'Request', 'Response', 'File', 'atob', 'btoa',
  'Image', 'Audio', 'Video', 'CanvasRenderingContext2D', 'ResizeObserver', 'IntersectionObserver',
  'MutationObserver', 'WebSocket', 'Worker', 'crypto', 'performance', 'process', 'globalThis',
  'structuredClone', 'TextEncoder', 'TextDecoder', 'Uint8Array', 'ArrayBuffer', 'DataView',
  'ReadableStream', 'WritableStream', 'ClipboardEvent', 'ClipboardItem', 'matchMedia',
  'getComputedStyle', 'scrollTo', 'open', 'close', 'print', 'focus', 'blur', 'arguments',
  'caches', 'SpeechSynthesisUtterance', 'global',
]);

// Pre-existing legacy undefs outside Orders/Takeoff (tracked to fix in Modules 2, 7, 8)
const KNOWN_BASELINE = new Set([
  'frontend/src/pages/ProductsPage.jsx:currentUser',
  'frontend/src/pages/SalesTracker.jsx:setDivision',
  'frontend/src/pages/SalesTracker.jsx:refreshData',
  'frontend/src/pages/TicketLoggerPage.jsx:MapPin',
  'frontend/src/pages/TicketLoggerPage.jsx:Tag',
  'frontend/src/pages/projects/ProjectList.jsx:setSearchQuery',
]);

function walkAst(node, visitors) {
  if (!node || typeof node !== 'object') return;
  if (node.type && visitors[node.type]) visitors[node.type](node);
  for (const key of Object.keys(node)) {
    if (key === 'parent') continue;
    const val = node[key];
    if (Array.isArray(val)) val.forEach(c => walkAst(c, visitors));
    else if (val && typeof val === 'object' && val.type) walkAst(val, visitors);
  }
}

const files = collectFiles(srcRoot).sort();
let totalErrors = 0;

for (const fp of files) {
  const code = fs.readFileSync(fp, 'utf8');
  const ast = espree.parse(code, {
    ecmaVersion: 'latest',
    sourceType: 'module',
    ecmaFeatures: { jsx: true },
    loc: true,
    range: true,
  });

  const scopeManager = eslintScope.analyze(ast, {
    ecmaVersion: 2024,
    sourceType: 'module',
    ecmaFeatures: { jsx: true },
  });

  const relNorm = path.relative(path.resolve(__dirname, '../..'), fp).replace(/\\/g, '/');
  const fileUnresolved = [];
  for (const ref of scopeManager.globalScope.through) {
    const id = ref.identifier;
    // Skip `typeof foo` checks
    const parent = id.parent;
    if (parent && parent.type === 'UnaryExpression' && parent.operator === 'typeof') continue;
    if (!builtins.has(id.name) && !KNOWN_BASELINE.has(`${relNorm}:${id.name}`)) {
      fileUnresolved.push({
        line: id.loc.start.line,
        col: id.loc.start.column + 1,
        name: id.name,
        kind: 'JS',
      });
    }
  }

  const declaredAll = new Set();
  for (const scope of scopeManager.scopes) {
    for (const v of scope.variables) declaredAll.add(v.name);
  }
  walkAst(ast, {
    JSXOpeningElement(node) {
      let n = node.name;
      while (n && n.type === 'JSXMemberExpression') n = n.object;
      if (n && n.type === 'JSXIdentifier' && /^[A-Z]/.test(n.name)) {
        if (!declaredAll.has(n.name) && !builtins.has(n.name) && !KNOWN_BASELINE.has(`${relNorm}:${n.name}`)) {
          fileUnresolved.push({
            line: n.loc.start.line,
            col: n.loc.start.column + 1,
            name: n.name,
            kind: 'JSX',
          });
        }
      }
    },
  });

  if (fileUnresolved.length > 0) {
    const rel = path.relative(path.resolve(__dirname, '../..'), fp);
    console.log('===', rel);
    for (const e of fileUnresolved) {
      console.log(`  L${e.line}:${e.col} [${e.kind}] ${e.name} is not defined`);
      totalErrors++;
    }
  }
}

console.log(`Checked ${files.length} files. TOTAL AST (JS + JSX) undefined errors: ${totalErrors}`);
process.exit(totalErrors > 0 ? 1 : 0);
