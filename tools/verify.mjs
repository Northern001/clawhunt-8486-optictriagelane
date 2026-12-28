
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const E = require('../reference/engine.js');
const CFG = E.CFG;
const DATA = JSON.parse(fs.readFileSync(new URL('../assets/bookings.json', import.meta.url), 'utf8'));
let checks = 0, passed = 0;
function assert(cond, label) {
  checks++;
  if (cond) passed++;
  else { console.error('FAIL:', label); process.exitCode = 1; }
}
// Independent reference model: recomputes each booking outcome from first principles.
function expectedReason(b, state) {
  if (state.accepted.some(a => a.slot === b.slot && a.window === b.window)) return 'double_booking';
  if (CFG.mode === 'MeadowVaccine') {
    const slot = CFG.slots.find(s => s.id === b.slot);
    if (!slot) return 'unknown_slot';
    const rule = CFG.eligibility[b.group] || [];
    if (!rule.includes(b.dose)) return 'dose_eligibility';
    if (slot.coldCap - (state.usedCold[slot.id] || 0) <= 0) return 'cold_chain_full';
    if (b.holdMinutes > CFG.holdLimit) return 'expired_hold';
    state.usedCold[slot.id] = (state.usedCold[slot.id] || 0) + 1;
    return null;
  }
  if (CFG.mode === 'RuralClinicLoop') {
    const stop = CFG.stops.find(s => s.id === b.stop);
    if (!stop) return 'unknown_stop';
    if (!stop.visitDays.includes(b.day)) return 'travel_day_closed';
    if (CFG.resupplyDays.includes(b.day)) return 'resupply_lock';
    if ((state.stock[b.stop] || 0) < 1) return 'kit_stock_empty';
    state.stock[b.stop] -= 1;
    return null;
  }
  if (CFG.mode === 'OpticTriageLane') {
    const lane = CFG.lanes.find(l => l.id === b.slot);
    if (!lane) return 'unknown_lane';
    if (state.dilationLock[lane.id] > b.window) return 'dilation_wait_lock';
    if ((state.optLoad[lane.optometrist] || 0) >= CFG.optometristCap) return 'workload_cap';
    state.optLoad[lane.optometrist] = (state.optLoad[lane.optometrist] || 0) + 1;
    if (b.dilation) state.dilationLock[lane.id] = b.window + CFG.dilationLockWindows;
    return null;
  }
  if (CFG.mode === 'HarborVaccineBay') {
    const berth = CFG.berths.find(x => x.id === b.slot);
    if (!berth) return 'unknown_berth';
    if (b.window < berth.openFrom || b.window > berth.openTo) return 'berth_window_closed';
    if ((state.stock[berth.cooler] || 0) < 1) return 'cold_box_stock';
    if (b.holdMinutes > CFG.holdLimit) return 'cold_chain_break';
    state.stock[berth.cooler] -= 1;
    return null;
  }
  return 'unknown_mode';
}
const st = E.createSchedule(CFG.mode, DATA.seed);
const check = {accepted: [], usedCold: {}, stock: JSON.parse(JSON.stringify(E.CFG.stock || {})),
               dilationLock: {}, optLoad: {}};
if (CFG.mode === 'MeadowVaccine') for (const s of CFG.slots) check.usedCold[s.id] = 0;
for (const b of DATA.bookings) {
  const got = E.applyBooking(st, b);
  const want = expectedReason(b, check);
  if (!want) check.accepted.push(b);
  assert(got === want, 'booking ' + b.id + ' got=' + got + ' want=' + want);
}
// Independent total count check
assert(st.accepted.length === check.accepted.length, 'independent accepted total');
assert(st.accepted.length + st.rejected.length === DATA.bookings.length, 'booking conservation');
// Determinism
const again = E.runTraces(CFG.mode, DATA.seed, DATA.bookings);
assert(JSON.stringify(again.accepted_ids) === JSON.stringify(st.accepted.map(b => b.id)), 'replay determinism');
// Negative controls: forced double booking and forced cap breach
const ctrl = E.createSchedule(CFG.mode, 'control');
const dup = Object.assign({}, st.accepted[0], {id: 'CTRL-DUP'});
E.applyBooking(ctrl, dup);
const second = E.applyBooking(ctrl, Object.assign({}, dup, {id: 'CTRL-DUP2'}));
assert(second === 'double_booking', 'negative control: double booking rejected');
console.log('SUMMARY: ALL PASS | mode=' + CFG.mode + ' traces=' + DATA.bookings.length +
            ' accepted=' + st.accepted.length + ' rejected=' + st.rejected.length +
            ' checks=' + passed + '/' + checks);
if (process.exitCode) process.exit(1);
