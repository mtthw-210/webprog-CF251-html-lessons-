/* Sprite-font text renderer.
   Replaces every text node on the page with glyphs cut from the sprite sheets,
   and keeps doing so for text that other scripts change later (clock, "Copied!", ...). */
(function () {
  'use strict';

  /* ---- glyph atlas (measured from the sheet: x, width) ---------------------- */
  // Each row: [baselineRow, firstChars-in-order, [[x0,x1], ...]]
  // baselineRow = sheet y of the shadow row under the letters' bodies.
  var ROWS = [
    { base: 8,  chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
      x: [[0,8],[12,18],[22,29],[33,40],[44,50],[54,60],[64,71],[75,82],[86,88],[92,97],[101,107],[111,117],[121,131],[135,142],[146,154],[158,164],[168,176],[180,186],[190,196],[200,206],[210,217],[221,229],[233,243],[247,254],[258,266],[270,276]] },
    { base: 21, chars: 'abcdefghijklmnopqrstuvwxyz\u00e9',
      x: [[0,6],[10,16],[20,25],[29,35],[39,45],[49,54],[57,63],[67,73],[77,79],[83,86],[90,95],[99,101],[105,115],[119,125],[129,135],[139,145],[149,155],[159,163],[167,172],[176,181],[185,191],[195,201],[205,215],[219,225],[229,235],[239,244],[248,254]] },
    { base: 36, chars: '0123456789',
      x: [[0,7],[11,15],[19,26],[30,37],[41,48],[52,59],[63,70],[74,81],[85,92],[96,103]] },
    { base: 36, chars: 'BOLD0123456789',   // bold numerals (stored under "b0".."b9")
      names: ['b0','b1','b2','b3','b4','b5','b6','b7','b8','b9'],
      x: [[107,114],[118,123],[127,134],[138,145],[149,156],[160,167],[171,178],[182,189],[193,200],[204,211]] },
    { base: 48, names: ['LV','HP','MP','b/','b:'],
      x: [[0,15],[19,35],[39,55],[59,63],[67,70]] },
    { base: 62, chars: '!@\u00a3$%^&*()_+-=[]{};\'\\:"|,./',
      x: [[0,2],[6,15],[19,26],[30,36],[40,49],[53,59],[63,71],[75,81],[85,89],[93,97],[101,108],[112,118],[122,126],[130,137],[141,144],[148,151],[155,159],[163,167],[171,174],[178,181],[185,190],[194,196],[200,205],[209,211],[215,218],[222,224],[228,233]] },
    { base: 76, chars: '<>?~`#',
      x: [[0,5],[9,15],[18,23],[27,34],[38,41],[45,54]] }
  ];

  var ATLAS = {};
  ROWS.forEach(function (r) {
    r.x.forEach(function (span, i) {
      var key = r.names ? r.names[i] : r.chars.charAt(i);
      ATLAS[key] = { x: span[0], w: span[1] - span[0], y: r.base - 9 };   // y = top of 12-row box
    });
  });

  /* characters that have no glyph of their own are mapped to a close one */
  var ALIAS = { '\u2014': '-', '\u2013': '-', '\u2212': '-', '\u2018': "'", '\u2019': "'",
                '\u201c': '"', '\u201d': '"', '\u00a0': ' ', '\u2026': '...' };

  /* ---- colour selection ---------------------------------------------------- */
  // First match walking up from the text wins. Add your own rules here.
  var COLOR_RULES = [
    ['ff7-yellow', 'yellow'],
    ['text-warning', 'yellow'],
    ['text-danger', 'red'],
    ['ff7-red', 'red'],
    ['ff7-cyan', 'blue'],
    ['text-info', 'blue'],
    ['text-secondary', 'grey'],
    ['text-muted', 'grey'],
    ['ff7-grey', 'grey']
  ];
  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TITLE: 1, TEXTAREA: 1, OPTION: 1, HEAD: 1 };

  function pickColor(node) {
    for (var el = node.parentElement; el && el !== document.documentElement; el = el.parentElement) {
      var forced = el.getAttribute && el.getAttribute('data-sf-color');
      if (forced) return forced;
      for (var i = 0; i < COLOR_RULES.length; i++) {
        if (el.classList.contains(COLOR_RULES[i][0])) return COLOR_RULES[i][1];
      }
    }
    return 'white';
  }
  function wantsBold(node) {
    for (var el = node.parentElement; el; el = el.parentElement) {
      if (el.hasAttribute && el.hasAttribute('data-sf-digits')) return el.getAttribute('data-sf-digits') === 'bold';
    }
    return false;
  }

  /* ---- building glyph elements --------------------------------------------- */
  function glyph(key) {
    var g = ATLAS[key];
    var i = document.createElement('i');
    i.className = 'sf-g';
    i.setAttribute('aria-hidden', 'true');
    i.style.setProperty('--gx', g.x);
    i.style.setProperty('--gw', g.w);
    i.style.setProperty('--gy', g.y);
    return i;
  }

  function keyFor(ch, bold) {
    if (ALIAS[ch] !== undefined && ALIAS[ch].length === 1) ch = ALIAS[ch];
    if (bold) {
      if (ch >= '0' && ch <= '9') return 'b' + ch;
      if (ch === '/') return 'b/';
      if (ch === ':') return 'b:';
    }
    return ATLAS[ch] ? ch : null;
  }

  function buildWord(word, bold, ligature) {
    var span = document.createElement('span');
    span.className = 'sf-word';
    if (ligature && ATLAS[ligature]) { span.appendChild(glyph(ligature)); return span; }
    for (var i = 0; i < word.length; i++) {
      var ch = word.charAt(i);
      var k = keyFor(ch, bold);
      if (k) { span.appendChild(glyph(k)); }
      else {                                    // unknown character: keep it as ordinary text
        var t = document.createElement('span');
        t.textContent = ch; t.setAttribute('aria-hidden', 'true');
        span.appendChild(t);
      }
    }
    return span;
  }

  function spacer() {            // a word-space at the edge of a text node (next to <strong>, <span>, ...)
    var sp = document.createElement('span');
    sp.className = 'sf-sp'; sp.setAttribute('aria-hidden', 'true');
    return sp;
  }

  function convertText(node) {
    var raw = node.nodeValue;
    if (!raw || !/\S/.test(raw)) return;            // leave pure whitespace alone
    var parent = node.parentNode;
    if (!parent || SKIP_TAGS[parent.nodeName] || (parent.closest && parent.closest('.sf-run, [data-sf-skip]'))) return;

    // expand multi-char aliases (e.g. ellipsis) before splitting
    var text = raw.replace(/[\u2026]/g, '...');
    var trimmed = text.trim();
    var ligature = null;
    if ((trimmed === 'LV' || trimmed === 'HP' || trimmed === 'MP') && parent.classList && parent.classList.contains('ff7-cyan')) {
      ligature = trimmed;
    }
    var bold = wantsBold(node);

    var run = document.createElement('span');
    run.className = 'sf-run sf-c-' + (ligature ? 'white' : pickColor(node));
    var sr = document.createElement('span');
    sr.className = 'sf-sr';
    sr.textContent = raw;                           // real text stays for screen readers / copy / textContent
    run.appendChild(sr);

    if (/^\s/.test(text) && node.previousSibling) run.appendChild(spacer());
    var words = trimmed.split(/\s+/);
    words.forEach(function (w, idx) {
      run.appendChild(buildWord(w, bold, ligature));
      if (idx < words.length - 1) {
        var sp = document.createElement('span');
        sp.className = 'sf-split'; sp.setAttribute('aria-hidden', 'true'); sp.textContent = ' ';
        run.appendChild(sp);
      }
    });
    if (/\s$/.test(text) && node.nextSibling) run.appendChild(spacer());

    parent.replaceChild(run, node);
  }

  function convertTree(root) {
    if (root.nodeType === 3) { convertText(root); return; }
    if (root.nodeType !== 1 || SKIP_TAGS[root.nodeName]) return;
    if (root.classList && root.classList.contains('sf-run')) return;
    if (root.closest && root.closest('.sf-run, [data-sf-skip]')) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        if (!p || SKIP_TAGS[p.nodeName]) return NodeFilter.FILTER_REJECT;
        if (p.closest && p.closest('.sf-run, [data-sf-skip]')) return NodeFilter.FILTER_REJECT;
        return /\S/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var list = [], n;
    while ((n = walker.nextNode())) list.push(n);
    list.forEach(convertText);
  }

  /* ---- keep up with text other scripts change ------------------------------ */
  var observer = new MutationObserver(function (muts) {
    observer.disconnect();
    muts.forEach(function (m) {
      if (m.type === 'childList') m.addedNodes.forEach(convertTree);
      else if (m.type === 'characterData') convertText(m.target);
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  });

  function start() {
    convertTree(document.body);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    document.documentElement.classList.add('sf-ready');
  }

  // Preload sheets so text never flashes blank
  ['', '--yellow', '--red', '--grey', '--blue'].forEach(function (c) {
    var im = new Image(); im.src = 'assets/font/font-spritesheet' + c + '.png';
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();