/* Keep the simpler map usable without hiding results or bookmarked controls. */
(() => {
  'use strict';
  const workspace = document.querySelector('.workspace');
  const sidebar = document.querySelector('.sidebar');
  const mapPanel = document.querySelector('.map-panel');
  const firstTool = sidebar?.querySelector('.tool-section');
  const mobileLayout = window.matchMedia('(max-width: 810px)');

  function arrangeMap() {
    if (!workspace || !sidebar || !mapPanel || !firstTool) return;
    const targetParent = mobileLayout.matches ? sidebar : workspace;
    if (mapPanel.parentElement === targetParent) return;
    const focused = mapPanel.contains(document.activeElement) ? document.activeElement : null;
    if (mobileLayout.matches) sidebar.insertBefore(mapPanel, firstTool);
    else workspace.appendChild(mapPanel);
    // Keep the reading and keyboard order aligned with the mobile layout.
    focused?.focus({ preventScroll: true });
  }
  mobileLayout.addEventListener('change', arrangeMap);
  arrangeMap();

  const timeline = document.getElementById('routeTimeline');
  function showTimeline() {
    if (timeline) timeline.open = true;
  }
  document.getElementById('routeForm')?.addEventListener('submit', showTimeline);
  document.getElementById('sampleRoute')?.addEventListener('click', showTimeline);
  document.getElementById('play')?.addEventListener('click', showTimeline);

  function revealFragment() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); }
    catch (_) { return; }
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    for (let parent = target; parent; parent = parent.parentElement) {
      if (parent.tagName === 'DETAILS') parent.open = true;
    }
    // Fragment targets inside native disclosures become reachable again.
    requestAnimationFrame(() => target.scrollIntoView({ block: 'nearest' }));
  }
  window.addEventListener('hashchange', revealFragment);
  revealFragment();
})();
