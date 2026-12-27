/* Device preferences are independent of the administrator's audio configuration. */
(() => {
  'use strict';
  const root = document.documentElement;
  const dialog = document.getElementById('settings');
  const key = 'seamanog_view_v22';
  const mute = dialog.querySelector('#muted');
  const still = dialog.querySelector('#still');
  function apply(view) {
    root.dataset.size = ['normal', 'large', 'xl'].includes(view?.size) ? view.size : 'normal';
    root.dataset.motion = view?.reduce === true ? 'reduce' : 'auto';
    refresh();
  }
  function refresh() {
    dialog.querySelectorAll('[data-theme-id]').forEach(b => b.setAttribute('aria-pressed', b.dataset.themeId === Theme.get()));
    dialog.querySelectorAll('[data-size]').forEach(b => b.setAttribute('aria-pressed', b.dataset.size === root.dataset.size));
    mute.checked = !SFX.enabled;
    still.checked = root.dataset.motion === 'reduce';
  }
  function save(size) {
    const view = { size, reduce: still.checked };
    apply(view);
    try { localStorage.setItem(key, JSON.stringify(view)); }
    catch { dialog.querySelector('.autosave').textContent = 'Seçimlər yalnız bu pəncərədə tətbiq olunur.'; }
  }
  try { apply(JSON.parse(localStorage.getItem(key))); } catch { apply({}); }
  Theme.onChange(refresh);
  document.getElementById('preferences').onclick = () => {
    refresh();
    dialog.showModal();
  };
  dialog.onclick = e => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-close')) dialog.close();
    if (b.dataset.themeId) Theme.set(b.dataset.themeId);
    if (b.dataset.size) save(b.dataset.size);
    if (b.id === 'restoreView') {
      still.checked = false;
      save('normal');
      Theme.set('blue');
      SFX.setEnabled(true);
      refresh();
    }
  };
  still.onchange = () => save(root.dataset.size);
  mute.onchange = () => SFX.setEnabled(!mute.checked);
})();
