// Gobble Dash — every tuning number and colour in one place. The lane is a
// dirt track through an autumn farm; the turkey runs away from the camera
// (-z) while the world scrolls toward it, so no rule below depends on the
// screen size.
const CFG = {
  /** The three lanes the turkey can run in, in world x. */
  lanes: [-3.4, 0, 3.4],

  /** How far the turkey has to run to reach the forest and escape. */
  escapeDistance: 1500,

  player: {
    startGap: 14, // metres between the turkey and the farmer at the start
    maxGap: 16, // the farmer never falls further behind than this
    gapRecover: 0.55, // metres per second the gap grows while running clean
    hitGapLoss: 6, // metres the farmer gains when the turkey stumbles
    catchGap: 0, // gap at or below this means the farmer grabs the turkey
    lives: 3,
    invulnerable: 1.6, // seconds of blinking safety after a stumble
    jumpVelocity: 9.2,
    gravity: -26,
    slideTime: 0.62, // seconds a slide lasts
    laneTime: 0.16, // seconds to glide into the next lane
  },

  speed: {
    start: 12,
    perMetre: 0.006, // extra m/s per metre run
    max: 26,
    hitDip: 5, // m/s lost for a moment after a stumble
  },

  spawn: {
    firstAt: 55, // metres before the first obstacle appears
    gapMin: 16, // closest two obstacle rows may be, in metres
    gapMax: 30,
    viewAhead: 130, // how far ahead of the turkey obstacles spawn
    despawnBehind: 18, // metres behind the turkey before recycling
  },

  points: { perMetre: 1, corn: 10, pie: 25, goldenCorn: 50 },

  colours: {
    sky: 0xf7b267,
    fog: 0xf2b879,
    ground: 0x7a9b4e,
    dirt: 0xb98a56,
    dirtEdge: 0x8a5f33,
    turkeyBody: 0x8a5230,
    turkeyWing: 0x6e3f22,
    turkeyHead: 0xd8c8b8,
    turkeyBeak: 0xf2a541,
    turkeyWattle: 0xe5534b,
    turkeyTail: [0xa0522d, 0xd2691e, 0xe8a33c, 0xc0392b],
    farmerShirt: 0xc0392b,
    farmerOveralls: 0x2e5fa3,
    farmerSkin: 0xe8b98a,
    farmerHat: 0xe8c96a,
    hay: 0xe8c96a,
    fence: 0x7a4a26,
    oven: 0x3a3f4a,
    ovenGlow: 0xff7a2e,
    knifeBlade: 0xdfe6ee,
    knifeHandle: 0x5a2d12,
    corn: 0xf2c94c,
    cornHusk: 0x4e9b3a,
    pie: 0xe07b39,
    treeTrunk: 0x6b4423,
    treeLeaf: [0xd2691e, 0xe8a33c, 0xc0392b, 0xa0522d],
    barn: 0xa33327,
    barnRoof: 0x5a2d12,
    pumpkin: 0xe07b39,
    cloud: 0xfff3e0,
    text: 0xfff7e8,
    danger: 0xff5a3c,
    gold: 0xffb02e,
  },

  /** Where the best score is kept between visits (this browser only). */
  bestKey: 'gobble-dash.best',
};
