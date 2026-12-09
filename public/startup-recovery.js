(function () {
  // Deliberately classic JavaScript: this screen must also work when the module
  // bundle cannot be parsed by an outdated Android System WebView.
  var shell = document.getElementById("zgr-startup");
  var message = document.getElementById("zgr-startup-message");
  var retry = document.getElementById("zgr-startup-retry");
  if (!shell || !message || !retry) return;
  function failed(reason) {
    if (!document.getElementById("zgr-startup")) return;
    message.textContent =
      reason === "offline"
        ? "Connexion Internet absente. Reconnectez le Wi-Fi ou les données mobiles, puis touchez Réessayer."
        : reason === "timeout"
          ? "Le chargement prend plus de temps que prévu. Vous pouvez patienter ou réessayer. Si les données mobiles fonctionnent mais pas le Wi-Fi, vérifiez l’accès Internet de ce réseau."
          : "Un fichier de l’application n’a pas pu démarrer. Vérifiez Internet puis réessayez. Ce message seul ne signifie pas que WebView doit être réinstallé.";
    retry.hidden = false;
  }
  retry.addEventListener("click", function () {
    var url = new URL(window.location.href);
    url.searchParams.set("_zgr_retry", String(Date.now()));
    window.location.replace(url.href);
  });
  window.addEventListener(
    "error",
    function (event) {
      if (!event.target || event.target === window || event.target.tagName === "SCRIPT")
        failed("file");
    },
    true,
  );
  window.addEventListener("unhandledrejection", function () {
    failed("file");
  });
  window.addEventListener("offline", function () {
    failed("offline");
  });
  window.setTimeout(function () {
    failed("timeout");
  }, 20000);
})();
