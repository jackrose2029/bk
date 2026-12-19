// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is driving a stage blind on the co-driver's calls fun for three stages in a row?
// Date: 2026-12-18
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- Stage and road ----
  stageLength:   { value: 2200, min: 800, max: 5000, step: 100 },  // m of road before the finish
  roadHalf:      { value: 4.0, min: 3, max: 6, step: 0.1 },        // m, half the road's width
  crestHeight:   { value: 1.7, min: 0, max: 4, step: 0.1 },        // m, height of a crest's hump
  treeDensity:   { value: 1.5, min: 0.2, max: 4, step: 0.1 },      // tries per 2 m of road, per side
  countdown:     { value: 3, min: 1, max: 5, step: 1 },            // s of start lights

  // ---- Car: longitudinal ----
  topSpeed:      { value: 47, min: 25, max: 70, step: 1 },         // m/s on gravel (about 170 km/h)
  accel:         { value: 10.5, min: 4, max: 20, step: 0.5 },      // m/s2 from a standstill
  brake:         { value: 16, min: 6, max: 30, step: 0.5 },        // m/s2
  reverseSpeed:  { value: 8, min: 3, max: 15, step: 0.5 },         // m/s
  rolling:       { value: 0.6, min: 0, max: 3, step: 0.1 },        // m/s2 coasting loss

  // ---- Car: steering and slide (easy-drift, turn-in) ----
  yawMax:        { value: 2.0, min: 0.8, max: 3.5, step: 0.05 },   // rad/s at low speed, full lock
  yawRef:        { value: 42, min: 15, max: 90, step: 1 },         // m/s; yaw falls off as speed nears this
  yawResp:       { value: 7, min: 2, max: 15, step: 0.5 },         // 1/s, how fast the nose follows the wheel
  steerSmooth:   { value: 8, min: 2, max: 20, step: 0.5 },         // 1/s, wheel smoothing
  gripGravel:    { value: 3.4, min: 0.5, max: 10, step: 0.1 },     // 1/s lateral slip decay on gravel
  gripTarmac:    { value: 7.5, min: 0.5, max: 14, step: 0.1 },     // 1/s on tarmac
  gripSnow:      { value: 2.0, min: 0.3, max: 8, step: 0.1 },      // 1/s on snow
  scrub:         { value: 0.5, min: 0, max: 2, step: 0.05 },       // speed lost per m/s of sideways slide, per s
  hbGrip:        { value: 0.3, min: 0.05, max: 1, step: 0.05 },    // grip kept with the handbrake on
  hbYaw:         { value: 1.55, min: 1, max: 3, step: 0.05 },      // extra rotation with the handbrake
  offGrip:       { value: 0.55, min: 0.1, max: 1, step: 0.05 },    // grip kept off the road
  offDrag:       { value: 0.55, min: 0, max: 3, step: 0.05 },      // 1/s speed loss off the road
  gravity:       { value: 9.8, min: 4, max: 20, step: 0.1 },       // m/s2, for crests and jumps

  // ---- Co-driver ----
  callLeadM:     { value: 40, min: 10, max: 120, step: 5 },        // m: a call comes this far before the bend...
  callLeadS:     { value: 2.0, min: 0.5, max: 5, step: 0.1 },      // ...plus this many seconds at current speed

  // ---- Rules and the field ----
  resetPenalty:  { value: 5, min: 0, max: 30, step: 1 },           // s added for each R reset
  offRoadLimit:  { value: 7, min: 3, max: 20, step: 1 },           // m beyond the road's edge where the off-the-road warning starts
  offRoadTime:   { value: 6, min: 2, max: 20, step: 1 },           // s you may stay that far out before the marshals put you back (+ the reset penalty)
  offRoadFar:    { value: 60, min: 20, max: 200, step: 5 },        // m beyond the edge: put back at once
  maxTimeFactor: { value: 1.6, min: 1.2, max: 3, step: 0.05 },     // max time = stage leader x this; over it is DNF
  rivalLeader:   { value: 1.07, min: 0.95, max: 1.4, step: 0.01 }, // leader's time as a multiple of the ideal line
  rivalJitter:   { value: 0.02, min: 0, max: 0.1, step: 0.005 },   // stage to stage form of the field
  idealLatGravel:{ value: 12, min: 4, max: 25, step: 0.5 },        // m/s2 cornering used for the ideal line, gravel
  idealLatTarmac:{ value: 15, min: 4, max: 30, step: 0.5 },        // tarmac
  idealLatSnow:  { value: 9, min: 3, max: 20, step: 0.5 },         // snow

  // ---- Camera (speed-shows) ----
  fovBase:       { value: 62, min: 40, max: 90, step: 1 },         // degrees at a standstill
  fovBoost:      { value: 14, min: 0, max: 30, step: 1 },          // degrees added at top speed
  camDist:       { value: 7.2, min: 3, max: 15, step: 0.1 },       // m behind the car
  camHeight:     { value: 2.6, min: 0.8, max: 6, step: 0.1 },      // m above the car
  camLag:        { value: 6, min: 1, max: 20, step: 0.5 },         // 1/s chase smoothing
};
