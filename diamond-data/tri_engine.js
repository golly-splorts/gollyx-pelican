// Loads the Diamond Cup simulator (tri_life.js) in Node with stub browser objects and exposes its GOL object.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const TRI_LIFE = path.join(__dirname, '..', 'gollyx-diamond-pelican', 'pelican', 'content', 'simulator', 'tri_life.js');

function stubCanvas() {
  const ctx = {
    fillStyle: '#000000',
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: () => {},
  };
  // The browser normalizes opaque colors to #rrggbb; the stub keeps what it is given
  return { attrs: {}, width: 0, height: 0, getContext: () => ctx, setAttribute(k, v) { this.attrs[k] = v; this[k] = v; } };
}

// Returns a fresh GOL from tri_life.js, with the page URL's query string set to `query` (such as "?b=2&s=23")
function loadGOL(query = '', file = TRI_LIFE) {
  const src = fs.readFileSync(file, 'utf8');
  const hook = "  GOL.helpers.registerEvent(window, 'load', function () {";
  if (!src.includes(hook)) throw new Error('tri_life.js load hook not found');
  const canvas = stubCanvas();
  const elements = {};
  const sandbox = {
    console,
    navigator: { userAgent: 'node' },
    window: { location: { href: 'http://localhost/simulator/index.html' + query }, addEventListener: () => {} },
    document: {
      getElementById: (id) => (id === 'canvas' ? canvas : (elements[id] = elements[id] || { innerHTML: '', classList: { add() {}, remove() {} }, style: {} })),
      addEventListener: () => {},
      getElementsByClassName: () => [],
    },
    getBaseApiUrl: () => 'http://localhost:8989',
    getBaseUIUrl: () => 'http://localhost:8000',
    getMapsApiUrl: () => 'http://localhost:8990',
    jsonParse: JSON.parse,
    setTimeout,
  };
  vm.createContext(sandbox);
  vm.runInContext(src.replace(hook, '  globalThis.__TRI_GOL = GOL;\n' + hook), sandbox, { filename: file });
  const GOL = sandbox.__TRI_GOL;
  GOL._canvasStub = canvas;
  return GOL;
}

// A board on the site engine: cols x rows, rule {b: [..], s: [..], c}, cells [[x, y, team], ...]
function newBoard(GOL, cols, rows, rule, cells) {
  GOL.columns = cols;
  GOL.rows = rows;
  if (rule) {
    GOL.ruleParams.b = rule.b.slice();
    GOL.ruleParams.s = rule.s.slice();
    GOL.ruleParams.c = rule.c;
  }
  GOL.listLife.init();
  GOL.listLife.initBuffers();
  for (const [x, y, t] of cells || []) {
    if (!GOL.listLife.isAlive(x, y)) GOL.listLife.addAliveCell(x, y, t);
  }
  return GOL.listLife;
}

module.exports = { TRI_LIFE, loadGOL, newBoard };
