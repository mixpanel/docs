// TrustArc cookie consent. Auto-loaded on every page via Mintlify's
// custom .js file convention. On each execution:
//   1. Adds the three TrustArc head scripts (sync, sync, async) if absent.
//   2. Ensures <div id="consent-banner"></div> exists in the body so the
//      notice script can mount the banner.
//   3. Appends a "Cookie Preferences" link to the footer that opens the
//      TrustArc preferences modal.
//   4. Writes the TrustArc consent decision to the localStorage key that
//      docs.json integrations.cookies points at, and keeps it in sync when
//      the visitor changes their preferences.
// Each step is idempotent so SPA route changes don't duplicate DOM nodes.
// Wrapped in an IIFE with var so top-level lexical bindings don't
// collide across re-injected classic <script> tags.
(function () {
  if (typeof window === "undefined") return;

  var TRUSTARC_CM_ID = "9iv2en";
  var TRUSTARC_AUTOBLOCK_CORE_SRC =
    "https://consent.trustarc.com/v2/autoblockasset/core.min.js?cmId=" + TRUSTARC_CM_ID;
  var TRUSTARC_AUTOBLOCK_SRC =
    "https://consent.trustarc.com/v2/autoblock?cmId=" + TRUSTARC_CM_ID;
  var TRUSTARC_NOTICE_SRC =
    "https://consent.trustarc.com/v2/notice/" + TRUSTARC_CM_ID + "?pcookie";

  var CONSENT_BANNER_ID = "consent-banner";
  var COOKIE_PREF_LINK_CLASS = "mxp-cookie-preferences-link";

  // Mintlify loads its analytics integrations (Mixpanel, GTM) and its own
  // telemetry only when this key holds ANALYTICS_CONSENT_GRANTED at page
  // load. Keep in sync with docs.json integrations.cookies.
  var ANALYTICS_CONSENT_STORAGE_KEY = "mxp_analytics_consent";
  var ANALYTICS_CONSENT_GRANTED = "granted";
  var ANALYTICS_CONSENT_DENIED = "denied";

  // TrustArc getGDPRConsentDecision categories: 0 = no explicit choice yet,
  // 1 = required, 2 = functional, 3 = advertising. The TrustArc consent-mode
  // tag in GTM maps analytics_storage to category 2 and grants it when the
  // visitor has made no choice under implied-consent behavior; docs analytics
  // follow the same rule. Any other behavior without a choice is a decline.
  var TRUSTARC_NO_EXPLICIT_CHOICE_CATEGORY = 0;
  var TRUSTARC_ANALYTICS_CATEGORY = 2;
  var TRUSTARC_IMPLIED_CONSENT_BEHAVIOR = "implied";
  var TRUSTARC_BEHAVIOR_COOKIE_NAME = "notice_behavior";
  var TRUSTARC_API_POLL_INTERVAL_MS = 200;
  var TRUSTARC_API_POLL_TIMEOUT_MS = 15000;
  // TrustArc posts its preference messages before it finishes writing the
  // new decision, so read it again shortly after each message.
  var TRUSTARC_DECISION_SETTLE_DELAY_MS = 1000; // Same project and events as docs.json integrations.mixpanel, for the page
  // view sent when consent arrives after Mintlify skipped analytics.
  var MIXPANEL_PROJECT_TOKEN = "metrics-1";
  var MIXPANEL_API_HOST = "https://api.mixpanel.com";
  var MIXPANEL_MODULE_SRC = "https://cdn.mxpnl.com/libs/mixpanel-js/dist/mixpanel.module.js";
  var MIXPANEL_INSTANCE_NAME = "docs_consent_pageview";
  var MIXPANEL_COOKIE_NAME = "mp_" + MIXPANEL_PROJECT_TOKEN + "_mixpanel";
  var MINTLIFY_PAGE_VIEW_EVENTS = ["pageview", "docs.content.view"];
  // Mintlify loads GTM (docs.json integrations.gtm) only when analytics are on.
  var MINTLIFY_GTM_SCRIPT_SELECTOR = 'script[src*="googletagmanager.com/gtm.js?id=GTM-MRDR9SP"]';
  // Same container as docs.json integrations.gtm, loaded by this script when
  // consent arrives after Mintlify skipped it (see loadGoogleTagManager).
  var GTM_SCRIPT_SRC = "https://www.googletagmanager.com/gtm.js?id=GTM-MRDR9SP";

  addScriptOnce(TRUSTARC_AUTOBLOCK_CORE_SRC);
  addScriptOnce(TRUSTARC_AUTOBLOCK_SRC);
  addScriptOnce(TRUSTARC_NOTICE_SRC, { async: true, type: "text/javascript" });

  whenBodyReady(function () {
    ensureConsentBanner();
    ensureCookiePreferencesLink();
  });

  // This script re-runs on SPA navigation; the first run sees the key as
  // Mintlify did when it decided whether to load analytics.
  if (window.__mxpConsentAtPageLoad === undefined) {
    window.__mxpConsentAtPageLoad = readStoredConsent();
  }
  syncConsentWhenTrustArcReady();
  listenForTrustArcPreferenceChanges();

  function addScriptOnce(src, attrs) {
    if (document.querySelector('script[src="' + src + '"]')) return;
    var script = document.createElement("script");
    script.src = src;
    if (attrs) {
      for (var key in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, key)) {
          script[key] = attrs[key];
        }
      }
    }
    document.head.appendChild(script);
  }

  function whenBodyReady(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn, { once: true });
    } else {
      fn();
    }
  }

  function ensureConsentBanner() {
    if (document.getElementById(CONSENT_BANNER_ID)) return;
    var div = document.createElement("div");
    div.id = CONSENT_BANNER_ID;
    document.body.appendChild(div);
  }

  function ensureCookiePreferencesLink() {
    injectCookiePreferencesLink();
    // Keep a persistent observer so the link is re-injected if Mintlify
    // re-renders the footer on SPA navigation. Disconnect any observer
    // from a prior execution of this script so we don't accumulate.
    if (window.__mxpTrustArcFooterObserver) {
      window.__mxpTrustArcFooterObserver.disconnect();
    }
    var observer = new MutationObserver(injectCookiePreferencesLink);
    observer.observe(document.body, { childList: true, subtree: true });
    window.__mxpTrustArcFooterObserver = observer;
  }

  function injectCookiePreferencesLink() {
    if (document.querySelector("." + COOKIE_PREF_LINK_CLASS)) return true;
    var footer = document.querySelector("footer");
    if (!footer) return false;
    var link = document.createElement("a");
    link.className = COOKIE_PREF_LINK_CLASS;
    link.href = "#";
    link.textContent = "Your Privacy Rights";
    link.addEventListener("click", function (event) {
      event.preventDefault();
      if (
        window.truste &&
        window.truste.eu &&
        typeof window.truste.eu.clickListener === "function"
      ) {
        window.truste.eu.clickListener();
      } else {
        console.warn("[trustarc] Preferences manager not loaded — check that the current origin is on the cmId allowlist.");
      }
    });
    footer.appendChild(link);
    return true;
  }

  function syncConsentWhenTrustArcReady() {
    if (window.__mxpTrustArcConsentPoll) {
      clearInterval(window.__mxpTrustArcConsentPoll);
      window.__mxpTrustArcConsentPoll = null;
    }
    if (syncConsent()) return;
    // If TrustArc never loads (preview domains outside the cmId allowlist,
    // blocked scripts), the key is left as is and analytics stay off.
    var pollStartedAt = Date.now();
    var poll = setInterval(function () {
      var timedOut = Date.now() - pollStartedAt > TRUSTARC_API_POLL_TIMEOUT_MS;
      if (syncConsent() || timedOut) {
        clearInterval(poll);
        if (window.__mxpTrustArcConsentPoll === poll) {
          window.__mxpTrustArcConsentPoll = null;
        }
      }
    }, TRUSTARC_API_POLL_INTERVAL_MS);
    window.__mxpTrustArcConsentPoll = poll;
  }

  // Returns false while the TrustArc consent API is not available yet.
  function syncConsent() {
    var decision = readTrustArcConsentDecision();
    if (!decision) return false;
    var consented = isAnalyticsConsented(decision.consentDecision);
    writeStoredConsent(consented ? ANALYTICS_CONSENT_GRANTED : ANALYTICS_CONSENT_DENIED);
    if (consented) {
      // Mintlify re-reads the key on SPA navigation, so analytics may start
      // later in this page load.
      window.__mxpConsentGrantedThisPage = true;
      sendPageViewIfMintlifySkippedAnalytics();
      return true;
    }
    removeMixpanelCookie();
    reloadIfAnalyticsMayBeRunning();
    return true;
  }
  // Mintlify loads analytics but never unloads them, so a page that had
  // consent at any point reloads after a decline. The reload only happens
  // once the stored key reads denied, so the next load can't loop.
  function reloadIfAnalyticsMayBeRunning() {
    var hadConsent =
      window.__mxpConsentAtPageLoad === ANALYTICS_CONSENT_GRANTED ||
      window.__mxpConsentGrantedThisPage;
    if (!hadConsent || window.__mxpConsentReloading) return;
    if (readStoredConsent() !== ANALYTICS_CONSENT_DENIED) return;
    window.__mxpConsentReloading = true;
    window.location.reload();
  }

  function readStoredConsent() {
    try {
      return window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY);
    } catch (error) {
      return null;
    }
  }

  function writeStoredConsent(value) {
    try {
      window.localStorage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, value);
    } catch (error) {
      // localStorage unavailable: Mintlify keeps analytics off.
    }
  }

  function readTrustArcConsentDecision() {
    var consentManagerApi = window.truste && window.truste.cma;
    if (!consentManagerApi || typeof consentManagerApi.callApi !== "function") {
      return null;
    }
    try {
      var decision = consentManagerApi.callApi(
        "getGDPRConsentDecision",
        window.location.hostname
      );
      if (decision && Array.isArray(decision.consentDecision)) return decision;
    } catch (error) {
      // TrustArc not fully initialized yet; the caller polls again.
    }
    return null;
  }

  function isAnalyticsConsented(consentedCategories) {
    var categories = consentedCategories.map(Number);
    if (categories.indexOf(TRUSTARC_ANALYTICS_CATEGORY) !== -1) return true;
    return (
      categories.indexOf(TRUSTARC_NO_EXPLICIT_CHOICE_CATEGORY) !== -1 &&
      readTrustArcBehavior() === TRUSTARC_IMPLIED_CONSENT_BEHAVIOR
    );
  }

  // TrustArc's consent behavior for the visitor's region, e.g. "implied" or
  // "expressed". The notice_behavior cookie stores it as "implied|eu".
  function readTrustArcBehavior() {
    var bindMap = window.truste && window.truste.eu && window.truste.eu.bindMap;
    var behavior = bindMap && bindMap.behavior;
    if (!behavior) behavior = readCookie(TRUSTARC_BEHAVIOR_COOKIE_NAME);
    return behavior ? String(behavior).split(/[|,]/)[0] : undefined;
  }

  function readCookie(name) {
    var prefix = name + "=";
    var cookies = document.cookie.split("; ");
    for (var index = 0; index < cookies.length; index++) {
      if (cookies[index].indexOf(prefix) === 0) {
        return decodeURIComponent(cookies[index].slice(prefix.length));
      }
    }
    return undefined;
  }

  // Mintlify reads the consent key once, before TrustArc has answered, so on
  // a visitor's first page load (or the load on which they accept) it skips
  // analytics. Send that page's view so it is not lost; the Mixpanel cookie
  // this sets carries the same distinct_id into Mintlify's instance on the
  // next page load.
  function sendPageViewIfMintlifySkippedAnalytics() {
    if (window.__mxpConsentPageViewSent) return;
    if (window.__mxpConsentAtPageLoad === ANALYTICS_CONSENT_GRANTED) return;
    if (document.querySelector(MINTLIFY_GTM_SCRIPT_SELECTOR)) return;
    window.__mxpConsentPageViewSent = true;
    loadGoogleTagManager();
    var path = window.location.pathname;
    import(MIXPANEL_MODULE_SRC)
      .catch(function (error) {
        // Let a later consent check retry the page view after a failed download.
        window.__mxpConsentPageViewSent = false;
        throw error;
      })
      .then(function (module) {
        // The visitor may have declined while the module downloaded.
        if (!hasCurrentAnalyticsConsent()) return;
        var mixpanel = module.default;
        var instance =
          mixpanel[MIXPANEL_INSTANCE_NAME] ||
          mixpanel.init(
            MIXPANEL_PROJECT_TOKEN, {
              api_host: MIXPANEL_API_HOST,
              secure_cookie: true,
              track_pageview: false,
              autocapture: false,
              record_sessions_percent: 0,
            },
            MIXPANEL_INSTANCE_NAME
          );
        MINTLIFY_PAGE_VIEW_EVENTS.forEach(function (eventName) {
          instance.track(eventName, {
            path: path
          });
        });
      })
      .catch(function (error) {
        console.warn("[trustarc] failed to send the consented page view", error);
      });
  }

  // Mintlify skips its GTM integration when the consent key is unset at page
  // load, so load the same container here once consent is granted. The
  // selector and the flag keep it from running twice.
  function loadGoogleTagManager() {
    if (window.__mxpConsentGtmLoaded) return;
    if (document.querySelector(MINTLIFY_GTM_SCRIPT_SELECTOR)) return;
    window.__mxpConsentGtmLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
    var script = document.createElement("script");
    script.async = true;
    script.src = GTM_SCRIPT_SRC;
    document.head.appendChild(script);
  }

  // Reads the live TrustArc decision, so work that finishes later can tell
  // whether consent is still in place. Fails closed when TrustArc can't answer.
  function hasCurrentAnalyticsConsent() {
    if (window.__mxpConsentReloading) return false;
    var decision = readTrustArcConsentDecision();
    return Boolean(decision) && isAnalyticsConsented(decision.consentDecision);
  }

  // Clears the cookie Mixpanel set before the visitor declined. With the
  // default cross_subdomain_cookie it lives on the parent domain.
  function removeMixpanelCookie() {
    if (document.cookie.indexOf(MIXPANEL_COOKIE_NAME + "=") === -1) return;
    var expired = MIXPANEL_COOKIE_NAME + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    var hostnameParts = window.location.hostname.split(".");
    document.cookie = expired;
    for (var index = 0; index < hostnameParts.length - 1; index++) {
      document.cookie = expired + "; domain=." + hostnameParts.slice(index).join(".");
    }
  }

  function listenForTrustArcPreferenceChanges() {
    if (window.__mxpTrustArcConsentListener) return;
    window.__mxpTrustArcConsentListener = function (event) {
      if (!isTrustedMessageOrigin(event.origin)) return;
      if (!isTrustArcPreferenceMessage(event.data)) return;
      syncConsentWhenTrustArcReady();
      setTimeout(syncConsent, TRUSTARC_DECISION_SETTLE_DELAY_MS);
    };
    window.addEventListener("message", window.__mxpTrustArcConsentListener);
  }

  // TrustArc posts from its own domains; the page itself may post too.
  function isTrustedMessageOrigin(origin) {
    if (origin === window.location.origin) return true;
    var url;
    try {
      url = new URL(origin);
    } catch (error) {
      return false;
    }
    return (
      url.protocol === "https:" &&
      (url.hostname === "trustarc.com" || /\.trustarc\.com$/.test(url.hostname))
    );
  }

  function isTrustArcPreferenceMessage(data) {
    var message = data;
    if (typeof message === "string") {
      try {
        message = JSON.parse(message);
      } catch (error) {
        return false;
      }
    }
    if (!message || typeof message !== "object") return false;
    var isPreferenceManagerSubmit =
      message.source === "preference_manager" &&
      message.message === "submit_preferences";
    return isPreferenceManagerSubmit || Boolean(message.PrivacyManagerAPI);
  }
})();
