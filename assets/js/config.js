/* SKM Menu — runtime configuration.
   driver: "local"  -> demo mode, everything lives in localStorage (this build)
           "api"    -> the PHP + MySQL build, talks to /api/*.php (next milestone)
   Switching drivers changes no screen code: every screen talks to SKMStore. */
window.SKM_CONFIG = {
  driver: "local",
  apiBase: "api",
  storageKey: "skm_menu_v1",
  demo: true
};
