// Shifting Front Service Worker — Offline PWA Cache (Complete Runtime Precache)
const CACHE_NAME = "shiftingfront-v6";
const requestedDeploymentId = new URL(self.location.href).searchParams.get("dpl");
const DEPLOYMENT_ID =
  requestedDeploymentId && /^[a-zA-Z0-9_-]{1,80}$/.test(requestedDeploymentId)
    ? requestedDeploymentId
    : null;
const ACTIVE_CACHE_NAME = DEPLOYMENT_ID ? `shiftingfront-${DEPLOYMENT_ID}` : CACHE_NAME;
const RUNTIME_PRECACHE_MANIFEST = "/_next/static/offline-precache.json";

const CORE_PRECACHE = [
  "/",
  "/manifest.webmanifest",
  "/tutorial",
  "/briefing",
  "/campaign",
  "/play",
  "/campaign-complete",
  "/load",
  "/privacy",
  "/terms",
  "/favicon.ico",
  "/icon.png",
  "/apple-icon.png",
  "/icons/pwa-192.png",
  "/icons/pwa-512.png",
  "/icons/pwa-maskable-512.png",
];

const PRECACHE_URLS = [
  // Directional unit actions and articulated vehicle parts
  "/art/sprites/sleek-modular/animations/infantry-right-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/infantry-front-right-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/infantry-front-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/infantry-front-left-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/infantry-left-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/infantry-back-left-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/infantry-back-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/infantry-back-right-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/infantry-right-fire-v1.webp",
  "/art/sprites/sleek-modular/animations/infantry-front-right-fire-v1.webp",
  "/art/sprites/sleek-modular/animations/infantry-front-fire-v1.webp",
  "/art/sprites/sleek-modular/animations/infantry-front-left-fire-v1.webp",
  "/art/sprites/sleek-modular/animations/infantry-left-fire-v1.webp",
  "/art/sprites/sleek-modular/animations/infantry-back-left-fire-v1.webp",
  "/art/sprites/sleek-modular/animations/infantry-back-fire-v1.webp",
  "/art/sprites/sleek-modular/animations/infantry-back-right-fire-v1.webp",
  "/art/sprites/sleek-modular/animations/antiArmor-right-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/antiArmor-front-right-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/antiArmor-front-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/antiArmor-front-left-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/antiArmor-left-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/antiArmor-back-left-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/antiArmor-back-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/antiArmor-back-right-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/antiArmor-right-fire-v1.webp",
  "/art/sprites/sleek-modular/animations/antiArmor-front-right-fire-v1.webp",
  "/art/sprites/sleek-modular/animations/antiArmor-front-fire-v1.webp",
  "/art/sprites/sleek-modular/animations/antiArmor-front-left-fire-v1.webp",
  "/art/sprites/sleek-modular/animations/antiArmor-left-fire-v1.webp",
  "/art/sprites/sleek-modular/animations/antiArmor-back-left-fire-v1.webp",
  "/art/sprites/sleek-modular/animations/antiArmor-back-fire-v1.webp",
  "/art/sprites/sleek-modular/animations/antiArmor-back-right-fire-v1.webp",
  "/art/sprites/sleek-modular/animations/medic-right-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/medic-front-right-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/medic-front-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/medic-front-left-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/medic-left-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/medic-back-left-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/medic-back-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/medic-back-right-idle-v1.webp",
  "/art/sprites/sleek-modular/animations/medic-right-treat-v1.webp",
  "/art/sprites/sleek-modular/animations/medic-front-right-treat-v1.webp",
  "/art/sprites/sleek-modular/animations/medic-front-treat-v1.webp",
  "/art/sprites/sleek-modular/animations/medic-front-left-treat-v1.webp",
  "/art/sprites/sleek-modular/animations/medic-left-treat-v1.webp",
  "/art/sprites/sleek-modular/animations/medic-back-left-treat-v1.webp",
  "/art/sprites/sleek-modular/animations/medic-back-treat-v1.webp",
  "/art/sprites/sleek-modular/animations/medic-back-right-treat-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-right-hull-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-right-turret-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-right-barrel-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-front-right-hull-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-front-right-turret-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-front-right-barrel-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-front-hull-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-front-turret-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-front-barrel-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-front-left-hull-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-front-left-turret-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-front-left-barrel-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-left-hull-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-left-turret-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-left-barrel-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-back-left-hull-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-back-left-turret-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-back-left-barrel-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-back-hull-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-back-turret-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-back-barrel-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-back-right-hull-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-back-right-turret-v1.webp",
  "/art/sprites/sleek-modular/animations/tank-back-right-barrel-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-right-hull-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-right-turret-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-right-barrel-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-front-right-hull-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-front-right-turret-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-front-right-barrel-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-front-hull-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-front-turret-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-front-barrel-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-front-left-hull-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-front-left-turret-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-front-left-barrel-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-left-hull-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-left-turret-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-left-barrel-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-back-left-hull-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-back-left-turret-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-back-left-barrel-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-back-hull-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-back-turret-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-back-barrel-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-back-right-hull-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-back-right-turret-v1.webp",
  "/art/sprites/sleek-modular/animations/behemoth-back-right-barrel-v1.webp",
  // Core routes
  "/",
  "/manifest.webmanifest",
  "/tutorial",
  "/briefing",
  "/campaign",
  "/play",
  "/campaign-complete",
  "/load",
  "/privacy",
  "/terms",

  // App & PWA icons
  "/favicon.ico",
  "/icon.png",
  "/apple-icon.png",
  "/icons/pwa-192.png",
  "/icons/pwa-512.png",
  "/icons/pwa-maskable-512.png",

  // Biome backdrops
  "/art/biomes/ash-plains.webp",
  "/art/biomes/crystal-flats.webp",
  "/art/biomes/glass-desert.webp",
  "/art/biomes/jungle-wreckage.webp",
  "/art/biomes/rust-canyons.webp",
  "/art/biomes/salt-marshes.webp",
  "/art/biomes/tundra-grid.webp",
  "/art/biomes/volcanic-shelf.webp",

  // Main menu scene vista
  "/art/menu-command-vista.webp",

  // 3D Unit and building models
  "/art/models/anti-armor.obj",
  "/art/models/harvester.obj",
  "/art/models/infantry.obj",
  "/art/models/tank.obj",
  "/art/models/turret-head.obj",
  "/art/models/turret.obj",

  // Character portraits (Advisors)
  "/art/portraits/advisor-01.webp",
  "/art/portraits/advisor-02.webp",
  "/art/portraits/advisor-03.webp",
  "/art/portraits/advisor-04.webp",
  "/art/portraits/advisor-05.webp",
  "/art/portraits/advisor-06.webp",
  "/art/portraits/advisor-07.webp",
  "/art/portraits/advisor-08.webp",
  "/art/portraits/advisor-09.webp",
  "/art/portraits/advisor-10.webp",
  "/art/portraits/advisor-11.webp",
  "/art/portraits/advisor-12.webp",

  // Character portraits (Commanders)
  "/art/portraits/commander-01.webp",
  "/art/portraits/commander-02.webp",
  "/art/portraits/commander-03.webp",
  "/art/portraits/commander-04.webp",
  "/art/portraits/commander-05.webp",
  "/art/portraits/commander-06.webp",
  "/art/portraits/commander-07.webp",
  "/art/portraits/commander-08.webp",
  "/art/portraits/commander-09.webp",
  "/art/portraits/commander-10.webp",
  "/art/portraits/commander-11.webp",
  "/art/portraits/commander-12.webp",

  // Character portraits (Enemy Leaders)
  "/art/portraits/enemy-leader-01.webp",
  "/art/portraits/enemy-leader-02.webp",
  "/art/portraits/enemy-leader-03.webp",
  "/art/portraits/enemy-leader-04.webp",
  "/art/portraits/enemy-leader-05.webp",
  "/art/portraits/enemy-leader-06.webp",
  "/art/portraits/enemy-leader-07.webp",
  "/art/portraits/enemy-leader-08.webp",
  "/art/portraits/enemy-leader-09.webp",
  "/art/portraits/enemy-leader-10.webp",
  "/art/portraits/enemy-leader-11.webp",
  "/art/portraits/enemy-leader-12.webp",

  // Results screens
  "/art/results/defeat.webp",
  "/art/results/victory.webp",

  // Sprites (Units & Buildings)
  "/art/sprites/sleek-modular/air-support/anti-air-turret-v1.webp",
  "/art/sprites/sleek-modular/air-support/runway-v1.webp",
  "/art/sprites/sleek-modular/air-support/strike-plane-back-left-v1.webp",
  "/art/sprites/sleek-modular/air-support/strike-plane-back-right-v1.webp",
  "/art/sprites/sleek-modular/air-support/strike-plane-back-v1.webp",
  "/art/sprites/sleek-modular/air-support/strike-plane-front-left-v1.webp",
  "/art/sprites/sleek-modular/air-support/strike-plane-front-v1.webp",
  "/art/sprites/sleek-modular/air-support/strike-plane-front-right-v1.webp",
  "/art/sprites/sleek-modular/air-support/strike-plane-left-v1.webp",
  "/art/sprites/sleek-modular/air-support/strike-plane-right-v1.webp",
  "/art/sprites/sleek-modular/anti-armor-back-left-v2.webp",
  "/art/sprites/sleek-modular/anti-armor-back-right-v2.webp",
  "/art/sprites/sleek-modular/anti-armor-back-v2.webp",
  "/art/sprites/sleek-modular/anti-armor-front-left-v2.webp",
  "/art/sprites/sleek-modular/anti-armor-front-right-v2.webp",
  "/art/sprites/sleek-modular/anti-armor-front-v2.webp",
  "/art/sprites/sleek-modular/anti-armor-left-v2.webp",
  "/art/sprites/sleek-modular/anti-armor-right-v2.webp",
  "/art/sprites/sleek-modular/barracks-v2.webp",
  "/art/sprites/sleek-modular/behemoth-back-left-v1.webp",
  "/art/sprites/sleek-modular/behemoth-back-right-v1.webp",
  "/art/sprites/sleek-modular/behemoth-back-v1.webp",
  "/art/sprites/sleek-modular/behemoth-front-left-v1.webp",
  "/art/sprites/sleek-modular/behemoth-front-right-v1.webp",
  "/art/sprites/sleek-modular/behemoth-front-v1.webp",
  "/art/sprites/sleek-modular/behemoth-left-v1.webp",
  "/art/sprites/sleek-modular/behemoth-left-v2.webp",
  "/art/sprites/sleek-modular/behemoth-right-v1.webp",
  "/art/sprites/sleek-modular/behemoth-right-v2.webp",
  "/art/sprites/sleek-modular/construction-yard-v2.webp",
  "/art/sprites/sleek-modular/convoy-truck-back-left-v1.webp",
  "/art/sprites/sleek-modular/convoy-truck-back-right-v1.webp",
  "/art/sprites/sleek-modular/convoy-truck-back-v1.webp",
  "/art/sprites/sleek-modular/convoy-truck-front-left-v1.webp",
  "/art/sprites/sleek-modular/convoy-truck-front-right-v1.webp",
  "/art/sprites/sleek-modular/convoy-truck-front-v1.webp",
  "/art/sprites/sleek-modular/convoy-truck-left-v1.webp",
  "/art/sprites/sleek-modular/convoy-truck-right-v1.webp",
  "/art/sprites/sleek-modular/mobile-hq/right.webp",
  "/art/sprites/sleek-modular/mobile-hq/front-right.webp",
  "/art/sprites/sleek-modular/mobile-hq/front.webp",
  "/art/sprites/sleek-modular/mobile-hq/front-left.webp",
  "/art/sprites/sleek-modular/mobile-hq/left.webp",
  "/art/sprites/sleek-modular/mobile-hq/back-left.webp",
  "/art/sprites/sleek-modular/mobile-hq/back.webp",
  "/art/sprites/sleek-modular/mobile-hq/back-right.webp",
  "/art/sprites/sleek-modular/factory-v2.webp",
  "/art/sprites/sleek-modular/harvester-back-left-v1.webp",
  "/art/sprites/sleek-modular/harvester-back-right-v1.webp",
  "/art/sprites/sleek-modular/harvester-back.webp",
  "/art/sprites/sleek-modular/harvester-front-left-v1.webp",
  "/art/sprites/sleek-modular/harvester-front-right-v1.webp",
  "/art/sprites/sleek-modular/harvester-front.webp",
  "/art/sprites/sleek-modular/harvester-left-v2.webp",
  "/art/sprites/sleek-modular/harvester-right-v2.webp",
  "/art/sprites/sleek-modular/infantry-back-left-v1.webp",
  "/art/sprites/sleek-modular/infantry-back-right-v1.webp",
  "/art/sprites/sleek-modular/infantry-back-v1.webp",
  "/art/sprites/sleek-modular/infantry-front-left-v1.webp",
  "/art/sprites/sleek-modular/infantry-front-right-v1.webp",
  "/art/sprites/sleek-modular/infantry-front-v1.webp",
  "/art/sprites/sleek-modular/infantry-left-v1.webp",
  "/art/sprites/sleek-modular/infantry-right-v1.webp",
  "/art/sprites/sleek-modular/medic-back-left-v1.webp",
  "/art/sprites/sleek-modular/medic-back-right-v1.webp",
  "/art/sprites/sleek-modular/medic-back-v1.webp",
  "/art/sprites/sleek-modular/medic-front-left-v1.webp",
  "/art/sprites/sleek-modular/medic-front-right-v1.webp",
  "/art/sprites/sleek-modular/medic-front-v1.webp",
  "/art/sprites/sleek-modular/medic-left-v1.webp",
  "/art/sprites/sleek-modular/medic-right-v1.webp",
  "/art/sprites/sleek-modular/objective-v2.webp",
  "/art/sprites/sleek-modular/power-v2.webp",
  "/art/sprites/sleek-modular/radar-v1.webp",
  "/art/sprites/sleek-modular/refinery-v2.webp",
  "/art/sprites/sleek-modular/repair-truck-back-left-v1.webp",
  "/art/sprites/sleek-modular/repair-truck-back-right-v1.webp",
  "/art/sprites/sleek-modular/repair-truck-back-v1.webp",
  "/art/sprites/sleek-modular/repair-truck-front-left-v1.webp",
  "/art/sprites/sleek-modular/repair-truck-front-right-v1.webp",
  "/art/sprites/sleek-modular/repair-truck-front-v1.webp",
  "/art/sprites/sleek-modular/repair-truck-left-v1.webp",
  "/art/sprites/sleek-modular/repair-truck-right-v1.webp",
  "/art/sprites/sleek-modular/scout-back-left-v1.webp",
  "/art/sprites/sleek-modular/scout-back-left-v2.webp",
  "/art/sprites/sleek-modular/scout-back-right-v1.webp",
  "/art/sprites/sleek-modular/scout-back-right-v2.webp",
  "/art/sprites/sleek-modular/scout-back-v1.webp",
  "/art/sprites/sleek-modular/scout-back-v2.webp",
  "/art/sprites/sleek-modular/scout-front-left-v1.webp",
  "/art/sprites/sleek-modular/scout-front-left-v2.webp",
  "/art/sprites/sleek-modular/scout-front-right-v1.webp",
  "/art/sprites/sleek-modular/scout-front-right-v2.webp",
  "/art/sprites/sleek-modular/scout-front-v1.webp",
  "/art/sprites/sleek-modular/scout-front-v2.webp",
  "/art/sprites/sleek-modular/scout-left-v1.webp",
  "/art/sprites/sleek-modular/scout-left-v2.webp",
  "/art/sprites/sleek-modular/scout-right-v1.webp",
  "/art/sprites/sleek-modular/scout-right-v2.webp",
  "/art/sprites/sleek-modular/tank-back-left-v1.webp",
  "/art/sprites/sleek-modular/tank-back-right-v1.webp",
  "/art/sprites/sleek-modular/tank-back.webp",
  "/art/sprites/sleek-modular/tank-front-left-v1.webp",
  "/art/sprites/sleek-modular/tank-front-right-v1.webp",
  "/art/sprites/sleek-modular/tank-front.webp",
  "/art/sprites/sleek-modular/tank-left.webp",
  "/art/sprites/sleek-modular/tank-right.webp",
  "/art/sprites/sleek-modular/turret-v2.webp",

  // Walk cycle sprites
  "/art/sprites/sleek-modular/walk-cycle/anti-armor-back-left-walk-v2.webp",
  "/art/sprites/sleek-modular/walk-cycle/anti-armor-back-right-walk-v2.webp",
  "/art/sprites/sleek-modular/walk-cycle/anti-armor-back-walk-v2.webp",
  "/art/sprites/sleek-modular/walk-cycle/anti-armor-front-left-walk-v2.webp",
  "/art/sprites/sleek-modular/walk-cycle/anti-armor-front-right-walk-v2.webp",
  "/art/sprites/sleek-modular/walk-cycle/anti-armor-front-walk-v2.webp",
  "/art/sprites/sleek-modular/walk-cycle/anti-armor-left-walk-v2.webp",
  "/art/sprites/sleek-modular/walk-cycle/anti-armor-right-walk-v2.webp",
  "/art/sprites/sleek-modular/walk-cycle/infantry-back-left-walk-v1.webp",
  "/art/sprites/sleek-modular/walk-cycle/infantry-back-right-walk-v1.webp",
  "/art/sprites/sleek-modular/walk-cycle/infantry-back-walk-v1.webp",
  "/art/sprites/sleek-modular/walk-cycle/infantry-front-left-walk-v1.webp",
  "/art/sprites/sleek-modular/walk-cycle/infantry-front-right-walk-v1.webp",
  "/art/sprites/sleek-modular/walk-cycle/infantry-front-walk-v1.webp",
  "/art/sprites/sleek-modular/walk-cycle/infantry-left-walk-v1.webp",
  "/art/sprites/sleek-modular/walk-cycle/infantry-right-walk-v1.webp",
  "/art/sprites/sleek-modular/walk-cycle/medic-back-left-walk-v1.webp",
  "/art/sprites/sleek-modular/walk-cycle/medic-back-right-walk-v1.webp",
  "/art/sprites/sleek-modular/walk-cycle/medic-back-walk-v1.webp",
  "/art/sprites/sleek-modular/walk-cycle/medic-front-left-walk-v1.webp",
  "/art/sprites/sleek-modular/walk-cycle/medic-front-right-walk-v1.webp",
  "/art/sprites/sleek-modular/walk-cycle/medic-front-walk-v1.webp",
  "/art/sprites/sleek-modular/walk-cycle/medic-left-walk-v1.webp",
  "/art/sprites/sleek-modular/walk-cycle/medic-right-walk-v1.webp",

  // Terrain materials & plates
  "/art/terrain/armored-v1.webp",
  "/art/terrain/expeditionary-v1.webp",
  "/art/terrain/modular-v1.webp",

  // UI textures
  "/art/textures/brushed-gunmetal.webp",
  "/art/textures/crt-glass.webp",
  "/art/textures/worn-panel.webp",
];

