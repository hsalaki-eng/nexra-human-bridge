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
var MIN_ANNUAL_CLOUD_FREE_OBSERVATIONS = 20; // Sensitivity-test 10/20/30.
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

// IMPORTANT: Annual V2.2 is not a 2012–2024 collection.
// Use the monthly V1 VCMCFG series and construct consistent calendar-year
// weighted means. Monthly V1 has avg_rad and cf_cvg; it is not identical to
// annual V2.x and does not remove all fires/boats/aurora artifacts.
var monthly = ee.ImageCollection('NOAA/VIIRS/DNB/MONTHLY_V1/VCMCFG');

function makeYearImage(year) {
  year = ee.Number(year);
  var start = ee.Date.fromYMD(year, 1, 1);
  var end = start.advance(1, 'year');
  var yearMonths = monthly.filterDate(start, end);

  // Weight each monthly mean radiance by the number of cloud-free observations
  // contributing to that pixel. This avoids an unweighted mean of unequal months.
  var weighted = yearMonths.map(function(img) {
    var rad = img.select('avg_rad');
    var coverage = img.select('cf_cvg');
    return rad.multiply(coverage).rename('rad_x_coverage')
      .addBands(coverage.rename('cf_cvg'));
  });

  var sums = weighted.sum();
  var totalCoverage = sums.select('cf_cvg');
  var annualMean = sums.select('rad_x_coverage')
    .divide(totalCoverage.max(1))
    .rename('annual_weighted_avg_rad')
    .updateMask(totalCoverage.gte(MIN_ANNUAL_CLOUD_FREE_OBSERVATIONS));

  return annualMean.addBands(totalCoverage.rename('annual_cf_cvg'))
    .set({
      'year': year,
      'dataset': 'NOAA/VIIRS/DNB/MONTHLY_V1/VCMCFG',
      'aggregation_method': 'cf_cvg_weighted_calendar_year_mean',
      'min_annual_cf_cvg': MIN_ANNUAL_CLOUD_FREE_OBSERVATIONS,
      'months_available': yearMonths.size()
    });
}

var years = ee.List.sequence(START_YEAR, END_YEAR);
var annualCountyRows = ee.FeatureCollection(years.map(function(y) {
  var image = makeYearImage(y);
  var stats = image.reduceRegions({
    collection: targets,
    reducer: ee.Reducer.mean(),
    scale: SCALE_M,
    tileScale: 4
  });
  return stats.map(function(f) {
    return f.set({
      'year': y,
      'dataset': 'NOAA/VIIRS/DNB/MONTHLY_V1/VCMCFG',
      'aggregation_method': 'cf_cvg_weighted_calendar_year_mean',
      'min_annual_cf_cvg': MIN_ANNUAL_CLOUD_FREE_OBSERVATIONS,
      'scale_m': SCALE_M,
      'aggregation_level': 'ADM2_shahrestan',
      'interpretation': 'nighttime_lighting_context_only_not_miner_evidence'
    });
  });
})).flatten();

print('Annual Shahrestan-level screening table:', annualCountyRows.limit(20));
Export.table.toDrive({
  collection: annualCountyRows,
  description: 'NEXRA_VIIRS_ADM2_2012_2024_MONTHLY_WEIGHTED',
  fileFormat: 'CSV'
});

// Optional visual context only; never interpret a bright pixel as a miner.
var latest = makeYearImage(END_YEAR);
Map.centerObject(targets, 8);
Map.addLayer(latest.select('annual_weighted_avg_rad'),
  {min: 0, max: 20}, 'VIIRS monthly-weighted annual radiance ' + END_YEAR);
Map.addLayer(targets, {}, 'Target ADM2 boundaries');
