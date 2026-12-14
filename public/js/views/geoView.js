'use strict';

const GEO_BOUNDS = {
  minLat: 15.85,
  maxLat: 20.15,
  minLng: 76.15,
  maxLng: 81.05,
  width: 1200,
  height: 820
};

function projectGeoPoint(lat, lng) {
  const x = ((lng - GEO_BOUNDS.minLng) / (GEO_BOUNDS.maxLng - GEO_BOUNDS.minLng)) * GEO_BOUNDS.width;
  const y = ((GEO_BOUNDS.maxLat - lat) / (GEO_BOUNDS.maxLat - GEO_BOUNDS.minLat)) * GEO_BOUNDS.height;
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
}

async function renderGeoView(isNavigationMode) {
  const root = document.getElementById('appRoot');
  let depots = [];
  let routes = [];

  try {
    const data = await api('/api/geo/depots');
    depots = data.depots || [];
    routes = data.routes || [];
  } catch (err) {
    root.innerHTML = `<div class="panel"><div class="panel-head"><h3>Geo Map / Depot Navigation</h3></div><p style="padding:16px;">${esc(err.message)}</p></div>`;
    return;
  }

  const depotByCode = {};
  depots.forEach(d => {
    const pt = projectGeoPoint(d.lat, d.lng);
    depotByCode[d.code] = { ...d, x: pt.x, y: pt.y };
  });

  const routePaths = routes.map(corridor => {
    const pts = corridor.map(c => depotByCode[c]).filter(Boolean);
    if (pts.length < 2) return '';
    const dAttr = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    return `
      <path d="${dAttr}" class="geo-rail-base" />
      <path d="${dAttr}" class="geo-rail-track" />
    `;
  }).join('');

  const pinMarkers = depots.map(d => {
    const p = depotByCode[d.code];
    return `
      <g class="geo-pin-group" data-code="${esc(d.code)}" data-name="${esc(d.name)}" transform="translate(${p.x}, ${p.y})">
        <ellipse cx="0" cy="2" rx="7" ry="3" class="geo-pin-shadow" />
        <path class="geo-pin-shape" d="M 0 0 C -6 -9 -11 -14 -11 -20 A 11 11 0 1 1 11 -20 C 11 -14 6 -9 0 0 Z" />
        <circle cx="0" cy="-20" r="4.2" class="geo-pin-core" />
      </g>
    `;
  }).join('');

  root.innerHTML = `
    <div class="geo-map-shell">
      <div class="geo-map-header">
        <div class="geo-map-title-wrap">
          <h3 class="geo-map-title">${isNavigationMode ? 'Depot Navigation &amp; Geographical Map' : 'Geo Map &mdash; Secunderabad Division'}</h3>
          <span class="geo-map-sub">South Central Railway &bull; ${depots.length} Authorized Depot(s)</span>
        </div>
        <div class="geo-map-legend">
          <span class="geo-legend-item"><span class="geo-legend-pin"></span> Depot Location</span>
          <span class="geo-legend-item"><span class="geo-legend-rail"></span> Railway Route</span>
        </div>
      </div>

      <div class="geo-map-viewport" id="geoViewport">
        <svg id="geoMapSvg" viewBox="0 0 ${GEO_BOUNDS.width} ${GEO_BOUNDS.height}" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="terrainBg" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#c5e1a5"/>
              <stop offset="45%" stop-color="#aed581"/>
              <stop offset="100%" stop-color="#9ccc65"/>
            </linearGradient>
            <radialGradient id="hillShade1" cx="30%" cy="30%" r="55%">
              <stop offset="0%" stop-color="#8bc34a" stop-opacity="0.45"/>
              <stop offset="100%" stop-color="#8bc34a" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="hillShade2" cx="75%" cy="65%" r="50%">
              <stop offset="0%" stop-color="#7cb342" stop-opacity="0.38"/>
              <stop offset="100%" stop-color="#7cb342" stop-opacity="0"/>
            </radialGradient>
            <filter id="pinGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="#dc2626" flood-opacity="0.55"/>
            </filter>
          </defs>

          <g id="geoTransformGroup">
            <!-- Natural Green Terrain Base -->
            <rect x="0" y="0" width="${GEO_BOUNDS.width}" height="${GEO_BOUNDS.height}" fill="url(#terrainBg)" />
            <rect x="0" y="0" width="${GEO_BOUNDS.width}" height="${GEO_BOUNDS.height}" fill="url(#hillShade1)" />
            <rect x="0" y="0" width="${GEO_BOUNDS.width}" height="${GEO_BOUNDS.height}" fill="url(#hillShade2)" />

            <!-- Subtle Topographic Hills & Vegetation Patches -->
            <path d="M 80 180 Q 220 110 380 190 T 680 160 T 980 230 L 1200 180 L 1200 0 L 0 0 Z" fill="#a5d6a7" opacity="0.45"/>
            <path d="M 140 520 Q 320 440 510 540 T 880 480 T 1140 590 L 1200 820 L 0 820 Z" fill="#81c784" opacity="0.35"/>
            <ellipse cx="260" cy="310" rx="140" ry="65" fill="#7cb342" opacity="0.22"/>
            <ellipse cx="830" cy="340" rx="180" ry="85" fill="#689f38" opacity="0.18"/>
            <ellipse cx="560" cy="640" rx="210" ry="70" fill="#7cb342" opacity="0.2"/>

            <!-- Subtle River / Water Features -->
            <path d="M 40 240 Q 260 280 490 230 T 920 270 T 1180 220" fill="none" stroke="#64b5f6" stroke-width="5" stroke-linecap="round" opacity="0.45"/>
            <path d="M 120 690 Q 380 650 640 710 T 1120 670" fill="none" stroke="#64b5f6" stroke-width="4" stroke-linecap="round" opacity="0.38"/>

            <!-- Verified Railway Connectivity Lines -->
            <g class="geo-routes-layer">${routePaths}</g>

            <!-- Red Location Pin Markers -->
            <g class="geo-pins-layer">${pinMarkers}</g>
          </g>
        </svg>

        <!-- Minimal Floating Zoom Controls -->
        <div class="geo-controls">
          <button type="button" class="geo-ctrl-btn" id="geoZoomIn" title="Zoom In" aria-label="Zoom In">+</button>
          <button type="button" class="geo-ctrl-btn" id="geoZoomOut" title="Zoom Out" aria-label="Zoom Out">&minus;</button>
          <button type="button" class="geo-ctrl-btn" id="geoZoomReset" title="Reset View" aria-label="Reset View">&#8962;</button>
        </div>

        <!-- Minimal Glassmorphism Hover Tooltip (ONLY Depot Name & Depot Code) -->
        <div id="geoTooltip" class="geo-tooltip hidden" role="tooltip">
          <div class="geo-tooltip-row"><span class="geo-tooltip-lbl">Depot Name:</span> <strong id="geoTipName"></strong></div>
          <div class="geo-tooltip-row"><span class="geo-tooltip-lbl">Depot Code:</span> <strong id="geoTipCode"></strong></div>
        </div>

        <!-- Minimal Floating Click Panel (ONLY Depot Name & Depot Code) -->
        <div id="geoSelectedPanel" class="geo-selected-panel hidden">
          <button type="button" class="geo-panel-close" id="geoPanelClose" aria-label="Close">&times;</button>
          <div class="geo-panel-row"><span class="geo-panel-lbl">Depot Name</span><strong id="geoSelName"></strong></div>
          <div class="geo-panel-row"><span class="geo-panel-lbl">Depot Code</span><strong id="geoSelCode"></strong></div>
        </div>
      </div>
    </div>
  `;

  initGeoMapInteractions();
}

