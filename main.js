/* Atlas AI Consulting — Main Site Interactive Wiring */
(function () {
  'use strict';

  const PORTAL_URL = 'https://support.atlasaiconsultingllc.com/?from=atlas';

  function init() {
    const shared = window.AtlasShared;
    if (!shared) return;

    // 1. Hero <EstateMap theme="paper"> + <Lens>
    const heroMap = document.getElementById('atlas-hero-map');
    if (heroMap) {
      shared.renderEstateMap(heroMap, {
        theme: 'paper',
        caption: 'YOUR ESTATE · BUILT FROM THE ACCESS YOU GIVE US · ILLUSTRATIVE',
        ariaLabel: 'Illustrative Workday estate map with seven functional areas and dependencies',
      });
    }

    const lensHost = document.getElementById('atlas-hero-lens');
    if (lensHost) {
      const overrideHref = document.body.dataset.portalUrl || PORTAL_URL;
      shared.renderLens(lensHost, { href: overrideHref });
    }

    // 2. Sheet 3 five-stage cards (<StageTrack>)
    document.querySelectorAll('[data-stage-card]').forEach(node => {
      const step = parseInt(node.dataset.stageCard || '1', 10);
      shared.renderStageTrack(node, {
        stage: step,
        size: 'sm',
        showLabels: false,
        allDone: step === 5,
      });
    });

    // 3. Sheet 5 Alpaca Desktop static mock (<StageTrack stage=3>)
    const mockTrack = document.getElementById('atlas-mock-stage');
    if (mockTrack) {
      shared.renderStageTrack(mockTrack, {
        stage: 3,
        size: 'sm',
        showLabels: true,
      });
    }

    // 4. Sticky thin <StageTrack> under header filling I -> V as user scrolls Sheet 1 -> 5
    const scrollTrackHost = document.getElementById('atlas-scroll-track');
    const sheets = Array.from(document.querySelectorAll('[data-sheet-num]'));
    let lastStage = 0;

    function syncScrollTrack() {
      if (!scrollTrackHost || !sheets.length) return;
      const mid = window.innerHeight * 0.38;
      let current = 1;
      for (let i = 0; i < sheets.length; i++) {
        const rect = sheets[i].getBoundingClientRect();
        if (rect.top <= mid) {
          current = parseInt(sheets[i].dataset.sheetNum || String(i + 1), 10);
        }
      }
      if (current !== lastStage) {
        lastStage = current;
        shared.renderStageTrack(scrollTrackHost, {
          stage: current,
          size: 'thin',
          showLabels: false,
          allDone: current === 5,
        });
      }
    }

    syncScrollTrack();
    window.addEventListener('scroll', syncScrollTrack, { passive: true });
    window.addEventListener('resize', syncScrollTrack, { passive: true });

    // 5. Mobile menu toggle
    const menuBtn = document.getElementById('atlas-menu-btn');
    const mobileNav = document.getElementById('atlas-mobile-nav');
    if (menuBtn && mobileNav) {
      menuBtn.addEventListener('click', () => {
        const open = mobileNav.classList.toggle('is-open');
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      mobileNav.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
          mobileNav.classList.remove('is-open');
          menuBtn.setAttribute('aria-expanded', 'false');
        });
      });
    }

    // 6. Bridge transition (Main -> Support)
    shared.initBridge({ mode: 'main' });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
