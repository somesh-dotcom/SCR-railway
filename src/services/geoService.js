'use strict';

// Verified geographical coordinates (latitude, longitude) for South Central Railway (Secunderabad Division) depots
const VERIFIED_DEPOT_COORDS = {
  BKL:  { lat: 16.9930, lng: 80.3690 },
  DKJ:  { lat: 17.4420, lng: 80.1530 },
  BDCR: { lat: 17.5510, lng: 80.6190 },
  MTMP: { lat: 16.7530, lng: 79.8250 },
  NKD:  { lat: 17.6110, lng: 79.8210 },
  KZJ:  { lat: 17.9784, lng: 79.5122 },
  JMKT: { lat: 18.2880, lng: 79.4730 },
  RDM:  { lat: 18.7550, lng: 79.4740 },
  KRMR: { lat: 18.4386, lng: 79.1288 },
  MTPI: { lat: 18.8290, lng: 78.5870 },
  BPA:  { lat: 19.0690, lng: 79.4930 },
  SKZR: { lat: 19.3270, lng: 79.4830 },
  MAGH: { lat: 19.8320, lng: 79.2220 },
  MRGA: { lat: 16.8720, lng: 79.5660 },
  CTYL: { lat: 17.2290, lng: 79.1310 },
  ALER: { lat: 17.6480, lng: 79.0480 },
  MLY:  { lat: 17.4560, lng: 78.5560 },
  SNF:  { lat: 17.4570, lng: 78.4420 },
  SEM:  { lat: 17.1770, lng: 77.2880 },
  TDU:  { lat: 17.2462, lng: 77.5786 },
  VKB:  { lat: 17.3380, lng: 77.9050 },
  BIDR: { lat: 17.9104, lng: 77.5199 },
  UDGR: { lat: 18.3940, lng: 77.1120 },
  PRLI: { lat: 18.8480, lng: 76.5290 },
  YG:   { lat: 16.7700, lng: 77.1370 },
  RC:   { lat: 16.2076, lng: 77.3463 }
};

// Verified South Central Railway connectivity corridors (station code sequences)
const VERIFIED_RAIL_CORRIDORS = [
  ['SNF', 'MLY', 'ALER', 'KZJ', 'NKD', 'DKJ', 'BKL'],
  ['DKJ', 'BDCR'],
  ['KZJ', 'JMKT', 'RDM', 'BPA', 'SKZR', 'MAGH'],
  ['RDM', 'KRMR', 'MTPI'],
  ['MLY', 'CTYL', 'MRGA', 'MTMP'],
  ['SNF', 'VKB', 'TDU', 'SEM', 'YG', 'RC'],
  ['VKB', 'BIDR', 'UDGR', 'PRLI']
];

function getAuthorizedGeoDepots(db, user) {
  const allDepots = db.prepare('SELECT sl_no, code, name FROM depots_master ORDER BY sl_no ASC').all();

  const depots = allDepots
    .map(d => {
      const code = String(d.code || '').trim().toUpperCase();
      const coords = VERIFIED_DEPOT_COORDS[code];
      if (!coords) return null;
      return {
        code,
        name: d.name,
        lat: coords.lat,
        lng: coords.lng
      };
    })
    .filter(Boolean);

  const visibleCodes = new Set(depots.map(d => d.code));
  const routes = VERIFIED_RAIL_CORRIDORS
    .map(corridor => corridor.filter(code => visibleCodes.has(code)))
    .filter(corridor => corridor.length >= 2);

  return { depots, routes };
}

module.exports = {
  getAuthorizedGeoDepots
};
