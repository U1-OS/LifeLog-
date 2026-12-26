// WHO Child Growth Standards (0–24 months) LMS values for every month
// Source: World Health Organization Child Growth Standards (weight-for-age & length-for-age, 2006),
// copied from https://ftp.cdc.gov/pub/Health_Statistics/NCHS/growthcharts/ (WHO-*-for-age-Percentiles.csv).
// Interpolated by exact month age (0–24m). Descriptive educational comparison only — not a diagnosis.

const WHO_WEIGHT_BOYS = [
  [0, 0.3487, 3.3464, 0.14602],
  [1, 0.2297, 4.4709, 0.13395],
  [2, 0.197, 5.5675, 0.12385],
  [3, 0.1738, 6.3762, 0.11727],
  [4, 0.1553, 7.0023, 0.11316],
  [5, 0.1395, 7.5105, 0.1108],
  [6, 0.1257, 7.934, 0.10958],
  [7, 0.1134, 8.297, 0.10902],
  [8, 0.1021, 8.6151, 0.10882],
  [9, 0.0917, 8.9014, 0.10881],
  [10, 0.082, 9.1649, 0.10891],
  [11, 0.073, 9.4122, 0.10906],
  [12, 0.0644, 9.6479, 0.10925],
  [13, 0.0563, 9.8749, 0.10949],
  [14, 0.0487, 10.0953, 0.10976],
  [15, 0.0413, 10.3108, 0.11007],
  [16, 0.0343, 10.5228, 0.11041],
  [17, 0.0275, 10.7319, 0.11079],
  [18, 0.0211, 10.9385, 0.11119],
  [19, 0.0148, 11.143, 0.11164],
  [20, 0.0087, 11.3462, 0.11211],
  [21, 0.0029, 11.5486, 0.11261],
  [22, -0.0028, 11.7504, 0.11314],
  [23, -0.0083, 11.9514, 0.11369],
  [24, -0.0137, 12.1515, 0.11426],
];

const WHO_WEIGHT_GIRLS = [
  [0, 0.3809, 3.2322, 0.14171],
  [1, 0.1714, 4.1873, 0.13724],
  [2, 0.0962, 5.1282, 0.13],
  [3, 0.0402, 5.8458, 0.12619],
  [4, -0.005, 6.4237, 0.12402],
  [5, -0.043, 6.8985, 0.12274],
  [6, -0.0756, 7.297, 0.12204],
  [7, -0.1039, 7.6422, 0.12178],
  [8, -0.1288, 7.9487, 0.12181],
  [9, -0.1507, 8.2254, 0.12199],
  [10, -0.17, 8.48, 0.12223],
  [11, -0.1872, 8.7192, 0.12247],
  [12, -0.2024, 8.9481, 0.12268],
  [13, -0.2158, 9.1699, 0.12283],
  [14, -0.2278, 9.387, 0.12294],
  [15, -0.2384, 9.6008, 0.12299],
  [16, -0.2478, 9.8124, 0.12303],
  [17, -0.2562, 10.0226, 0.12306],
  [18, -0.2637, 10.2315, 0.12309],
  [19, -0.2703, 10.4393, 0.12315],
  [20, -0.2762, 10.6464, 0.12323],
  [21, -0.2815, 10.8534, 0.12335],
  [22, -0.2862, 11.0608, 0.1235],
  [23, -0.2903, 11.2688, 0.12369],
  [24, -0.2941, 11.4775, 0.1239],
];

const WHO_LENGTH_BOYS = [
  [0, 1, 49.8842, 0.03795],
  [1, 1, 54.7244, 0.03557],
  [2, 1, 58.4249, 0.03424],
  [3, 1, 61.4292, 0.03328],
  [4, 1, 63.886, 0.03257],
  [5, 1, 65.9026, 0.03204],
  [6, 1, 67.6236, 0.03165],
  [7, 1, 69.1645, 0.03139],
  [8, 1, 70.5994, 0.03124],
  [9, 1, 71.9687, 0.03117],
  [10, 1, 73.2812, 0.03118],
  [11, 1, 74.5388, 0.03125],
  [12, 1, 75.7488, 0.03137],
  [13, 1, 76.9186, 0.03154],
  [14, 1, 78.0497, 0.03174],
  [15, 1, 79.1458, 0.03197],
  [16, 1, 80.2113, 0.03222],
  [17, 1, 81.2487, 0.0325],
  [18, 1, 82.2587, 0.03279],
  [19, 1, 83.2418, 0.0331],
  [20, 1, 84.1996, 0.03342],
  [21, 1, 85.1348, 0.03376],
  [22, 1, 86.0477, 0.0341],
  [23, 1, 86.941, 0.03445],
  [24, 1, 87.8161, 0.03479],
];

