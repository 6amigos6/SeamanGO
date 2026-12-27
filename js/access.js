/* Firebase checks the same UID allow-list in the database rules. */
(() => {
  'use strict';
  let pending = false;
  async function request(open) {
    if (pending) return;
    if (!Store.remote) {
      if (location.protocol === 'file:' || !window.APP_CONFIG?.firebase?.databaseURL) return open();
      return window.AppToast('Serverlə bağlantı yoxdur. Səhifəni yeniləyin.');
    }
    if (!window.firebase?.auth || !firebase.apps.length) return window.AppToast('Giriş xidməti əlçatan deyil.');
    pending = true;
    const dialog = document.createElement('dialog');
    dialog.className = 'login';
    dialog.setAttribute('aria-labelledby','access-title');
    dialog.innerHTML = `<form>
      <div><span class="overline">SeamanOG</span><button class="dismiss" type="button" aria-label="Bağla">×</button></div>
      <h2 id="access-title">İdarəetmə paneli</h2>
      <label>E-poçt<input required type="email" autocomplete="username" name="email" autofocus></label>
      <label>Şifrə<input required type="password" autocomplete="current-password" name="password"></label>
      <p role="alert"></p><button class="btn pri" type="submit">Daxil ol</button></form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const submit = form.querySelector('[type=submit]');
    const auth = firebase.auth();
    let busy = false;
    dialog.onclose = () => { dialog.remove(); if (!busy) pending = false; };
    dialog.querySelector('.dismiss').onclick = () => dialog.close();
    form.onsubmit = async e => {
      e.preventDefault();
      if (busy) return;
      busy = submit.disabled = true;
      submit.textContent = 'Yoxlanılır…';
      const msg = form.querySelector('[role=alert]');
      msg.textContent = '';
      try {
        await auth.setPersistence(firebase.auth.Auth.Persistence.NONE);
        if (!dialog.open) return;
        const {user} = await auth.signInWithEmailAndPassword(form.elements.email.value.trim(), form.elements.password.value);
        const permission = await firebase.database().ref('admins/' + user.uid).once('value');
        if (!dialog.open || permission.val() !== true) throw new Error('denied');
        dialog.close();
        open();
      } catch (err) {
        await auth.signOut().catch(() => {});
        msg.textContent = err.code === 'auth/network-request-failed' ? 'Bağlantını yoxlayıb yenidən cəhd edin.' : 'Giriş alınmadı. Hesabı və admin icazəsini yoxlayın.';
      } finally {
        form.elements.password.value = '';
        busy = submit.disabled = false;
        submit.textContent = 'Daxil ol';
        if (!dialog.open) pending = false;
      }
    };
    dialog.showModal();
  }
  window.AdminAccess = {request};
})();
