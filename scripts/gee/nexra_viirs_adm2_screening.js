// NEXRA Mining Radar — VIIRS county-level screening (Google Earth Engine)
// Scope: coarse administrative aggregation only. This does NOT locate individual miners.
// Upload the public Iran ADM2 boundary GeoJSON to your own GEE Assets, then set ASSET_ID.
// Inspect the imported feature properties and confirm NAME_FIELD before exporting.
// No building-level exports, private-network scans, or person-level inference.

var ASSET_ID = 'users/REPLACE_ME/iran_adm2';
var NAME_FIELD = 'shapeName';
var TARGET_NAMES = [
  'Varamin', 'Pishva', 'Qarchak', 'Pakdasht',
  'Damavand', 'Firuzkuh', 'Pardis'
];
var START_YEAR = 2012;
var END_YEAR = 2025; // Last complete calendar year; 2026 is incomplete in the catalog.
var MIN_ANNUAL_CLOUD_FREE_OBSERVATIONS = 20; // Sensitivity-test 10/20/30.
var SCALE_M = 463.83;
// Safety latch: keep false for the first run. Set true ONLY after the Console
// shows exactly one match for every target and exactly 7 matched ADM2 features.
var PREFLIGHT_CONFIRMED = false;

var boundaries = ee.FeatureCollection(ASSET_ID);
print('Boundary example — inspect properties and name spelling:', boundaries.first());

var nameAudit = ee.FeatureCollection(TARGET_NAMES.map(function(n) {
  return ee.Feature(null, {
    target_name: n,
    exact_match_count: boundaries.filter(ee.Filter.eq(NAME_FIELD, n)).size()
  });
}));
print('PRE-FLIGHT — each target must have exactly one exact match:', nameAudit);
var targets = boundaries.filter(ee.Filter.inList(NAME_FIELD, TARGET_NAMES));
print('Matched target ADM2 features (expected 7):', targets.size(), targets);

// Do not splice these two products into one trend. Export them as separate
// product series and compare only overlapping years (2014 onward).
var PRODUCTS = [
  {
    id: 'NOAA/VIIRS/DNB/MONTHLY_V1/VCMCFG',
    label: 'VCMCFG',
    firstYear: 2012
  },
  {
    id: 'NOAA/VIIRS/DNB/MONTHLY_V1/VCMSLCFG',
    label: 'VCMSLCFG',
    firstYear: 2014
  }
];

function makeYearImage(collection, year, productId, productLabel) {
  year = ee.Number(year);
  var start = ee.Date.fromYMD(year, 1, 1);
  var end = start.advance(1, 'year');
  var yearMonths = collection.filterDate(start, end);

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
      'dataset': productId,
      'product_label': productLabel,
      'aggregation_method': 'cf_cvg_weighted_calendar_year_mean',
      'min_annual_cf_cvg': MIN_ANNUAL_CLOUD_FREE_OBSERVATIONS,
      'months_available': yearMonths.size(),
      'calendar_year_complete': yearMonths.size().eq(12)
    });
}

var productRows = PRODUCTS.map(function(product) {
  var collection = ee.ImageCollection(product.id);
  var years = ee.List.sequence(product.firstYear, END_YEAR);

  return ee.FeatureCollection(years.map(function(y) {
    var image = makeYearImage(collection, y, product.id, product.label);
    var stats = image.reduceRegions({
      collection: targets,
      reducer: ee.Reducer.mean(),
      scale: SCALE_M,
      tileScale: 4
    });

    return stats.map(function(f) {
      var monthCount = collection.filterDate(
        ee.Date.fromYMD(y, 1, 1), ee.Date.fromYMD(y, 1, 1).advance(1, 'year')
      ).size();
      return f.set({
        'year': y,
        'dataset': product.id,
        'product_label': product.label,
        'aggregation_method': 'cf_cvg_weighted_calendar_year_mean',
        'min_annual_cf_cvg': MIN_ANNUAL_CLOUD_FREE_OBSERVATIONS,
        'months_available': monthCount,
        'calendar_year_complete': monthCount.eq(12),
        'scale_m': SCALE_M,
        'aggregation_level': 'ADM2_shahrestan',
        'interpretation': 'nighttime_lighting_context_only_not_miner_evidence',
        'product_comparison_rule': 'compare_products_separately_only_in_overlap'
      });
    });
  })).flatten();
});

// Merge the two server-side FeatureCollections explicitly; this avoids
// wrapping computed FeatureCollection objects inside a new constructor.
var annualCountyRows = ee.FeatureCollection(productRows[0]).merge(productRows[1]);
print('Annual Shahrestan screening rows — products kept separate:',
  annualCountyRows.limit(30));

if (PREFLIGHT_CONFIRMED) {
  Export.table.toDrive({
    collection: annualCountyRows,
    description: 'NEXRA_VIIRS_ADM2_2012_2025_DUAL_MONTHLY_PRODUCTS',
    fileFormat: 'CSV'
  });
  print('EXPORT TASK CREATED — review and submit it manually in the Tasks tab.');
} else {
  print('EXPORT BLOCKED: inspect nameAudit; require seven exact_match_count=1 rows and targets.size()=7, then set PREFLIGHT_CONFIRMED=true and rerun.');
}

// Map layer is context only, not a miner detector.
var latestCollection = ee.ImageCollection(PRODUCTS[0].id);
var latest = makeYearImage(latestCollection, END_YEAR, PRODUCTS[0].id, PRODUCTS[0].label);
Map.centerObject(boundaries, 5);
Map.addLayer(latest.select('annual_weighted_avg_rad'),
  {min: 0, max: 20}, 'VCMCFG annual radiance ' + END_YEAR);
Map.addLayer(targets, {}, 'Target ADM2 boundaries');
