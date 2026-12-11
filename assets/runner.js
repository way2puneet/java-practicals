/* Java Practicals — in-browser Java runner.
   Compiles with the OpenJDK 8 javac (lib/javac8-*.jar) and runs the program on CheerpJ,
   a Java virtual machine that runs inside the browser. Nothing is sent to a server. */
(function () {
  'use strict';
  const CHEERPJ = 'https://cjrtnc.leaningtech.com/5.0/loader.js';
  const scriptSrc = document.currentScript.src;
  const LIB = '/app' + new URL('../lib/', scriptSrc).pathname;
  const JAVAC = LIB + 'javac8-6e5063ed.jar';
  const LAUNCHER = LIB + 'jp-launcher-46be070a.jar';
  const JPFIX = "import java.io.*;\n\n/* Website helper: the browser JVM does not position append-mode streams at the end of\n   the file, so FileOutputStream/FileWriter objects are created through these methods.\n   They behave like the real constructors: append keeps the old contents, otherwise the\n   file is emptied first. */\npublic class JpFix {\n    private static byte[] old(File f, boolean append) {\n        if (!f.isFile()) return null;\n        byte[] data = null;\n        if (append) {\n            try (InputStream in = new FileInputStream(f)) {\n                ByteArrayOutputStream b = new ByteArrayOutputStream();\n                byte[] buf = new byte[8192]; int n;\n                while ((n = in.read(buf)) != -1) b.write(buf, 0, n);\n                data = b.toByteArray();\n            } catch (IOException e) { data = null; }\n        }\n        f.delete();\n        return data;\n    }\n    public static FileOutputStream fos(String name) throws FileNotFoundException { return fos(new File(name), false); }\n    public static FileOutputStream fos(String name, boolean append) throws FileNotFoundException { return fos(new File(name), append); }\n    public static FileOutputStream fos(File f) throws FileNotFoundException { return fos(f, false); }\n    public static FileOutputStream fos(File f, boolean append) throws FileNotFoundException {\n        byte[] data = old(f, append);\n        FileOutputStream out = new FileOutputStream(f);\n        if (data != null) {\n            try { out.write(data); } catch (IOException e) { throw new FileNotFoundException(e.getMessage()); }\n        }\n        return out;\n    }\n    public static FileWriter fw(String name) throws IOException { return fw(new File(name), false); }\n    public static FileWriter fw(String name, boolean append) throws IOException { return fw(new File(name), append); }\n    public static FileWriter fw(File f) throws IOException { return fw(f, false); }\n    public static FileWriter fw(File f, boolean append) throws IOException {\n        byte[] data = old(f, append);\n        FileWriter w = new FileWriter(f);\n        if (data != null) { w.write(new String(data)); w.flush(); }\n        return w;\n    }\n}\n";
  const MARK = '\u0001JPFILE ';
  const SESSION = Date.now().toString(36);
  let ready = null, busy = false, seq = 0;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const escH = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function consoleEl() {
    let c = document.getElementById('console');
    if (!c) { c = document.createElement('pre'); c.id = 'console'; c.hidden = true; document.body.appendChild(c); }
    return c;
  }
  consoleEl();
  window.addEventListener('pageshow', e => { if (e.persisted && ready) location.reload(); });

  function load(status) {
    if (!ready) {
      status('Loading Java… (the first run can take 10–20 seconds)');
      ready = new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = CHEERPJ;
        s.onload = res;
        s.onerror = () => rej(new Error('The Java runtime could not be downloaded. Check the Internet connection and reload the page.'));
        document.head.appendChild(s);
      }).then(() => {
        // a page that holds a Java runtime must not stay in the back/forward cache,
        // otherwise its memory is kept after the student moves to another page
        window.addEventListener('unload', () => {});
        return cheerpjInit({ version: 8, status: 'none' });
      });
      ready.catch(() => { ready = null; });
    }
    return ready;
  }

  // The browser JVM does not move append-mode streams to the end of the file;
  // file streams are therefore opened through JpFix (same behaviour as the JDK).
  function rewrite(src) {
    if (/^\s*package\s+[\w.]+\s*;/m.test(src)) return [src, false];
    let changed = false;
    const out = src
      .replace(/new\s+(?:java\.io\.)?FileOutputStream\s*\(/g, () => { changed = true; return 'JpFix.fos('; })
      .replace(/new\s+(?:java\.io\.)?FileWriter\s*\(/g, () => { changed = true; return 'JpFix.fw('; });
    return [out, changed];
  }

  function parseArgs(s) {
    const out = []; const re = /"([^"]*)"|'([^']*)'|(\S+)/g; let m;
    while ((m = re.exec(s || ''))) out.push(m[1] !== undefined ? m[1] : m[2] !== undefined ? m[2] : m[3]);
    return out;
  }

  /* job: {files:{name:src}, main, args:[], stdin, inputs:{name:text}, outputs:[]}
     ui:  {status(text), live(text), done(result)} */
  async function runJava(job, ui) {
    if (busy) { ui.status('Another program is still running. Wait for it to finish.'); return; }
    busy = true;
    let phaseAt = performance.now(), phase = 'load';
    const slow = setInterval(() => {
      const s = (performance.now() - phaseAt) / 1000;
      if (phase !== 'run' && s > 60) ui.status('This is taking longer than usual. Press Stop to reload the page and try again.');
      if (phase === 'run' && s > 30) ui.status('Still running after ' + Math.round(s) + ' s. If the program has an endless loop or is waiting for more input, press Stop.');
    }, 5000);
    try {
      await load(ui.status);
      const dir = '/files/jp/' + SESSION + '-' + (++seq);
      if (seq === 26) ui.status('Many programs have been run on this page. If Java becomes slow or stops, reload the page.');
      const setup = [], srcs = [];
      let fix = false;
      for (const [p, c] of Object.entries(job.files)) {
        if (!p.endsWith('.java')) continue;
        const [c2, ch] = rewrite(c); fix = fix || ch;
        setup.push('src/' + p + '=' + c2); srcs.push(dir + '/src/' + p);
      }
      if (fix) { setup.push('src/JpFix.java=' + JPFIX); srcs.push(dir + '/src/JpFix.java'); }
      setup.push('stdin.txt=' + (job.stdin || ''));
      for (const [p, c] of Object.entries(job.inputs || {})) setup.push('in/' + p + '=' + c);
      const con = consoleEl();
      con.textContent = '';
      await cheerpjRunMain('JpLauncher', LAUNCHER, '--setup', dir, ...setup);
      con.textContent = '';
      ui.status('Compiling…'); phase = 'compile'; phaseAt = performance.now();
      const t0 = performance.now();
      const rc = await cheerpjRunMain('com.sun.tools.javac.Main', JAVAC, '-nowarn', '-encoding', 'UTF-8', '-d', dir + '/out', ...srcs);
      const compileText = con.textContent.split(dir + '/src/').join('');
      if (rc !== 0) { ui.done({ ok: false, compileText }); return; }
      con.textContent = '';
      ui.status('Running…'); phase = 'run'; phaseAt = performance.now();
      const obs = new MutationObserver(() => ui.live(con.textContent.split('\n' + MARK)[0]));
      obs.observe(con, { childList: true, characterData: true, subtree: true });
      const t1 = performance.now();
      await cheerpjRunMain('JpLauncher', LAUNCHER, dir + '/out', job.main, dir,
        Object.keys(job.inputs || {}).join(','), (job.outputs || []).join(','), ...(job.args || []));
      obs.disconnect();
      const all = con.textContent;
      const k = all.indexOf('\n' + MARK);
      const text = (k < 0 ? all : all.slice(0, k)).replace(/^\tat (sun\.reflect\.|jdk\.internal\.reflect\.|java\.lang\.reflect\.Method\.|JpLauncher\.).*\n?/gm, '');
      const files = [];
      const re = /\u0001JPFILE ([^\n]*)\n([\s\S]*?)\u0001JPFILE END/g; let m;
      while ((m = re.exec(all))) if (m[1] !== 'END') files.push([m[1], m[2]]);
      ui.done({ ok: true, compileText, text, files, ms: Math.round(performance.now() - t1), cms: Math.round(t1 - t0) });
    } catch (e) {
      let msg = (e && e.message) || String(e);
      if (/memory/i.test(msg)) msg = 'The Java in your browser has run out of memory after many runs. Reload the page to continue (code typed on the Compiler page is kept).';
      ui.done({ ok: false, error: msg });
    } finally {
      clearInterval(slow);
      busy = false;
    }
  }
  window.JPRUN = runJava;

  function norm(t) { return (t || '').replace(/\r/g, '').split('\n').map(l => l.replace(/\s+$/, '')).join('\n').trim(); }

  function colour(text) {
    return text.split('\n').map(l => /^(Exception in thread|Caused by:|\tat |\t\.\.\. \d+ more)/.test(l) || /^\S+(Exception|Error)(: |$)/.test(l)
      ? '<span class="err">' + escH(l) + '</span>' : escH(l)).join('\n');
  }

  function render(term, filesBox, r) {
    filesBox && (filesBox.innerHTML = '');
    if (r.error) { term.innerHTML = '<span class="err">' + escH(r.error) + '</span>'; return 'Could not run'; }
    if (!r.ok) {
      term.innerHTML = '<span class="sys">Compilation failed. The compiler reported:</span>\n' + colour(r.compileText || '');
      return 'Compilation failed — fix the error and run again';
    }
    let h = '';
    if (r.compileText && r.compileText.trim()) h += '<span class="sys">' + escH(r.compileText.trim()) + '</span>\n';
    h += r.text ? colour(r.text) : '<span class="sys">(the program printed nothing)</span>';
    if (/\(Unknown Source\)/.test(r.text || '')) {
      h += '\n<span class="sys">Note: in the browser, error traces show “Unknown Source” instead of line numbers, and some exception messages are shorter than on a real JDK. On your computer you will see the exact line.</span>';
    }
    term.innerHTML = h;
    if (filesBox) for (const [n, c] of r.files || []) {
      const d = document.createElement('div'); d.className = 'outbox';
      d.innerHTML = '<div class="out-title">File ' + escH(n.replace(' (missing)', '')) + (n.endsWith('(missing)') ? ' — not created' : ' after the run') + '</div><pre class="plain">' + escH(c) + '</pre>';
      filesBox.appendChild(d);
    }
    return 'Finished';
  }

  // ---------------------------------------------------------------- editor
  function makeEditor(host, files, onChange) {
    const names = Object.keys(files);
    const areas = {};
    if (names.length > 1) {
      const tabs = document.createElement('div'); tabs.className = 'tabs'; tabs.setAttribute('role', 'tablist');
      names.forEach((n, k) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.tab = k;
        b.setAttribute('aria-selected', k ? 'false' : 'true');
        b.addEventListener('click', () => {
          $$('button', tabs).forEach(x => x.setAttribute('aria-selected', x === b ? 'true' : 'false'));
          $$('.editor-wrap', host).forEach(w => { w.hidden = w.dataset.pane !== String(k); });
        });
        tabs.appendChild(b);
      });
      host.appendChild(tabs);
    }
    names.forEach((n, k) => {
      const w = document.createElement('div'); w.className = 'editor-wrap'; w.dataset.pane = k; if (k) w.hidden = true;
      const g = document.createElement('div'); g.className = 'gutter';
      const ta = document.createElement('textarea'); ta.className = 'editor-ta'; ta.spellcheck = false;
      ta.setAttribute('autocapitalize', 'off'); ta.setAttribute('autocomplete', 'off'); ta.setAttribute('aria-label', 'Editable code: ' + n);
      ta.value = files[n];
      w.appendChild(g); w.appendChild(ta); host.appendChild(w);
      wire(ta, g, onChange);
      areas[n] = ta;
    });
    return areas;
  }

  function wire(ta, g, onChange) {
    const lines = () => {
      const n = ta.value.split('\n').length;
      let s = ''; for (let i = 1; i <= n; i++) s += i + '\n';
      g.textContent = s;
      ta.rows = Math.min(Math.max(n + 1, 8), 30);
    };
    ta.addEventListener('input', () => { lines(); onChange && onChange(); });
    ta.addEventListener('scroll', () => { g.scrollTop = ta.scrollTop; });
    ta.addEventListener('keydown', e => {
      if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        const s = ta.selectionStart, en = ta.selectionEnd;
        ta.setRangeText('    ', s, en, 'end'); lines(); onChange && onChange();
      }
    });
    lines();
  }

  function setRunning(btn, on) {
    if (on) {
      btn.dataset.label = btn.textContent; btn.textContent = 'Stop'; btn.classList.add('stop'); btn.dataset.running = '1';
    } else {
      btn.textContent = btn.dataset.label || 'Run'; btn.classList.remove('stop'); delete btn.dataset.running;
    }
  }

  // ---------------------------------------------------------------- program pages
  $$('.runner').forEach(box => {
    const cfg = JSON.parse(box.dataset.runner);
    const areas = makeEditor($('.editor', box), cfg.files);
    const btn = $('[data-run]', box), status = $('.status', box), wrap = $('.term-wrap', box), term = $('.term', box), filesBox = $('.files-out', box);
    const ui = {
      status: t => { status.textContent = t; },
      live: t => { wrap.hidden = false; term.innerHTML = colour(t); },
      done: r => {
        setRunning(btn, false); wrap.hidden = false;
        status.textContent = render(term, filesBox, r) + (r.ms !== undefined ? ' (' + (r.cms / 1000).toFixed(1) + ' s to compile, ' + (r.ms / 1000).toFixed(1) + ' s to run)' : '');
        if (r.ok && untouched() && recorded !== null && norm(r.text) !== recorded) {
          term.insertAdjacentHTML('beforeend', '\n<span class="sys">This differs from the output shown above, which was produced by a desktop JDK. The Java in the browser is not identical: some exception messages (such as “/ by zero”) are missing, so getMessage() can print null; error traces have no line numbers; thread states, the order of thread output and timings can differ; and file sizes can be reported only after a file is closed.</span>');
        }
      }
    };
    const recEl = $('pre.out');
    const recorded = recEl ? norm(recEl.textContent) : null;
    const untouched = () => Object.keys(areas).every(n => areas[n].value === cfg.files[n]) &&
      $('[data-args]', box).value === cfg.args.join(' ') && $('[data-stdin]', box).value === cfg.stdin &&
      $$('[data-input]', box).every(t => t.value === cfg.inputs[t.dataset.input]);
    btn.addEventListener('click', () => {
      if (btn.dataset.running) { location.reload(); return; }
      const files = {}; for (const n in areas) files[n] = areas[n].value;
      const inputs = {}; $$('[data-input]', box).forEach(t => { inputs[t.dataset.input] = t.value; });
      setRunning(btn, true); wrap.hidden = false; term.innerHTML = ''; filesBox.innerHTML = '';
      runJava({ files, main: cfg.main, args: parseArgs($('[data-args]', box).value), stdin: $('[data-stdin]', box).value, inputs, outputs: cfg.outputs }, ui);
    });
    $('[data-reset]', box).addEventListener('click', () => {
      for (const n in areas) { areas[n].value = cfg.files[n]; areas[n].dispatchEvent(new Event('input')); }
      $('[data-args]', box).value = cfg.args.join(' ');
      $('[data-stdin]', box).value = cfg.stdin;
      $$('[data-input]', box).forEach(t => { t.value = cfg.inputs[t.dataset.input]; });
      status.textContent = 'Code reset to the original program';
    });
  });

  // ---------------------------------------------------------------- compiler page
  const comp = $('.compiler');
  if (comp) {
    const starters = JSON.parse(comp.dataset.starters);
    const ta = $('[data-source]', comp), g = $('.gutter', comp), sel = $('[data-starter]', comp);
    const stdin = $('[data-stdin]', comp), args = $('[data-args]', comp), btn = $('[data-run]', comp);
    const status = $('.status', comp), wrap = $('.term-wrap', comp), term = $('.term', comp), mainName = $('[data-mainname]', comp);
    const KEY = 'jp-compiler';
    const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ src: ta.value, stdin: stdin.value, args: args.value, starter: sel.value })); } catch (e) { /* storage off */ } };
    const info = () => {
      const src = ta.value.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      const pkg = (src.match(/^\s*package\s+([\w.]+)\s*;/m) || [])[1];
      const pub = (src.match(/public\s+(?:final\s+|abstract\s+)*class\s+(\w+)/) || [])[1];
      let main = null;
      const re = /class\s+(\w+)[^{]*\{/g; let m; const classes = [];
      while ((m = re.exec(src))) classes.push([m[1], m.index]);
      const mi = src.search(/public\s+static\s+void\s+main\s*\(|static\s+public\s+void\s+main\s*\(/);
      if (mi >= 0) { for (const [n, at] of classes) if (at < mi) main = n; }
      main = main || pub || (classes[0] || [])[0] || 'Main';
      const file = (pub || main) + '.java';
      return { file, main: pkg ? pkg + '.' + main : main, pkg };
    };
    const showInfo = () => { mainName.textContent = info().main; };
    wire(ta, g, () => { save(); showInfo(); });
    const loadStarter = k => { const s = starters[k]; ta.value = s.code; stdin.value = s.stdin; args.value = ''; ta.dispatchEvent(new Event('input')); };
    let st = null; try { st = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { st = null; }
    if (st && st.src) { ta.value = st.src; stdin.value = st.stdin || ''; args.value = st.args || ''; if (st.starter) sel.value = st.starter; ta.dispatchEvent(new Event('input')); }
    else loadStarter(sel.value);
    sel.addEventListener('change', () => { loadStarter(sel.value); save(); });
    $('[data-reset]', comp).addEventListener('click', () => { loadStarter(sel.value); save(); status.textContent = 'Starter program restored'; });
    $('[data-copy-src]', comp).addEventListener('click', e => window.JP.copyText(ta.value, e.target));
    $('[data-download-src]', comp).addEventListener('click', () => window.JP.download(info().file, ta.value));
    const ui = {
      status: t => { status.textContent = t; },
      live: t => { wrap.hidden = false; term.innerHTML = colour(t); },
      done: r => { setRunning(btn, false); wrap.hidden = false; status.textContent = render(term, null, r); }
    };
    btn.addEventListener('click', () => {
      if (btn.dataset.running) { save(); location.reload(); return; }
      const i = info();
      if (i.pkg) { status.textContent = 'Remove the package statement to run the program here.'; return; }
      setRunning(btn, true); wrap.hidden = false; term.innerHTML = '';
      runJava({ files: { [i.file]: ta.value }, main: i.main, args: parseArgs(args.value), stdin: stdin.value, inputs: {}, outputs: [] }, ui);
    });
  }
})();
