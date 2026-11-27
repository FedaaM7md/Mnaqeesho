import fs from 'node:fs';
import path from 'node:path';

/**
 * A deliberately small template engine.
 *
 * Supported syntax:
 *   {{name}}                 escaped value
 *   {{{name}}}               raw value (trusted HTML only)
 *   {{#if value}}...{{else}}...{{/if}}
 *   {{#unless value}}...{{else}}...{{/unless}}
 *   {{#each list}}...{{else}}...{{/each}}   (arrays and plain objects)
 *   {{@index}} {{@key}} {{@first}} {{@last}} {{@root.some.path}}
 *   {{> partial-name}}       compile-time include from src/templates/partials
 *   {{! comment }}
 *
 * Values are looked up through the scope chain, so an item inside {{#each}}
 * can still read site- and page-level values.
 */

const ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ESCAPES[character]);
}

function tokenize(source) {
  const tokens = [];
  const pattern = /\{\{\{([\s\S]+?)\}\}\}|\{\{([\s\S]+?)\}\}/g;
  let cursor = 0;
  let match;

  while ((match = pattern.exec(source)) !== null) {
    if (match.index > cursor) {
      tokens.push({ type: 'text', value: source.slice(cursor, match.index) });
    }
    if (typeof match[1] === 'string') {
      tokens.push({ type: 'raw', expression: match[1].trim() });
    } else {
      tokens.push({ type: 'tag', expression: match[2].trim() });
    }
    cursor = pattern.lastIndex;
  }

  if (cursor < source.length) {
    tokens.push({ type: 'text', value: source.slice(cursor) });
  }

  return tokens;
}

function parse(source) {
  const root = { type: 'root', children: [] };
  const stack = [{ node: root, children: root.children, inElse: false }];
  const tokens = tokenize(source);

  for (const token of tokens) {
    const frame = stack[stack.length - 1];

    if (token.type === 'text') {
      frame.children.push({ type: 'text', value: token.value });
      continue;
    }

    if (token.type === 'raw') {
      frame.children.push({ type: 'raw', expression: token.expression });
      continue;
    }

    const expression = token.expression;

    if (!expression || expression.startsWith('!')) {
      continue;
    }

    if (expression.startsWith('#')) {
      const parts = expression.slice(1).trim().split(/\s+/);
      const kind = parts.shift();
      if (!['if', 'unless', 'each'].includes(kind)) {
        throw new Error(`Unsupported block helper: ${kind}`);
      }
      const node = {
        type: 'block',
        kind,
        expression: parts.join(' ').trim(),
        children: [],
        inverse: null
      };
      frame.children.push(node);
      stack.push({ node, children: node.children, inElse: false });
      continue;
    }

    if (expression === 'else') {
      if (!frame.node || frame.node.type !== 'block') {
        throw new Error('{{else}} used outside a block');
      }
      frame.inElse = true;
      frame.node.inverse = [];
      frame.children = frame.node.inverse;
      continue;
    }

    if (expression.startsWith('/')) {
      const closing = expression.slice(1).trim();
      if (stack.length === 1 || frame.node.kind !== closing) {
        throw new Error(`Mismatched closing block: ${expression}`);
      }
      stack.pop();
      continue;
    }

    frame.children.push({ type: 'var', expression });
  }

  if (stack.length !== 1) {
    throw new Error(`Unclosed block: ${stack[stack.length - 1].node.kind}`);
  }

  return root;
}

function isTruthy(value) {
  if (value === false || value === null || value === undefined || value === '') {
    return false;
  }
  if (Array.isArray(value)) {
    return value.length > 0;
  }
  return true;
}

function parseLiteral(expression) {
  if (expression === 'true') return true;
  if (expression === 'false') return false;
  if (expression === 'null') return null;
  if (expression === 'undefined') return undefined;
  if (/^-?\d+(\.\d+)?$/.test(expression)) return Number(expression);
  if (
    (expression.startsWith('"') && expression.endsWith('"')) ||
    (expression.startsWith("'") && expression.endsWith("'"))
  ) {
    return expression.slice(1, -1);
  }
  return { path: expression };
}

function readPath(object, segments) {
  let value = object;
  for (const segment of segments) {
    if (value === null || value === undefined) return undefined;
    value = value[segment];
  }
  return value;
}

