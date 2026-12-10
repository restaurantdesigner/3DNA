// View-only protection for the published concept (added by tools/export-web.mjs, not used locally).
// A browser can always keep what it shows, so this is a deterrent, not a lock: no download links,
// documents and plans stored scrambled (a direct file URL gives noise), and the usual ways to save,
// copy or print the page are switched off. Form fields keep working normally.
(function () {
  var K = [51, 68, 78, 65, 46, 69, 83, 47, 83, 66, 70, 67, 47, 50, 48, 50, 54]; // "3DNA.ES/SBFC/2026"
  window.SBP = {
    bytes: function (buf) { var a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) a[i] ^= K[i % K.length] ^ ((i * 7) & 255); return a; },
    decode: function (buf) { return new TextDecoder().decode(this.bytes(buf)); }
  };
  var root = document.documentElement; root.classList.add('sbp');
  var css = document.createElement('style');
  css.textContent =
    'html.sbp,html.sbp body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    'html.sbp input,html.sbp textarea,html.sbp select{-webkit-user-select:text;user-select:text}' +
    'html.sbp img,html.sbp video,html.sbp canvas,html.sbp svg{-webkit-user-drag:none;user-drag:none}' +
    'html.sbp [download],html.sbp #calcCsv,html.sbp .eq-total a{display:none!important}' +
    '@media print{html.sbp body{display:none!important}}';
  root.appendChild(css);
  var editable = function (t) { return t && t.closest && t.closest('input,textarea,select,[contenteditable="true"]'); };
  var block = function (e) { if (!editable(e.target)) e.preventDefault(); };
  ['contextmenu', 'dragstart', 'selectstart', 'copy', 'cut'].forEach(function (ev) { document.addEventListener(ev, block, true); });
  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (k === 'f12' || (mod && (k === 's' || k === 'p' || k === 'u')) || (mod && e.shiftKey && (k === 'i' || k === 'j' || k === 'c')) ||
        (mod && (k === 'c' || k === 'a' || k === 'x') && !editable(e.target))) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  var media = function () {
    Array.prototype.forEach.call(document.querySelectorAll('video'), function (v) { v.setAttribute('controlsList', 'nodownload noplaybackrate'); v.disablePictureInPicture = true; });
    Array.prototype.forEach.call(document.querySelectorAll('a[download]'), function (a) { a.removeAttribute('href'); });
  };
  document.addEventListener('DOMContentLoaded', function () { media(); new MutationObserver(media).observe(document.body, { childList: true, subtree: true }); });
})();