async function precacheUrl(cache, url, { required, discover }) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      if (required) throw new Error(`Failed to precache ${url}: ${response.status}`);
      return;
    }
    await cache.put(url, response.clone());
    if (!discover) return;

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) return;

    const html = await response.text();
    const subResourceMatches = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)];
    const subResources = [...new Set(subResourceMatches.map((match) => match[1]))];
    await Promise.allSettled(
      subResources.map(async (subUrl) => {
        try {
          const subRes = await fetch(subUrl);
          if (subRes.ok) await cache.put(subUrl, subRes);
        } catch {
          // Ignore individual subresource fetch failure
        }
      }),
    );
  } catch (error) {
    if (required) throw error;
  }
}

async function precacheRuntime(cache) {
  // The build manifest includes dynamic imports, CSS, fonts, and worker bundles.
  // Fetch it fresh so a new installation cannot reuse a previous build's list.
  const response = await fetch(RUNTIME_PRECACHE_MANIFEST, { cache: "no-store" });
  if (!response.ok) throw new Error(`Failed to load runtime precache manifest: ${response.status}`);
  const urls = await response.json();
  if (
    !Array.isArray(urls) ||
    urls.length === 0 ||
    urls.some((url) => {
      if (typeof url !== "string" || !url.startsWith("/_next/static/")) return true;
      const parsed = new URL(url, self.location.href);
      return (
        parsed.origin !== self.location.origin ||
        !parsed.pathname.startsWith("/_next/static/") ||
        parsed.search !== "" ||
        parsed.hash !== "" ||
        !/\.(?:js|css|woff2?)$/.test(parsed.pathname)
      );
    })
  )
    throw new Error("Invalid runtime precache manifest");
  await Promise.all(
    urls.map((url) => precacheUrl(cache, url, { required: true, discover: false })),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(ACTIVE_CACHE_NAME)
      .then(async (cache) => {
        await Promise.all([
          precacheRuntime(cache),
          ...CORE_PRECACHE.map((url) =>
            precacheUrl(cache, url, { required: true, discover: true }),
          ),
        ]);
        const core = new Set(CORE_PRECACHE);
        await Promise.allSettled(
          PRECACHE_URLS.filter((url) => !core.has(url)).map((url) =>
            precacheUrl(cache, url, { required: false, discover: false }),
          ),
        );
      })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("shiftingfront-") && key !== ACTIVE_CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Only handle GET requests and http/https schemes
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (!url.protocol.startsWith("http")) return;

  // Local development must always see the current Next.js bundles. The page
  // unregisters this worker on localhost, and this guard covers one final
  // navigation while an older worker is being replaced.
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
    event.respondWith(fetch(request));
    return;
  }

  // 1. Navigation requests (HTML pages): Network-first with cache fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.status === 200) {
            const clone = response.clone();
            caches
              .open(ACTIVE_CACHE_NAME)
              .then((cache) => cache.put(request, clone))
              .catch(() => {
                // Keep serving the network response when the page cannot be cached.
              });
          }
          return response;
        })
        .catch(async () => {
          // Check exact request first, then fallback ignoring search query parameters (e.g. ?seed=0421&mission=0)
          const cache = await caches.open(ACTIVE_CACHE_NAME);
          const cached = await cache.match(request, { ignoreSearch: true });
          if (cached) return cached;
          const cachedPath = await cache.match(url.pathname);
          if (cachedPath) return cachedPath;
          const fallback = await cache.match("/");
          return (
            fallback ||
            new Response("Offline — Launch from installed app or reconnect to network.", {
              status: 503,
              headers: { "Content-Type": "text/plain" },
            })
          );
        }),
    );
    return;
  }

  // 2. Static assets (JS/CSS chunks, art, fonts, icons): Cache-first with network fallback
  const isStaticAsset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/art/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.endsWith(".webp") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".obj") ||
    url.pathname.endsWith(".ico") ||
    url.pathname.endsWith(".webmanifest") ||
    url.hostname.includes("fonts.gstatic.com") ||
    url.hostname.includes("fonts.googleapis.com");

  if (isStaticAsset) {
    event.respondWith(
      caches.open(ACTIVE_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const cachedPath = await cache.match(url.pathname);
        if (cachedPath) return cachedPath;
        return fetch(request).then((response) => {
          if (response.status === 200) {
            const clone = response.clone();
            cache.put(request, clone).catch(() => {
              // Keep serving the network response when an asset cannot be cached.
            });
          }
          return response;
        });
      }),
    );
    return;
  }

  // 3. Route data can contain client module references. Fetch it from this
  // deployment first so stale Flight/RSC payloads cannot target a newer
  // webpack runtime; keep the response as an offline fallback for this build.
  event.respondWith(
    (async () => {
      const cache = await caches.open(ACTIVE_CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response.status === 200) {
          try {
            await cache.put(request, response.clone());
          } catch {
            // A cache write failure must not affect the successful request.
          }
        }
        return response;
      } catch {
        const cached = await cache.match(request);
        if (cached) return cached;
        throw new Error("Offline and no cached response is available.");
      }
    })(),
  );
});