function lookup(expression, scope) {
  if (expression === 'this' || expression === '.') {
    return scope.data;
  }

  const literal = parseLiteral(expression);
  if (typeof literal !== 'object' || literal === null) {
    return literal;
  }

  let pathExpression = literal.path;
  let depth = 0;
  while (pathExpression.startsWith('../')) {
    depth += 1;
    pathExpression = pathExpression.slice(3);
  }

  if (pathExpression.startsWith('@')) {
    const parts = pathExpression.slice(1).split('.');
    const key = parts.shift();
    if (key === 'root') {
      let value = scope.root;
      for (const segment of parts) {
        if (value === null || value === undefined) return undefined;
        value = value[segment];
      }
      return value;
    }
    let current = scope;
    while (current && current.meta[key] === undefined) {
      current = current.parent;
    }
    return current ? readPath(current.meta[key], parts) : undefined;
  }

  const parts = pathExpression.split('.');
  let current = scope;
  for (let index = 0; index < depth && current.parent; index += 1) {
    current = current.parent;
  }

  const first = parts[0];
  while (current) {
    if (current.data !== null && current.data !== undefined && typeof current.data === 'object') {
      if (Object.prototype.hasOwnProperty.call(current.data, first)) {
        return readPath(current.data, parts);
      }
    }
    current = current.parent;
  }

  return undefined;
}

function renderNodes(nodes, scope) {
  let output = '';
  for (const node of nodes) {
    if (node.type === 'text') {
      output += node.value;
      continue;
    }

    if (node.type === 'var') {
      const value = lookup(node.expression, scope);
      output += value === null || value === undefined ? '' : escapeHtml(value);
      continue;
    }

    if (node.type === 'raw') {
      const value = lookup(node.expression, scope);
      output += value === null || value === undefined ? '' : String(value);
      continue;
    }

    if (node.type === 'block') {
      const value = lookup(node.expression, scope);

      if (node.kind === 'if' || node.kind === 'unless') {
        const pass = node.kind === 'if' ? isTruthy(value) : !isTruthy(value);
        const children = pass ? node.children : node.inverse;
        if (children) {
          output += renderNodes(children, scope);
        }
        continue;
      }

      if (node.kind === 'each') {
        if (Array.isArray(value) && value.length > 0) {
          value.forEach((item, index) => {
            output += renderNodes(node.children, {
              data: item,
              meta: {
                index,
                key: index,
                first: index === 0,
                last: index === value.length - 1
              },
              root: scope.root,
              parent: scope
            });
          });
        } else if (value && typeof value === 'object' && Object.keys(value).length > 0) {
          const entries = Object.entries(value);
          entries.forEach(([key, item], index) => {
            output += renderNodes(node.children, {
              data: item,
              meta: {
                index,
                key,
                first: index === 0,
                last: index === entries.length - 1
              },
              root: scope.root,
              parent: scope
            });
          });
        } else if (node.inverse) {
          output += renderNodes(node.inverse, scope);
        }
      }
    }
  }
  return output;
}

export function createTemplateEngine({ templatesRoot }) {
  const partialsRoot = path.join(templatesRoot, 'partials');
  const compiled = new Map();

  function readFile(file) {
    return fs.readFileSync(file, 'utf8');
  }

  function expandIncludes(source, chain = []) {
    return source.replace(/\{\{>\s*([a-zA-Z0-9_\-/]+)\s*\}\}/g, (_match, name) => {
      if (chain.includes(name)) {
        throw new Error(`Circular partial include: ${[...chain, name].join(' -> ')}`);
      }
      const file = path.join(partialsRoot, `${name}.html`);
      if (!file.startsWith(partialsRoot)) {
        throw new Error(`Invalid partial path: ${name}`);
      }
      if (!fs.existsSync(file)) {
        throw new Error(`Missing partial: ${name} (${file})`);
      }
      return expandIncludes(readFile(file), [...chain, name]);
    });
  }

  function compileFile(file) {
    if (compiled.has(file)) return compiled.get(file);
    const source = expandIncludes(readFile(file));
    const tree = parse(source);
    compiled.set(file, tree);
    return tree;
  }

  function resolveTemplate(name) {
    const file = path.resolve(templatesRoot, name);
    if (!file.startsWith(path.resolve(templatesRoot))) {
      throw new Error(`Template escapes the templates folder: ${name}`);
    }
    return file;
  }

  return {
    render(templateName, context) {
      const tree = compileFile(resolveTemplate(templateName));
      const scope = { data: context, meta: {}, root: context, parent: null };
      return renderNodes(tree.children, scope);
    },
    renderString(source, context) {
      const tree = parse(expandIncludes(source));
      const scope = { data: context, meta: {}, root: context, parent: null };
      return renderNodes(tree.children, scope);
    }
  };
}
