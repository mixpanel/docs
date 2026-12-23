// Mixpanel for docs.mixpanel.com. Auto-loaded on every page via Mintlify's
// custom .js file convention, in place of Mintlify's built-in Mixpanel
// integration. Loads the standard Mixpanel snippet as the global
// window.mixpanel, opted out by default. The TrustArc consent tag in the GTM
// container opts it in or out on each full page load, as on the mixpanel.com
// marketing pages. Wrapped in an IIFE with var so top-level lexical bindings don't
// collide across re-injected classic <script> tags
(function() {
  if (typeof window === "undefined") return;
  // Skip if this script already ran: window.mixpanel is the snippet's stub
  // (__SV) until the library loads, then the library instance (__loaded).
  if (window.mixpanel && (window.mixpanel.__SV || window.mixpanel.__loaded)) return;

  var MIXPANEL_PROJECT_TOKEN = "metrics-1";
  var MIXPANEL_CONFIG = {
    // Listed in full so a change to the SDK defaults doesn't change what docs
    // sends; capture_text_content off keeps element text out of the events.
    autocapture: {
      pageview: "url-with-path",
      click: true,
      dead_click: true,
      rage_click: true,
      input: true,
      scroll: true,
      submit: true,
      capture_text_content: false,
    },
    opt_out_tracking_by_default: true,
    opt_out_persistence_by_default: true,
    secure_cookie: true,
    record_sessions_percent: 5,
    record_heatmap_data: true,
  };
  // The standard Mixpanel JS snippet, unmodified: it defines a window.mixpanel
  // stub that queues calls and loads mixpanel-2-latest.min.js.
  // prettier-ignore
  (function(e,c){if(!c.__SV){var l,h;window.mixpanel=c;c._i=[];c.init=function(q,r,f){function t(d,a){var g=a.split(".");2==g.length&&(d=d[g[0]],a=g[1]);d[a]=function(){d.push([a].concat(Array.prototype.slice.call(arguments,0)))}}var b=c;"undefined"!==typeof f?b=c[f]=[]:f="mixpanel";b.people=b.people||[];b.toString=function(d){var a="mixpanel";"mixpanel"!==f&&(a+="."+f);d||(a+=" (stub)");return a};b.people.toString=function(){return b.toString(1)+".people (stub)"};l="disable time_event track track_pageview track_links track_forms track_with_groups add_group set_group remove_group register register_once alias unregister identify name_tag set_config reset opt_in_tracking opt_out_tracking object_to_tracking has_opted_in_tracking has_opted_out_tracking clear_opt_in_out_tracking start_batch_senders start_session_recording stop_session_recording people.set people.set_once people.unset people.increment people.append people.union people.track_charge people.clear_charges people.delete_user people.remove".split(" ");
  for(h=0;h<l.length;h++)t(b,l[h]);var n="set set_once union unset remove delete".split(" ");b.get_group=function(){function d(p){a[p]=function(){b.push([g,[p].concat(Array.prototype.slice.call(arguments,0))])}}for(var a={},g=["get_group"].concat(Array.prototype.slice.call(arguments,0)),m=0;m<n.length;m++)d(n[m]);return a};c._i.push([q,r,f])};c.__SV=1.2;var k=e.createElement("script");k.type="text/javascript";k.async=!0;k.src="undefined"!==typeof MIXPANEL_CUSTOM_LIB_URL?MIXPANEL_CUSTOM_LIB_URL:"file:"===
  e.location.protocol&&"//cdn.mxpnl.com/libs/mixpanel-2-latest.min.js".match(/^\/\//)?"https://cdn.mxpnl.com/libs/mixpanel-2-latest.min.js":"//cdn.mxpnl.com/libs/mixpanel-2-latest.min.js";e=e.getElementsByTagName("script")[0];e.parentNode.insertBefore(k,e)}})(document,window.mixpanel||[]);

  window.mixpanel.init(MIXPANEL_PROJECT_TOKEN, MIXPANEL_CONFIG);

})();
