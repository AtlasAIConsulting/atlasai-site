/* Atlas + Support — Shared Components (<EstateMap>, <StageTrack>, <Lens>, Bridge)
 * Canonical sync pair:
 *   - /Users/sergeyzasukha/Documents/AtlasAI-Site/site/atlas-shared.js
 *   - /Users/sergeyzasukha/neon-worktrees/slot-2/static/js/atlas-shared.js
 * Keep both files byte-identical. Strict CSP compliant (no inline handlers/eval).
 */
(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const VIEWBOX = { w: 800, h: 520 };

  const AREAS = [
    { id: 'Core HCM',       x: 250, y: 155 },
    { id: 'Payroll',        x: 485, y: 255 },
    { id: 'Benefits',       x: 595, y: 145 },
    { id: 'Absence · Time', x: 180, y: 290 },
    { id: 'Integrations',   x: 400, y: 395 },
    { id: 'Security',       x: 165, y: 420 },
    { id: 'Reporting',      x: 640, y: 365 },
  ];

  const AREA_BY_ID = Object.fromEntries(AREAS.map(a => [a.id, a]));

  const LINKS = [
    { from: 'Core HCM',       to: 'Payroll',        kind: 'verified' },
    { from: 'Core HCM',       to: 'Benefits',       kind: 'verified' },
    { from: 'Core HCM',       to: 'Absence · Time', kind: 'verified' },
    { from: 'Payroll',        to: 'Integrations',   kind: 'verified' },
    { from: 'Benefits',       to: 'Integrations',   kind: 'inferred' },
    { from: 'Core HCM',       to: 'Security',       kind: 'verified' },
    { from: 'Payroll',        to: 'Reporting',      kind: 'inferred' },
    { from: 'Integrations',   to: 'Reporting',      kind: 'inferred' },
  ];

  const STAGES = ['Received', 'Understood', 'Being fixed', 'Needs you', 'Fixed'];

  function normalizeArea(raw) {
    const val = String(raw || '').trim().toLowerCase();
    if (!val) return 'Core HCM';
    if (val.includes('payroll')) return 'Payroll';
    if (val.includes('benefit')) return 'Benefits';
    if (val.includes('absence') || val.includes('time')) return 'Absence · Time';
    if (val.includes('integration')) return 'Integrations';
    if (val.includes('security')) return 'Security';
    if (val.includes('report') || val.includes('financial')) return 'Reporting';
    return 'Core HCM';
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.entries(attrs).forEach(([k, v]) => {
        if (v !== undefined && v !== null) node.setAttribute(k, String(v));
      });
    }
    return node;
  }

  function prefersReducedMotion() {
    return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function readCookie(name) {
    const parts = (document.cookie || '').split(';');
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i].trim();
      if (part.startsWith(name + '=')) {
        return decodeURIComponent(part.slice(name.length + 1));
      }
    }
    return '';
  }

  function buildEstateSvg(theme, opts) {
    const isGlass = theme === 'glass';
    const contourStroke = isGlass ? 'rgba(255,255,255,0.12)' : 'rgba(23,24,26,0.12)';
    const contourMinor = isGlass ? 'rgba(255,255,255,0.06)' : 'rgba(23,24,26,0.065)';
    const linkVerified = isGlass ? 'rgba(243,161,126,0.58)' : 'rgba(184,70,27,0.52)';
    const linkInferred = isGlass ? 'rgba(243,161,126,0.34)' : 'rgba(184,70,27,0.32)';
    const labelColor = isGlass ? 'rgba(242,242,243,0.82)' : 'rgba(23,24,26,0.82)';
    const nodeFill = isGlass ? '#F2F2F3' : '#17181A';
    const nodeHalo = isGlass ? 'rgba(226,98,47,0.22)' : 'rgba(226,98,47,0.14)';

    const svg = svgEl('svg', {
      class: 'atlas-map-svg',
      viewBox: `0 0 ${VIEWBOX.w} ${VIEWBOX.h}`,
      preserveAspectRatio: 'xMidYMid slice',
      role: 'img',
      'aria-label': (opts && opts.ariaLabel) || 'Workday estate contour map showing seven functional areas and dependencies',
    });

    // Organic topographic contour rings anchored around Payroll, Core HCM, Benefits, Integrations
    const contours = [
      { cx: 485, cy: 255, rx: 148, ry: 96, rot: -12, stroke: contourStroke },
      { cx: 485, cy: 255, rx: 220, ry: 146, rot: -10, stroke: contourMinor },
      { cx: 485, cy: 255, rx: 298, ry: 198, rot: -8, stroke: contourMinor },
      { cx: 250, cy: 155, rx: 108, ry: 72, rot: 14, stroke: contourStroke },
      { cx: 250, cy: 155, rx: 172, ry: 118, rot: 12, stroke: contourMinor },
      { cx: 595, cy: 145, rx: 92, ry: 64, rot: -18, stroke: contourStroke },
      { cx: 400, cy: 395, rx: 124, ry: 74, rot: 8, stroke: contourStroke },
      { cx: 180, cy: 290, rx: 98, ry: 68, rot: 22, stroke: contourMinor },
      { cx: 640, cy: 365, rx: 96, ry: 62, rot: -14, stroke: contourMinor },
    ];

    const isEmpty = Boolean(opts && opts.empty);
    const onlyActive = Boolean(opts && opts.onlyActiveNodes);
    const activeSet = Array.isArray(opts && opts.activeAreas)
      ? new Set(opts.activeAreas)
      : (opts && opts.activeAreas instanceof Set ? opts.activeAreas : null);

    const gContours = svgEl('g', { fill: 'none', ...(isEmpty ? { opacity: '0.48' } : {}) });
    contours.forEach(c => {
      gContours.appendChild(svgEl('ellipse', {
        cx: c.cx, cy: c.cy, rx: c.rx, ry: c.ry,
        transform: `rotate(${c.rot} ${c.cx} ${c.cy})`,
        stroke: c.stroke,
        'stroke-width': 1,
      }));
    });
    svg.appendChild(gContours);

    if (isEmpty) {
      return svg;
    }

    // Dependency lines (dashed accent; verified = tighter dash, inferred = lighter wider dash)
    const gLinks = svgEl('g', { fill: 'none' });
    LINKS.forEach(link => {
      if (onlyActive && activeSet && (!activeSet.has(link.from) || !activeSet.has(link.to))) return;
      const a = AREA_BY_ID[link.from];
      const b = AREA_BY_ID[link.to];
      if (!a || !b) return;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 - 14;
      gLinks.appendChild(svgEl('path', {
        d: `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`,
        stroke: link.kind === 'verified' ? linkVerified : linkInferred,
        'stroke-width': link.kind === 'verified' ? 1.5 : 1.2,
        'stroke-dasharray': link.kind === 'verified' ? '5 4' : '2 6',
        'stroke-linecap': 'round',
      }));
    });
    svg.appendChild(gLinks);

    // Area stations + labels
    const hideLabels = Boolean(opts && opts.hideLabels);
    const gNodes = svgEl('g', {});
    AREAS.forEach(area => {
      if (onlyActive && activeSet && !activeSet.has(area.id)) return;
      gNodes.appendChild(svgEl('circle', {
        cx: area.x, cy: area.y, r: 9,
        fill: nodeHalo,
      }));
      gNodes.appendChild(svgEl('circle', {
        cx: area.x, cy: area.y, r: 3.4,
        fill: nodeFill,
      }));
      if (!hideLabels) {
        const text = svgEl('text', {
          x: area.x,
          y: area.y + 21,
          'text-anchor': 'middle',
          fill: labelColor,
          'font-family': 'JetBrains Mono, ui-monospace, monospace',
          'font-size': '10.5',
          'letter-spacing': '0.06em',
        });
        text.textContent = area.id.toUpperCase();
        gNodes.appendChild(text);
      }
    });
    svg.appendChild(gNodes);

    return svg;
  }

  function renderEstateMap(container, opts) {
    if (!container) return null;
    const cfg = opts || {};
    const theme = cfg.theme === 'glass' ? 'glass' : 'paper';
    const isEmpty = Boolean(cfg.empty);
    const wrap = document.createElement('div');
    wrap.className = 'atlas-map-wrap';
    wrap.dataset.theme = theme;
    if (isEmpty) wrap.dataset.empty = 'true';

    const canvas = document.createElement('div');
    canvas.className = 'atlas-map-canvas';
    canvas.appendChild(buildEstateSvg(theme, cfg));

    const pins = isEmpty ? [] : (Array.isArray(cfg.pins) ? cfg.pins : []);
    if (isEmpty) {
      const emptyCap = document.createElement('div');
      emptyCap.className = 'atlas-map-empty-caption';
      const emptyText = document.createElement('p');
      emptyText.textContent = cfg.emptyCaption || 'Your map fills in as tickets are worked — areas are marked verified or inferred.';
      emptyCap.appendChild(emptyText);
      canvas.appendChild(emptyCap);
    } else if (pins.length) {
      const pinLayer = document.createElement('div');
      pinLayer.className = 'atlas-map-pins';
      pins.forEach(p => {
        const areaId = AREA_BY_ID[p.area] ? p.area : normalizeArea(p.area);
        const coord = AREA_BY_ID[areaId];
        if (!coord) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'atlas-pin';
        btn.dataset.area = areaId;
        btn.dataset.state = p.state || 'active';
        btn.setAttribute('aria-pressed', p.active ? 'true' : 'false');
        btn.setAttribute('title', `${areaId}: ${p.count} ${p.count === 1 ? 'ticket' : 'tickets'}`);
        btn.style.left = `${(coord.x / VIEWBOX.w) * 100}%`;
        btn.style.top = `${(coord.y / VIEWBOX.h) * 100}%`;

        const dot = document.createElement('span');
        dot.className = 'atlas-pin-dot';
        dot.setAttribute('aria-hidden', 'true');

        const label = document.createElement('span');
        label.textContent = areaId;

        const count = document.createElement('span');
        count.className = 'atlas-pin-count';
        count.textContent = String(p.count);

        btn.append(dot, label, count);
        if (typeof cfg.onPinSelect === 'function') {
          btn.addEventListener('click', () => cfg.onPinSelect(areaId, p));
        }
        pinLayer.appendChild(btn);
      });
      canvas.appendChild(pinLayer);
    }

    wrap.appendChild(canvas);

    if (!isEmpty && cfg.caption) {
      const cap = document.createElement('p');
      cap.className = 'atlas-map-caption';
      cap.textContent = cfg.caption;
      wrap.appendChild(cap);
    }

    container.replaceChildren(wrap);
    return wrap;
  }

  function renderStageTrack(container, opts) {
    if (!container) return null;
    const cfg = opts || {};
    const isMuted = Boolean(cfg.muted || Number(cfg.stage) === 0);
    const stage = isMuted ? 0 : Math.max(1, Math.min(5, Number(cfg.stage) || 1));
    const size = cfg.size || 'md';
    const showLabels = cfg.showLabels !== false;
    const allDone = !isMuted && Boolean(cfg.allDone || (stage === 5 && cfg.completed));

    const track = document.createElement('div');
    track.className = 'atlas-stage-track';
    track.dataset.size = size;
    if (isMuted) track.dataset.muted = 'true';
    if (allDone) track.dataset.allDone = 'true';
    track.setAttribute('role', 'group');
    track.setAttribute('aria-label', isMuted
      ? 'Five ticket stages: Received, Understood, Being fixed, Needs you, Fixed'
      : `Ticket stage ${stage} of 5: ${STAGES[stage - 1]}`);

    STAGES.forEach((name, idx) => {
      const stepNum = idx + 1;
      const seg = document.createElement('span');
      seg.className = 'atlas-stage-seg';
      seg.dataset.state = isMuted ? 'future' : (stepNum < stage ? 'done' : (stepNum === stage ? 'current' : 'future'));

      const bar = document.createElement('span');
      bar.className = 'atlas-stage-bar';
      seg.appendChild(bar);

      if (showLabels) {
        const lbl = document.createElement('span');
        lbl.className = 'atlas-stage-label';
        lbl.textContent = name;
        seg.appendChild(lbl);
      }
      track.appendChild(seg);
    });

    container.replaceChildren(track);
    return track;
  }

  function renderLens(container, opts) {
    if (!container) return null;
    const cfg = opts || {};
    const href = cfg.href || 'https://support.atlasaiconsultingllc.com/?from=atlas';
    const rawCookie = readCookie('atlas_needs_you');
    const cookieCount = /^\d+$/.test(rawCookie) ? parseInt(rawCookie, 10) : 0;
    const count = typeof cfg.count === 'number' ? cfg.count : cookieCount;

    const a = document.createElement('a');
    a.className = 'atlas-lens atlas-portal-bridge';
    a.href = href;
    a.setAttribute('aria-label', count > 0
      ? `Open client portal: ${count} ${count === 1 ? 'thing needs' : 'things need'} you`
      : 'Open client portal: clients sign in here');

    const eyebrow = document.createElement('span');
    eyebrow.className = 'atlas-lens-eyebrow';
    const dot = document.createElement('span');
    dot.className = 'atlas-lens-dot';
    dot.setAttribute('aria-hidden', 'true');
    eyebrow.append(dot, document.createTextNode('THE LENS'));

    const status = document.createElement('span');
    status.className = 'atlas-lens-status';
    status.textContent = count > 0
      ? `${count} ${count === 1 ? 'thing needs' : 'things need'} you`
      : 'Clients sign in here';

    const cta = document.createElement('span');
    cta.className = 'atlas-lens-cta';
    cta.textContent = 'Open portal →';

    a.append(eyebrow, status, cta);
    container.replaceChildren(a);
    return a;
  }

  function initBridge(opts) {
    const cfg = opts || {};
    const mode = cfg.mode || 'main';
    let navTimer = 0;

    function clearBridgeOverlays() {
      if (navTimer) {
        global.clearTimeout(navTimer);
        navTimer = 0;
      }
      document.querySelectorAll('.atlas-bridge-overlay').forEach(node => node.remove());
      document.querySelectorAll('a.atlas-portal-bridge.is-pressing').forEach(a => a.classList.remove('is-pressing'));
    }

    global.addEventListener('pageshow', clearBridgeOverlays);
    global.addEventListener('pagehide', clearBridgeOverlays);

    if (mode === 'main') {
      document.addEventListener('click', ev => {
        const link = ev.target && ev.target.closest ? ev.target.closest('a.atlas-portal-bridge') : null;
        if (!link) return;
        if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
        if (prefersReducedMotion()) return;

        ev.preventDefault();
        clearBridgeOverlays();
        const href = link.href;
        const rect = link.getBoundingClientRect();
        const cx = Math.round(rect.left + rect.width / 2);
        const cy = Math.round(rect.top + rect.height / 2);
        const startR = Math.max(24, Math.round(Math.min(rect.width, rect.height) / 2));

        link.classList.add('is-pressing');

        const overlay = document.createElement('div');
        overlay.className = 'atlas-bridge-overlay is-outbound';
        overlay.style.setProperty('--bridge-x', `${cx}px`);
        overlay.style.setProperty('--bridge-y', `${cy}px`);
        overlay.style.setProperty('--bridge-r', `${startR}px`);

        const shell = document.createElement('div');
        shell.className = 'atlas-bridge-map-shell';
        shell.appendChild(buildEstateSvg('glass', { ariaLabel: 'Transitioning into Atlas Support portal' }));
        overlay.appendChild(shell);
        document.body.appendChild(overlay);

        requestAnimationFrame(() => {
          void overlay.offsetWidth;
          overlay.classList.add('is-expanded');
        });

        navTimer = global.setTimeout(() => {
          navTimer = 0;
          global.location.href = href;
        }, 520);
      });
      return;
    }

    if (mode === 'support') {
      const params = new URLSearchParams(global.location.search || '');
      if (params.get('from') !== 'atlas') return;

      // Clean ?from=atlas from the address bar immediately without reloading
      try {
        params.delete('from');
        const nextUrl = global.location.pathname + (params.toString() ? `?${params.toString()}` : '') + (global.location.hash || '');
        global.history.replaceState(global.history.state, '', nextUrl);
      } catch (_) { /* ignore */ }

      if (prefersReducedMotion()) return;

      const overlay = document.createElement('div');
      overlay.id = 'atlas-bridge-in';
      overlay.className = 'atlas-bridge-overlay is-inbound';
      const shell = document.createElement('div');
      shell.className = 'atlas-bridge-map-shell';
      shell.appendChild(buildEstateSvg('glass', { ariaLabel: 'Opening your Workday estate' }));
      overlay.appendChild(shell);
      document.body.appendChild(overlay);

      requestAnimationFrame(() => {
        global.setTimeout(() => {
          overlay.classList.add('is-settled');
          global.setTimeout(() => overlay.remove(), 760);
        }, 80);
      });
    }
  }

  global.AtlasShared = {
    VIEWBOX,
    AREAS,
    LINKS,
    STAGES,
    normalizeArea,
    renderEstateMap,
    renderStageTrack,
    renderLens,
    initBridge,
  };
})(window);
