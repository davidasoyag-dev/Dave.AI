// Bot protection for sign-up, sign-in, password reset and resend (F-20261013-40).
// Uses Cloudflare Turnstile through Supabase Auth's built-in CAPTCHA check.
//
// OFF while SITE_KEY is ''. Then every call below adds nothing and sign-in works exactly as before.
// To turn it on, in this order (otherwise sign-in breaks for everyone):
//   1. Create a Turnstile widget for daveai.law in Cloudflare and paste its PUBLIC site key below.
//   2. Ship this file.
//   3. Only then: Supabase > Authentication > Bot and Abuse Protection > Enable CAPTCHA,
//      provider Turnstile, paste the SECRET key there (never here).
window.DaveCaptcha = (function () {
  var SITE_KEY = '';
  var loading = null;

  function load() {
    if (loading) return loading;
    loading = new Promise(function (resolve) {
      if (window.turnstile) return resolve(true);
      var s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true;
      s.onload = function () { resolve(!!window.turnstile); };
      s.onerror = function () { loading = null; resolve(false); };
      document.head.appendChild(s);
    });
    return loading;
  }

  // A fresh single-use token. Turnstile only shows a box if it needs the person to click.
  function token() {
    return load().then(function (ok) {
      if (!ok) return null;
      var box = document.getElementById('dave-captcha');
      if (!box) {
        box = document.createElement('div');
        box.id = 'dave-captcha';
        box.setAttribute('aria-live', 'polite');
        box.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:10000';
        document.body.appendChild(box);
      }
      return new Promise(function (resolve) {
        var id, done = false;
        function finish(t) {
          if (done) return; done = true;
          setTimeout(function () { try { window.turnstile.remove(id); } catch (e) {} }, 0);
          resolve(t || null);
        }
        try {
          id = window.turnstile.render(box, {
            sitekey: SITE_KEY,
            appearance: 'interaction-only',
            callback: finish,
            'error-callback': function () { finish(null); },
            'expired-callback': function () { finish(null); },
            'timeout-callback': function () { finish(null); }
          });
        } catch (e) { finish(null); }
        setTimeout(function () { finish(null); }, 60000);
      });
    });
  }

  // Adds captchaToken to an options object. Never throws: if the check can't run, Supabase
  // refuses the request and the page shows its usual error.
  function opts(extra) {
    var o = extra || {};
    if (!SITE_KEY) return Promise.resolve(o);
    return token().then(function (t) { if (t) o.captchaToken = t; return o; }, function () { return o; });
  }

  return { enabled: function () { return !!SITE_KEY; }, opts: opts };
})();

// Supabase's message when the check fails, in plain words
window.captchaMessage = function (err) {
  return err && /captcha/i.test(err.message || '') ? 'We could not confirm you are not a bot. Please refresh the page and try again.' : null;
};
