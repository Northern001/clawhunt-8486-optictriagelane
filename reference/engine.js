
(function (root) {
  'use strict';
  const CFG = {"mode": "OpticTriageLane", "optometristCap": 3, "dilationLockWindows": 2, "lanes": [{"id": "L1", "optometrist": "Opt-A", "dilationLockUntil": 0}, {"id": "L2", "optometrist": "Opt-B", "dilationLockUntil": 0}, {"id": "L3", "optometrist": "Opt-C", "dilationLockUntil": 0}, {"id": "L4", "optometrist": "Opt-A", "dilationLockUntil": 0}]};

  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function createSchedule(mode, seed) {
    const rng = mulberry32(hashSeed(String(seed)));
    return {
      mode, seed: String(seed), accepted: [], rejected: [],
      slots: JSON.parse(JSON.stringify(CFG.slots || CFG.lanes || CFG.berths || [])),
      stock: JSON.parse(JSON.stringify(CFG.stock || {})),
      locks: {}, log: []
    };
  }
  // booking: {id, day, window, slot, group, dose, stop, holdMinutes}
  function applyBooking(st, b) {
    const mode = st.mode;
    let reason = null;
    const slot = st.slots.find(s => s.id === b.slot);
    if (st.accepted.some(a => a.slot === b.slot && a.window === b.window)) reason = 'double_booking';
    else if (mode === 'MeadowVaccine') {
      if (!slot) reason = 'unknown_slot';
      else if (!(CFG.eligibility[b.group] || []).includes(b.dose)) reason = 'dose_eligibility';
      else if (slot.coldCap <= 0) reason = 'cold_chain_full';
      else if (b.holdMinutes > CFG.holdLimit) reason = 'expired_hold';
      else slot.coldCap -= 1;
    } else if (mode === 'RuralClinicLoop') {
      const stop = CFG.stops.find(s => s.id === b.stop);
      if (!stop) reason = 'unknown_stop';
      else if (!stop.visitDays.includes(b.day)) reason = 'travel_day_closed';
      else if (CFG.resupplyDays.includes(b.day)) reason = 'resupply_lock';
      else if ((st.stock[b.stop] || 0) < 1) reason = 'kit_stock_empty';
      else st.stock[b.stop] = (st.stock[b.stop] || 0) - 1;
    } else if (mode === 'OpticTriageLane') {
      const lane = st.slots.find(l => l.id === b.slot);
      if (!lane) reason = 'unknown_lane';
      else if (lane.dilationLockUntil > b.window) reason = 'dilation_wait_lock';
      else if ((st.locks['opt:' + lane.optometrist] || 0) >= CFG.optometristCap) reason = 'workload_cap';
      else {
        st.locks['opt:' + lane.optometrist] = (st.locks['opt:' + lane.optometrist] || 0) + 1;
        if (b.dilation) lane.dilationLockUntil = b.window + CFG.dilationLockWindows;
      }
    } else if (mode === 'HarborVaccineBay') {
      const berth = CFG.berths.find(x => x.id === b.slot);
      if (!berth) reason = 'unknown_berth';
      else if (b.window < berth.openFrom || b.window > berth.openTo) reason = 'berth_window_closed';
      else if ((st.stock[berth.cooler] || 0) < 1) reason = 'cold_box_stock';
      else if (b.holdMinutes > CFG.holdLimit) reason = 'cold_chain_break';
      else {
        st.stock[berth.cooler] = (st.stock[berth.cooler] || 0) - 1;
        if (st.stock[berth.cooler] === 0 && CFG.restockNeeded.includes(berth.cooler)) st.locks['restock:' + berth.cooler] = true;
      }
    }
    if (reason) { st.rejected.push({id: b.id, reason}); st.log.push('REJECT ' + b.id + ' ' + reason); }
    else { st.accepted.push(b); st.log.push('ACCEPT ' + b.id + ' ' + b.slot + ' ' + b.window); }
    return reason;
  }
  function runTraces(mode, seed, bookings) {
    const st = createSchedule(mode, seed);
    for (const b of bookings) applyBooking(st, b);
    return {
      mode, seed: String(seed), accepted: st.accepted.length, rejected: st.rejected.length,
      accepted_ids: st.accepted.map(b => b.id),
      rejected_reasons: st.rejected.map(r => r.id + ':' + r.reason),
      remaining_stock: st.stock
    };
  }
  const API = {CFG, hashSeed, mulberry32, createSchedule, applyBooking, runTraces};
  root.BookingEngine = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
