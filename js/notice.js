/* Notice to Mariners — admin yazır, istifadəçi sayta ilk daxil olanda bir dəfə görür və təsdiq edir. */
(function () {
  'use strict';
  const ACK = 'seamanog_notice_ack';
  const KINDS = {
    info: { label: 'MƏLUMAT', name: 'Məlumat' },
    important: { label: 'MÜHÜM', name: 'Mühüm' },
    urgent: { label: 'TƏCİLİ', name: 'Təcili' }
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  let memAck = null;
  const getAck = () => { try { return localStorage.getItem(ACK); } catch (e) { return memAck; } };
  const setAck = id => { memAck = id; try { localStorage.setItem(ACK, id); } catch (e) {} };

  const ROSE = '<svg class="mn-rose" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="34" stroke-dasharray="2 4"/><path d="M50 6l6 38 38 6-38 6-6 38-6-38-38-6 38-6z" fill="currentColor" fill-opacity=".14"/><path d="M50 18v64M18 50h64" stroke-opacity=".5"/><circle cx="50" cy="50" r="3" fill="currentColor"/></svg>';
  const CHECK = '<svg class="mn-chk" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle class="mn-chk-c" cx="12" cy="12" r="10"/><path class="mn-chk-p" d="M7.5 12.5l3 3 6-6.5"/></svg>';

  function numOf(n) {
    const d = new Date(n.ts || Date.now());
    return '№ ' + d.getFullYear() + '/' + pad(d.getMonth() + 1) + '-' + String(parseInt(n.id, 36) % 1000 || 1).padStart(3, '0');
  }
  function dateOf(n) { const d = new Date(n.ts || Date.now()); return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear(); }

  /* kartın HTML-i (həm istifadəçi, həm admin önbaxışı üçün) */
  function card(n, preview) {
    const k = KINDS[n.kind] || KINDS.info;
    return `<article class="mn" data-kind="${n.kind in KINDS ? n.kind : 'info'}" role="alertdialog" aria-modal="${preview ? 'false' : 'true'}" aria-labelledby="mn-h">
      <div class="mn-flags" aria-hidden="true">${'<i></i>'.repeat(14)}</div>
      <header class="mn-head">${ROSE}<div><span class="mn-eye">SeamanOG · Dənizçilərə bildiriş</span><h2 id="mn-h">NOTICE TO MARINERS</h2></div></header>
      <div class="mn-meta"><span class="mn-no">${esc(numOf(n))}</span><span>${esc(dateOf(n))}</span><span class="mn-kind">${k.label}</span></div>
      <div class="mn-body">${n.title ? `<h3 class="mn-title">${esc(n.title)}</h3>` : ''}<div class="mn-text">${esc(n.text || '')}</div></div>
      <footer class="mn-foot"><button type="button" class="btn pri mn-ok"${preview ? ' tabindex="-1"' : ''}><span class="mn-lbl"><span class="mn-l1">Təsdiq edirəm</span><span class="mn-l2" aria-hidden="true">Təsdiqləndi</span></span>${CHECK}</button><span class="mn-hint">Oxudum və məlumatlandım</span></footer>
    </article>`;
  }

  let box = null, boxId = '', busy = false, guard = null, held = [];
  const cfg = window.APP_CONFIG || {};
  const hold = el => { if (el !== box && el.nodeType === 1 && !el.inert) { el.inert = true; held.push(el); } };
  const keys = e => {
    e.stopImmediatePropagation();
    const ok = box.querySelector('.mn-ok');
    if (e.key === 'Tab') { e.preventDefault(); ok.focus(); }
  };
  function close() {
    if (!box) return;
    guard.disconnect(); window.removeEventListener('keydown', keys, true);
    held.forEach(el => { el.inert = false; }); held = [];
    box.remove(); box = null; boxId = ''; document.body.classList.remove('mn-lock');
  }
  /* cihaz üzrə təsdiq serverdə də qeyd olunur (admin sayı görür) */
  function record(id) {
    try {
      let v = localStorage.getItem('seamanog_vid');
      if (!v) { v = Math.random().toString(36).slice(2, 12); localStorage.setItem('seamanog_vid', v); }
      if (window.Store.remote) firebase.database().ref(`${cfg.statsPath || 'exam_stats'}/ack/${id}/${v.replace(/[.#$\[\]\/]/g, '')}`).set(firebase.database.ServerValue.TIMESTAMP).catch(() => {});
    } catch (e) {}
  }
  function show(n) {
    const SFX = window.SFX || { play() {} };
    box = document.createElement('div'); boxId = n.id;
    box.id = 'mariners'; box.innerHTML = card(n, false);
    const host = box, ok = host.querySelector('.mn-ok'), mn = host.querySelector('.mn');
    document.body.appendChild(host); document.body.classList.add('mn-lock');
    [...document.body.children].forEach(hold);
    guard = new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(hold))); guard.observe(document.body, { childList: true });
    window.addEventListener('keydown', keys, true);
    requestAnimationFrame(() => host.classList.add('in'));
    setTimeout(() => SFX.play('open'), 120);
    setTimeout(() => { if (!ok.disabled) ok.focus({ preventScroll: true }); }, 500);
    ok.addEventListener('click', () => {
      if (busy) return; busy = true; ok.disabled = true;
      mn.classList.add('confirmed', 'stamping');
      mn.insertAdjacentHTML('beforeend', `<div class="stp" aria-hidden="true"><div class="stp-ink"><small>SEAMANOG</small><b>TƏSDİQ EDİLDİ</b><small>${esc(dateOf({ ts: Date.now() }))}</small></div><svg class="stp-tool" viewBox="0 0 120 130"><ellipse cx="60" cy="22" rx="24" ry="20" fill="#8a4b25"/><path d="M50 38h20l6 48H44z" fill="#6d3719"/><rect x="14" y="84" width="92" height="24" rx="7" fill="#3b4652"/><rect x="18" y="108" width="84" height="10" rx="3" fill="#a3202a"/></svg></div>`);
      setTimeout(() => { SFX.play('correct'); if (navigator.vibrate) navigator.vibrate(45); }, 620);
      setTimeout(() => host.classList.add('out'), 2100);
      setTimeout(() => { setAck(n.id); record(n.id); busy = false; close(); check(); }, 2550);
    });
  }
  function check() {
    const Store = window.Store;
    if (busy || !Store || Store.loading || (window.Admin && window.Admin.isOpen())) return;
    const n = Store.notice;
    if (!n || n.id === getAck()) return close();
    if (boxId === n.id) return;
    close(); show(n);
  }
  /* açılışda və sonradan real vaxtda */
  function init(Store) { Store.subscribe(check); Store.ready.then(check); }
  window.Notice = { KINDS, card, init, check, getAck, numOf, dateOf };
})();
