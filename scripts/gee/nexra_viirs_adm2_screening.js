// NEXRA Mining Radar — VIIRS county-level screening (Google Earth Engine)
// Scope: coarse administrative aggregation only. This does NOT locate individual miners.
// Input: upload the public Iran ADM2 boundary GeoJSON/SHapefile to your own GEE Assets,
// then set ASSET_ID and NAME_FIELD after inspecting the imported feature properties.
// No building-level exports, no private-network scans, no person-level inference.

var ASSET_ID = 'users/REPLACE_ME/iran_adm2';
var NAME_FIELD = 'shapeName'; // geoBoundaries standardized name property; verify against first feature.
var TARGET_NAMES = [
  'Varamin', 'Pishva', 'Qarchak', 'Pakdasht',
  'Damavand', 'Firuzkuh', 'Pardis'
];
var START_YEAR = 2012;
var END_YEAR = 2024;
var MIN_CLOUD_FREE_OBSERVATIONS = 20; // Screening threshold; sensitivity-test this.
var SCALE_M = 463.83;

var boundaries = ee.FeatureCollection(ASSET_ID);
print('Boundary example — inspect property names/values:', boundaries.first());
var nameAudit = ee.FeatureCollection(TARGET_NAMES.map(function(n) {
  return ee.Feature(null, {
    target_name: n,
    exact_match_count: boundaries.filter(ee.Filter.eq(NAME_FIELD, n)).size()
  });
}));
print('PRE-FLIGHT — each target must have exactly one exact match:', nameAudit);
var targets = boundaries.filter(ee.Filter.inList(NAME_FIELD, TARGET_NAMES));
print('Matched target ADM2 features (expected 7):', targets.size(), targets);

var annual = ee.ImageCollection('NOAA/VIIRS/DNB/ANNUAL_V22');
var years = ee.List.sequence(START_YEAR, END_YEAR);

var annualCountyRows = ee.FeatureCollection(years.map(function(y) {
  y = ee.Number(y);
  var image = ee.Image(annual.filter(ee.Filter.calendarRange(y, y, 'year')).first());
  var valid = image.select('cf_cvg').gte(MIN_CLOUD_FREE_OBSERVATIONS);
  var screened = image.select(['average', 'median', 'maximum', 'cf_cvg', 'cvg'])
    .updateMask(valid);

  var stats = screened.reduceRegions({
    collection: targets,
    reducer: ee.Reducer.mean(),
    scale: SCALE_M,
    tileScale: 4
  });
  return stats.map(function(f) {
    return f.set({
      'year': y,
      'dataset': 'NOAA/VIIRS/DNB/ANNUAL_V22',
      'min_cf_cvg': MIN_CLOUD_FREE_OBSERVATIONS,
      'scale_m': SCALE_M,
      'aggregation_level': 'ADM2_shahrestan',
      'interpretation': 'nighttime_lighting_context_only_not_miner_evidence'
    });
  });
})).flatten();

print('Annual Shahrestan-level screening table:', annualCountyRows.limit(20));
Export.table.toDrive({
  collection: annualCountyRows,
  description: 'NEXRA_VIIRS_ADM2_2012_2024',
  fileFormat: 'CSV'
});

// Optional visual context only; never interpret a bright pixel as a miner.
var latest = ee.Image(annual.filter(ee.Filter.calendarRange(END_YEAR, END_YEAR, 'year')).first());
Map.centerObject(targets, 8);
Map.addLayer(latest.select('average'), {min: 0, max: 20}, 'VIIRS annual average radiance');
Map.addLayer(targets, {}, 'Target ADM2 boundaries');
