
// Zero-build renderer for OpticTriageLane. Uses only DOM + inline SVG icons.
(function () {
  const E = window.BookingEngine, CFG = E.CFG;
  let st = E.createSchedule(CFG.mode, document.getElementById('seed').value);
  const body = document.getElementById('rows');

  function render() {
    const slots = CFG.slots.map(s => s.id + ':' + (s.coldCap !== undefined ? s.coldCap : 'open')).join(' | ');
    const stock = Object.entries(st.stock).map(([k,v]) => k + '=' + v).join(' | ');
    document.getElementById('hud').textContent =
      'accepted=' + st.accepted.length + ' rejected=' + st.rejected.length +
      ' | slots: ' + slots + ' | stock: ' + stock;
    body.innerHTML = st.log.slice(-30).map(l => '<li>' + l + '</li>').join('');
  }
  function submit() {
    const b = {
      id: document.getElementById('bid').value.trim(),
      day: Number(document.getElementById('day').value),
      window: Number(document.getElementById('window').value),
      slot: document.getElementById('slot').value,
      group: document.getElementById('group').value,
      dose: document.getElementById('dose').value,
      stop: document.getElementById('stop').value,
      holdMinutes: Number(document.getElementById('hold').value),
      dilation: document.getElementById('dilation').checked
    };
    b.id = b.id || ('B' + (st.accepted.length + st.rejected.length + 1));
    E.applyBooking(st, b);
    document.getElementById('bid').value = '';
    render();
  }
  document.getElementById('btn-book').onclick = submit;
  document.getElementById('btn-reset').onclick = () => {
    st = E.createSchedule(CFG.mode, document.getElementById('seed').value); render();
  };
  render();
})();
