/* Zákaznický účet: přihlášení (kód z e-mailu, volitelně heslo) a platnost přihlášení. Používá ho stránka Můj účet i nákup. */
window.HPacc = (function () {
  var C = window.HP, K = 'hp-acc', busy;
  var rd = function () { try { return JSON.parse(localStorage.getItem(K)); } catch (e) { return null; } };
  var wr = function (s) { try { s ? localStorage.setItem(K, JSON.stringify(s)) : localStorage.removeItem(K); } catch (e) {} };
  function auth(path, body, tk, method) {
    return fetch(C.url + '/auth/v1/' + path, { method: method || 'POST', headers: Object.assign({ apikey: C.key, 'Content-Type': 'application/json' }, tk ? { Authorization: 'Bearer ' + tk } : {}), body: JSON.stringify(body || {}) })
      .then(function (r) { return r.text().then(function (t) { var j = {}; try { j = JSON.parse(t); } catch (e) {} if (!r.ok) { j.status = r.status; throw j; } return j; }); });
  }
  var keep = function (j) { wr({ a: j.access_token, r: j.refresh_token, x: Date.now() + (j.expires_in || 3600) * 1000, e: j.user && j.user.email }); return j; };
  function token() {   // platný token, nebo null
    var s = rd(); if (!s) return Promise.resolve(null);
    if (s.x - Date.now() > 60000) return Promise.resolve(s.a);
    busy = busy || auth('token?grant_type=refresh_token', { refresh_token: s.r }).then(function (j) { busy = null; keep(j); return j.access_token; }, function (e) { busy = null; if (e.status) wr(null); return null; });
    return busy;
  }
  function call(action, d) {
    return (action === 'code' ? Promise.resolve(null) : token()).then(function (t) {
      if (action !== 'code' && !t) throw { error: 'auth' };
      return window.HPapi.post('account', Object.assign({ action: action }, d), t); });
  }
  return { token: token, call: call, email: function () { var s = rd(); return s && s.e; },
    code: function (e, w) { return call('code', { email: e, website: w || '' }); },
    verify: function (e, c) { return auth('verify', { type: 'email', email: e, token: c }).then(keep); },
    login: function (e, p) { return auth('token?grant_type=password', { email: e, password: p }).then(keep); },
    setPw: function (p) { return token().then(function (t) { return auth('user', { password: p }, t, 'PUT'); }); },
    out: function () { return token().then(function (t) { wr(null); if (t) return auth('logout?scope=local', {}, t).catch(function () {}); }); } };
})();
