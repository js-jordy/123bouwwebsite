/* Meta Pixel ID — leave empty until the real ID is available.
   Set window.ZZP_META_PIXEL_ID to the numeric Pixel ID before launch.
   Do not put a placeholder ID here. An empty value disables the Pixel. */
window.ZZP_META_PIXEL_ID = "";

(function () {
  var CONSENT_KEY = "zzp-marketing-consent";
  var UTM_KEY = "zzp-campaign-utm";
  var UTM_FIELDS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];
  var pixelStarted = false;
  var leadSent = false;
  var submitting = false;

  var form = document.getElementById("lead-form");
  var formPanel = document.getElementById("form-panel");
  var formError = document.getElementById("form-error");
  var consentBar = document.getElementById("consent");
  var consentPanel = document.getElementById("consent-panel");

  function consent() {
    try { return localStorage.getItem(CONSENT_KEY); }
    catch (e) { return null; }
  }

  function storeConsent(value) {
    try { localStorage.setItem(CONSENT_KEY, value); }
    catch (e) {}
  }

  function hideConsentUi() {
    if (consentBar) consentBar.hidden = true;
    if (consentPanel) consentPanel.hidden = true;
  }

  function showConsentBar() {
    if (consentPanel) consentPanel.hidden = true;
    if (consentBar) consentBar.hidden = false;
  }

  function showConsentPanel() {
    if (consentBar) consentBar.hidden = true;
    if (consentPanel) consentPanel.hidden = false;
  }

  function loadPixel() {
    if (pixelStarted) return;
    if (consent() !== "granted") return;
    var pixelId = window.ZZP_META_PIXEL_ID;
    if (!pixelId) return;
    pixelStarted = true;

    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = "2.0";
      n.queue = [];
      t = b.createElement(e);
      t.async = true;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");

    window.fbq("init", pixelId);
    window.fbq("track", "PageView");
    window.fbq("track", "ViewContent");
  }

  function fireLead() {
    if (leadSent) return;
    if (consent() !== "granted") return;
    if (!window.ZZP_META_PIXEL_ID || typeof window.fbq !== "function") return;
    leadSent = true;
    window.fbq("track", "Lead");
  }

  function applyConsent(value) {
    storeConsent(value);
    hideConsentUi();
    if (value === "granted") loadPixel();
  }

  function readUtms() {
    var params = new URLSearchParams(window.location.search);
    var stored = {};
    try { stored = JSON.parse(sessionStorage.getItem(UTM_KEY) || "{}"); }
    catch (e) { stored = {}; }
    UTM_FIELDS.forEach(function (key) {
      var value = params.get(key);
      if (value) stored[key] = value;
    });
    try { sessionStorage.setItem(UTM_KEY, JSON.stringify(stored)); }
    catch (e) {}
    if (!form) return;
    UTM_FIELDS.forEach(function (key) {
      var input = form.querySelector('[name="' + key + '"]');
      if (input) input.value = stored[key] || "";
    });
  }

  function showError(message) {
    if (!formError) return;
    formError.hidden = false;
    formError.textContent = message;
  }

  function showSuccess() {
    if (!formPanel) return;
    formPanel.innerHTML = '<div class="lp-success" role="status"><h2>Bedankt.</h2><p>We hebben je bericht ontvangen en reageren binnen 24 uur.</p></div>';
  }

  function onSubmit(event) {
    event.preventDefault();
    if (submitting || !form) return;
    if (formError) formError.hidden = true;

    var honeypot = form.querySelector('[name="bot-field"]');
    if (honeypot && honeypot.value) {
      showSuccess();
      return;
    }

    var email = form.email.value.trim();
    var phone = form.telefoon.value.trim();
    if (!email && !phone) {
      showError("Vul een e-mailadres of telefoonnummer in.");
      return;
    }

    submitting = true;
    var button = form.querySelector('[type="submit"]');
    if (button) button.disabled = true;

    var body = new URLSearchParams(new FormData(form)).toString();
    fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body
    }).then(function (response) {
      if (!response.ok) throw new Error("form failed");
      showSuccess();
      fireLead();
    }).catch(function () {
      submitting = false;
      if (button) button.disabled = false;
      showError("Het versturen is niet gelukt. Probeer het opnieuw of stuur ons een WhatsApp-bericht.");
    });
  }

  document.querySelectorAll(".lp-photo").forEach(function (img) {
    var show = function () {
      if (img.naturalWidth > 0) img.classList.add("is-ready");
    };
    img.addEventListener("load", show);
    if (img.complete) show();
  });

  readUtms();
  if (form) form.addEventListener("submit", onSubmit);

  document.getElementById("consent-accept").addEventListener("click", function () {
    applyConsent("granted");
  });
  document.getElementById("consent-reject").addEventListener("click", function () {
    applyConsent("denied");
  });
  document.getElementById("consent-panel-accept").addEventListener("click", function () {
    applyConsent("granted");
  });
  document.getElementById("consent-panel-reject").addEventListener("click", function () {
    applyConsent("denied");
  });
  document.getElementById("consent-manage").addEventListener("click", showConsentPanel);

  if (consent() === "granted") {
    hideConsentUi();
    loadPixel();
  } else if (consent() === "denied") {
    hideConsentUi();
  } else if (consentBar) {
    consentBar.hidden = false;
  }

})();
