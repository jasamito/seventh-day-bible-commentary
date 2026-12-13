// Runs in <head> before the page paints (no flash). Kept as a file (not inline) so the
// Content-Security-Policy can forbid inline scripts.
//  - applies the saved or device theme;
//  - adds class "js" so the CSS can show JavaScript-only controls (the verse picker)
//    from the first paint, without the layout jumping.
(function () {
  var root = document.documentElement;
  root.classList.add("js");
  var t = null;
  try { t = localStorage.getItem("theme"); } catch (e) {}
  var dark = t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  root.setAttribute("data-theme", dark ? "dark" : "light");
})();