const WHO_LENGTH_GIRLS = [
  [0, 1, 49.1477, 0.0379],
  [1, 1, 53.6872, 0.0364],
  [2, 1, 57.0673, 0.03568],
  [3, 1, 59.8029, 0.0352],
  [4, 1, 62.0899, 0.03486],
  [5, 1, 64.0301, 0.03463],
  [6, 1, 65.7311, 0.03448],
  [7, 1, 67.2873, 0.03441],
  [8, 1, 68.7498, 0.0344],
  [9, 1, 70.1435, 0.03444],
  [10, 1, 71.4818, 0.03452],
  [11, 1, 72.771, 0.03464],
  [12, 1, 74.015, 0.03479],
  [13, 1, 75.2176, 0.03496],
  [14, 1, 76.3817, 0.03514],
  [15, 1, 77.5099, 0.03534],
  [16, 1, 78.6055, 0.03555],
  [17, 1, 79.671, 0.03576],
  [18, 1, 80.7079, 0.03598],
  [19, 1, 81.7182, 0.0362],
  [20, 1, 82.7036, 0.03643],
  [21, 1, 83.6654, 0.03666],
  [22, 1, 84.604, 0.03688],
  [23, 1, 85.5202, 0.03711],
  [24, 1, 86.4153, 0.03734],
];

function normCdf(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

function interpolateLms(table, ageMonths) {
  if (ageMonths <= table[0][0]) return table[0];
  if (ageMonths >= table[table.length - 1][0]) return table[table.length - 1];
  for (let i = 0; i < table.length - 1; i++) {
    const a = table[i];
    const b = table[i + 1];
    if (ageMonths >= a[0] && ageMonths <= b[0]) {
      const ratio = (ageMonths - a[0]) / (b[0] - a[0]);
      return [
        ageMonths,
        a[1] + (b[1] - a[1]) * ratio,
        a[2] + (b[2] - a[2]) * ratio,
        a[3] + (b[3] - a[3]) * ratio,
      ];
    }
  }
  return table[table.length - 1];
}

export function correctedAgeDays(chronologicalDays, gestationalWeeks = 40) {
  const weeks = Math.min(42, Math.max(22, Number(gestationalWeeks) || 40));
  if (weeks >= 37) return Math.max(0, chronologicalDays);
  const premDays = (40 - weeks) * 7;
  return Math.max(0, chronologicalDays - premDays);
}

export function whoReferenceForMeasurement({ metric, value, chronologicalDays, sex, gestationalWeeks = 40 }) {
  if (!Number.isFinite(value) || value <= 0 || !Number.isFinite(chronologicalDays) || chronologicalDays < 0) return null;
  // The reference differs by sex, so there is no comparison until a caregiver chooses one.
  if (sex !== 'female' && sex !== 'male') return null;
  const effDays = correctedAgeDays(chronologicalDays, gestationalWeeks);
  const ageMonths = effDays / 30.4375;
  if (ageMonths > 24.5) return null;

  const isGirl = sex !== 'male';
  const table = metric === 'weight'
    ? (isGirl ? WHO_WEIGHT_GIRLS : WHO_WEIGHT_BOYS)
    : (metric === 'height' ? (isGirl ? WHO_LENGTH_GIRLS : WHO_LENGTH_BOYS) : null);
  if (!table) return null;

  const [, L, M, S] = interpolateLms(table, ageMonths);
  const z = Math.abs(L) < 1e-6
    ? Math.log(value / M) / S
    : (Math.pow(value / M, L) - 1) / (L * S);
  const clampedZ = Math.max(-4.5, Math.min(4.5, z));
  const percentile = Math.max(1, Math.min(99, Math.round(normCdf(clampedZ) * 100)));

  return {
    median: Number(M.toFixed(metric === 'weight' ? 2 : 1)),
    zScore: Number(clampedZ.toFixed(2)),
    percentile,
    correctedDays: effDays,
    isCorrected: gestationalWeeks < 37,
  };
}
