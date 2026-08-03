/**
 * Mechanical port of legacy Summernote core JS → TypeScript without jQuery.
 */
import fs from 'fs';
import path from 'path';

const root = path.resolve(import.meta.dirname, '..');

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function stripJqueryImport(src) {
  return src.replace(/import\s+\$\s+from\s+['"]jquery['"];\r?\n?/g, '');
}

function convertDom(src) {
  let s = stripJqueryImport(src);
  s = s.replace(
    /return node && \$\(node\)\.hasClass\('note-editable'\);/g,
    "return !!(node && node.nodeType === 1 && (node).classList.contains('note-editable'));",
  );
  s = s.replace(
    /return node && \$\(node\)\.hasClass\('note-control-sizing'\);/g,
    "return !!(node && node.nodeType === 1 && (node).classList.contains('note-control-sizing'));",
  );
  s = s.replace(
    /const wrapper = \$\('<' \+ wrapperName \+ '>'\)\[0\];/g,
    'const wrapper = document.createElement(wrapperName);',
  );
  s = s.replace(
    /\$\.each\(aChild, function\(idx, child\) \{/g,
    'Array.from(aChild).forEach(function(child, idx) {',
  );
  // value/html accept Element | HTMLElement
  s = s.replace(
    /function value\(\$node, stripLinebreaks\) \{\r?\n\s*const val = isTextarea\(\$node\[0\]\) \? \$node\.val\(\) : \$node\.html\(\);/g,
    `function value(node, stripLinebreaks) {
  const el = node && node.nodeType ? node : (node && node[0]);
  const val = isTextarea(el) ? (el).value : (el).innerHTML;`,
  );
  s = s.replace(
    /function html\(\$node, isNewlineOnBlock\) \{\r?\n\s*let markup = value\(\$node\);/g,
    `function html(node, isNewlineOnBlock) {
  let markup = value(node);`,
  );
  s = s.replace(
    /function posFromPlaceholder\(placeholder\) \{\r?\n\s*const \$placeholder = \$\(placeholder\);\r?\n\s*const pos = \$placeholder\.offset\(\);\r?\n\s*const height = \$placeholder\.outerHeight\(true\); \/\/ include margin\r?\n\r?\n\s*return \{\r?\n\s*left: pos\.left,\r?\n\s*top: pos\.top \+ height,\r?\n\s*\};\r?\n\}/g,
    `function posFromPlaceholder(placeholder) {
  const el = placeholder.nodeType ? placeholder : placeholder;
  const rect = el.getBoundingClientRect();
  const style = window.getComputedStyle(el);
  const marginBottom = parseFloat(style.marginBottom) || 0;
  return {
    left: rect.left + window.scrollX,
    top: rect.top + window.scrollY + rect.height + marginBottom,
  };
}`,
  );
  s = s.replace(
    /function attachEvents\(\$node, events\) \{\r?\n\s*Object\.keys\(events\)\.forEach\(function\(key\) \{\r?\n\s*\$node\.on\(key, events\[key\]\);\r?\n\s*\}\);\r?\n\}/g,
    `function attachEvents(node, events) {
  const el = node.nodeType ? node : node;
  Object.keys(events).forEach(function(key) {
    const handler = events[key];
    // support namespaced multi-events like "keyup keydown"
    key.split(' ').forEach(function(evt) {
      const type = evt.split('.')[0];
      el.addEventListener(type, handler);
    });
    el._snEvents = el._snEvents || {};
    el._snEvents[key] = handler;
  });
}`,
  );
  s = s.replace(
    /function detachEvents\(\$node, events\) \{\r?\n\s*Object\.keys\(events\)\.forEach\(function\(key\) \{\r?\n\s*\$node\.off\(key, events\[key\]\);\r?\n\s*\}\);\r?\n\}/g,
    `function detachEvents(node, events) {
  const el = node.nodeType ? node : node;
  Object.keys(events).forEach(function(key) {
    const handler = (el._snEvents && el._snEvents[key]) || events[key];
    key.split(' ').forEach(function(evt) {
      const type = evt.split('.')[0];
      el.removeEventListener(type, handler);
    });
    if (el._snEvents) delete el._snEvents[key];
  });
}`,
  );
  // Fix imports to .ts style (keep relative)
  s = s.replace(/from '\.\/func'/g, "from './func'");
  s = s.replace(/from '\.\/lists'/g, "from './lists'");
  s = s.replace(/from '\.\/env'/g, "from './env'");
  // default export → named + default for TS interop
  return s;
}

function convertRange(src) {
  let s = stripJqueryImport(src);
  s = s.replace(
    /const height = \$\(container\)\.height\(\);/g,
    'const height = (container).clientHeight;',
  );
  s = s.replace(
    /\$\.each\(nodes, function\(idx, node\) \{/g,
    'nodes.forEach(function(node, idx) {',
  );
  s = s.replace(
    /\$\.each\(emptyParents, function\(idx, node\) \{/g,
    'emptyParents.forEach(function(node, idx) {',
  );
  s = s.replace(
    /const contentsContainer = \$\('<div><\/div>'\)\.html\(markup\)\[0\];/g,
    `const contentsContainer = document.createElement('div');
    contentsContainer.innerHTML = markup;`,
  );
  return s;
}

function convertFunc(src) {
  let s = stripJqueryImport(src);
  s = s.replace(
    /const \$document = \$\(document\);\r?\n\s*if \(!rect\) \{\r?\n\s*return \{\r?\n\s*top: 0,\r?\n\s*left: 0,\r?\n\s*width: 0,\r?\n\s*height: 0,\r?\n\s*\};\r?\n\s*\}\r?\n\r?\n\s*return \{\r?\n\s*top: rect\.top \+ \$document\.scrollTop\(\),\r?\n\s*left: rect\.left \+ \$document\.scrollLeft\(\),\r?\n\s*width: rect\.right - rect\.left,\r?\n\s*height: rect\.bottom - rect\.top,\r?\n\s*\};/g,
    `if (!rect) {
    return {
      top: 0,
      left: 0,
      width: 0,
      height: 0,
    };
  }

  return {
    top: rect.top + window.scrollY,
    left: rect.left + window.scrollX,
    width: rect.right - rect.left,
    height: rect.bottom - rect.top,
  };`,
  );
  return s;
}

function convertEnv(src) {
  let s = stripJqueryImport(src);
  s = s.replace(
    /return \(\$\.inArray\(fontName\.toLowerCase\(\), genericFontFamilies\) === -1\) \? `'\$\{fontName\}'` : fontName;/g,
    "return (genericFontFamilies.indexOf(fontName.toLowerCase()) === -1) ? `'${fontName}'` : fontName;",
  );
  // MaxTouchPoints → maxTouchPoints
  s = s.replace(/navigator\.MaxTouchPoints/g, '(navigator).maxTouchPoints');
  s = s.replace(/navigator\.msMaxTouchPoints/g, '(navigator).msMaxTouchPoints');
  return s;
}

function convertAsync(src) {
  return `/**
 * read contents of file as data URL
 */
export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => resolve(event.target.result);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

/**
 * create HTMLImageElement from url
 */
export function createImage(url) {
  return new Promise((resolve, reject) => {
    const img = document.createElement('img');
    img.style.display = 'none';
    const onLoad = () => {
      img.removeEventListener('error', onError);
      resolve(img);
    };
    const onError = () => {
      img.removeEventListener('load', onLoad);
      img.remove();
      reject(img);
    };
    img.addEventListener('load', onLoad, { once: true });
    img.addEventListener('error', onError, { once: true });
    document.body.appendChild(img);
    img.src = url;
  });
}
`;
}

const files = [
  ['legacy/js/core/func.js', 'src/core/func.ts', convertFunc],
  ['legacy/js/core/lists.js', 'src/core/lists.ts', (s) => s],
  ['legacy/js/core/key.js', 'src/core/key.ts', (s) => s],
  ['legacy/js/core/env.js', 'src/core/env.ts', convertEnv],
  ['legacy/js/core/async.js', 'src/core/async.ts', convertAsync],
  ['legacy/js/core/dom.js', 'src/core/dom.ts', convertDom],
  ['legacy/js/core/range.js', 'src/core/range.ts', convertRange],
];

for (const [from, to, convert] of files) {
  const absFrom = path.join(root, from);
  const absTo = path.join(root, to);
  ensureDir(path.dirname(absTo));
  let src = fs.readFileSync(absFrom, 'utf8');
  src = convert(src);
  // soften default exports for TS: keep as-is (export default)
  // add // @ts-nocheck for large mechanical ports initially
  if (to.endsWith('dom.ts') || to.endsWith('range.ts')) {
    src = '// @ts-nocheck\n' + src;
  }
  fs.writeFileSync(absTo, src);
  console.log('ported', to);
}

console.log('core port done');