function initGeoMapInteractions() {
  const viewport = document.getElementById('geoViewport');
  const svg = document.getElementById('geoMapSvg');
  const transformGroup = document.getElementById('geoTransformGroup');
  const tooltip = document.getElementById('geoTooltip');
  const tipName = document.getElementById('geoTipName');
  const tipCode = document.getElementById('geoTipCode');
  const selPanel = document.getElementById('geoSelectedPanel');
  const selName = document.getElementById('geoSelName');
  const selCode = document.getElementById('geoSelCode');
  const closeBtn = document.getElementById('geoPanelClose');

  if (!viewport || !svg || !transformGroup) return;

  let scale = 1;
  let panX = 0;
  let panY = 0;
  let isDragging = false;
  let startX = 0;
  let startY = 0;

  function applyTransform() {
    transformGroup.setAttribute('transform', `translate(${panX}, ${panY}) scale(${scale})`);
  }

  function zoomBy(factor) {
    const next = Math.min(4, Math.max(0.75, scale * factor));
    const cx = GEO_BOUNDS.width / 2;
    const cy = GEO_BOUNDS.height / 2;
    panX = cx - ((cx - panX) * (next / scale));
    panY = cy - ((cy - panY) * (next / scale));
    scale = next;
    applyTransform();
  }

  document.getElementById('geoZoomIn')?.addEventListener('click', () => zoomBy(1.25));
  document.getElementById('geoZoomOut')?.addEventListener('click', () => zoomBy(0.8));
  document.getElementById('geoZoomReset')?.addEventListener('click', () => {
    scale = 1;
    panX = 0;
    panY = 0;
    applyTransform();
  });

  viewport.addEventListener('wheel', e => {
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 1.12 : 0.89);
  }, { passive: false });

  viewport.addEventListener('mousedown', e => {
    if (e.target.closest('.geo-pin-group') || e.target.closest('.geo-controls') || e.target.closest('.geo-selected-panel')) return;
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    viewport.classList.add('is-panning');
  });

  window.addEventListener('mousemove', e => {
    if (!isDragging) return;
    const rect = svg.getBoundingClientRect();
    const dx = ((e.clientX - startX) / rect.width) * GEO_BOUNDS.width;
    const dy = ((e.clientY - startY) / rect.height) * GEO_BOUNDS.height;
    panX += dx;
    panY += dy;
    startX = e.clientX;
    startY = e.clientY;
    applyTransform();
  });

  window.addEventListener('mouseup', () => {
    isDragging = false;
    viewport.classList.remove('is-panning');
  });

  // Hover tooltip & click selection on red location pins
  svg.querySelectorAll('.geo-pin-group').forEach(pin => {
    pin.addEventListener('mouseenter', e => {
      if (!tooltip || !tipName || !tipCode) return;
      tipName.textContent = pin.dataset.name || '';
      tipCode.textContent = pin.dataset.code || '';
      tooltip.classList.remove('hidden');
      const vRect = viewport.getBoundingClientRect();
      tooltip.style.left = `${Math.min(vRect.width - 210, Math.max(12, e.clientX - vRect.left + 14))}px`;
      tooltip.style.top = `${Math.max(12, e.clientY - vRect.top - 56)}px`;
    });

    pin.addEventListener('mousemove', e => {
      if (!tooltip || tooltip.classList.contains('hidden')) return;
      const vRect = viewport.getBoundingClientRect();
      tooltip.style.left = `${Math.min(vRect.width - 210, Math.max(12, e.clientX - vRect.left + 14))}px`;
      tooltip.style.top = `${Math.max(12, e.clientY - vRect.top - 56)}px`;
    });

    pin.addEventListener('mouseleave', () => {
      tooltip?.classList.add('hidden');
    });

    pin.addEventListener('click', () => {
      svg.querySelectorAll('.geo-pin-group.is-selected').forEach(el => el.classList.remove('is-selected'));
      pin.classList.add('is-selected');
      if (selPanel && selName && selCode) {
        selName.textContent = pin.dataset.name || '';
        selCode.textContent = pin.dataset.code || '';
        selPanel.classList.remove('hidden');
      }
    });
  });

  closeBtn?.addEventListener('click', () => {
    selPanel?.classList.add('hidden');
    svg.querySelectorAll('.geo-pin-group.is-selected').forEach(el => el.classList.remove('is-selected'));
  });
}
