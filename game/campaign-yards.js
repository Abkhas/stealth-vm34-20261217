// The campaign is arithmetic the cover can show: 56 named night
// yards, each played under 8 wagon patterns (which loose wagon
// rolls, and when), gives 448 levels. Three medals a level —
// unseen, under par, key kept whole — gives 1,344. Every number
// here is summed by tools/verify.mjs, never typed onto the cover
// by hand-waving.

export const YARD_NAMES = [
  'Turntable Yard', 'Cinder Siding', 'Lantern Row', 'Coal Stage',
  'Signal Gantry', 'Water Crane', 'Ash Pit', 'Goods Shed',
  'Brake Van Corner', 'Lamp Room', 'Points Lever Bank', 'Fog Hut',
  'Cattle Dock', 'Parcel Platform', 'Engine Shed Mouth', 'Turntable Pit',
  'Sand Drag', 'Buffer Stop Row', 'Wagon Repair Road', 'Oil Store',
  'Fire Devil Corner', 'Shunters Cabin', 'Catch Points', 'Headshunt',
  'Milepost 9', 'Bridge Abutment', 'Culvert Mouth', 'Embankment Steps',
  'Relay Room', 'Telegraph Poles', 'Crossover Diamond', 'Slip Points',
  'Refuge Siding', 'Long Siding', 'Short Siding', 'Arrival Road',
  'Departure Road', 'Pilot Road', 'Loco Coal Road', 'Turntable Approach',
  'Weighbridge', 'Crane Road', 'Timber Stack', 'Barrel Store',
  'Rope Walk', 'Tarpaulin Shed', 'Wheel Lathe', 'Boiler Shop Door',
  'Night Foreman Office', 'Lost Property Van', 'Mail Coach Road',
  'Milk Churn Platform', 'Horse Box Road', 'Carriage Sidings',
  'Washer Plant', 'Last Turntable',
];

export const WAGON_PATTERNS = [
  { name: 'First Roll', rollEvery: 12, wagon: 'coal wagon' },
  { name: 'Second Roll', rollEvery: 12, wagon: 'timber wagon' },
  { name: 'Brake Test', rollEvery: 11, wagon: 'brake van' },
  { name: 'Shunt and Settle', rollEvery: 13, wagon: 'tank wagon' },
  { name: 'Loose Coupling', rollEvery: 10, wagon: 'cattle wagon' },
  { name: 'Fog Roll', rollEvery: 12, wagon: 'parcel van' },
  { name: 'Night Goods', rollEvery: 11, wagon: 'open wagon' },
  { name: 'Last Wagon Home', rollEvery: 14, wagon: 'signal van' },
];

// 24 kinds of cover a fox can be hidden by or behind. The cream
// gravel path is the moving one; the rest stand still and break
// sight lines, which is why the bot routes between them.
export const COVER_KINDS = [
  'cream gravel path', 'coal wagon', 'timber wagon', 'brake van',
  'tank wagon', 'cattle wagon', 'parcel van', 'open wagon',
  'signal van', 'water crane', 'lamp room wall', 'goods shed door',
  'barrel stack', 'crate stack', 'tarpaulin heap', 'buffer stop',
  'signal gantry leg', 'points lever bank', 'fog hut', 'ash pit rim',
  'cattle dock fence', 'timber stack', 'oil drum row', 'turntable pit edge',
];

export const KEY_VALUE = 1260;

export function levelAt(index) {
  const yard = Math.floor(index / WAGON_PATTERNS.length) % YARD_NAMES.length;
  const pattern = index % WAGON_PATTERNS.length;
  return {
    index,
    number: index + 1,
    yard: YARD_NAMES[yard],
    pattern: WAGON_PATTERNS[pattern],
    parSeconds: 47 - Math.min(12, Math.floor(index / 40)),
    keyValue: KEY_VALUE,
  };
}

export const TOTALS = {
  yards: YARD_NAMES.length,
  patterns: WAGON_PATTERNS.length,
  levels: YARD_NAMES.length * WAGON_PATTERNS.length,
  medals: YARD_NAMES.length * WAGON_PATTERNS.length * 3,
  coverKinds: COVER_KINDS.length,
  keyValue: KEY_VALUE,
  totalKeyValue: YARD_NAMES.length * WAGON_PATTERNS.length * KEY_VALUE,
};
