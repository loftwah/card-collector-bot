import { bindings, defineConfig, triggers } from "cf/config";

// The local simulation has a stable identity. Only production owns a domain.
export default defineConfig(({ mode }) => {
  if (mode && !["production", "local", "development", "test"].includes(mode))
    throw new Error("Unexpected Foilbury mode");
  const production = mode === "production";
  return {
    worker: {
      name: production ? "foilbury" : "foilbury-local",
      entrypoint: "./src/worker.ts",
      compatibilityDate: "2026-11-01",
      compatibilityFlags: ["nodejs_compat"],
      workersDev: false,
      previewUrls: false,
      triggers: [triggers.scheduled({ schedule: "*/5 * * * *" })],
      domains: production ? ["foilbury.loftwah.com"] : [],
      observability: production
        ? {
            enabled: true,
            redactQueryString: true,
            traces: { enabled: true, headSamplingRate: 0.1 },
          }
        : { enabled: false },
      env: production
        ? {
            DISCORD_APPLICATION_ID: bindings.secret(),
            DISCORD_CLIENT_SECRET: bindings.secret(),
            DISCORD_PUBLIC_KEY: bindings.secret(),
            EMDASH_ENCRYPTION_KEY: bindings.secret(),
            FOILBURY_AGENT_TOKEN_PEPPER: bindings.secret(),
            FOILBURY_BOOTSTRAP_TOKEN: bindings.secret(),
            FOILBURY_CSRF_SECRET: bindings.secret(),
            FOILBURY_SESSION_SECRET: bindings.secret(),
            RESEND_API_KEY: bindings.secret(),
            FOILBURY_BUILD_SHA: bindings.text(process.env.FOILBURY_BUILD_SHA ?? "unreleased"),
            FOILBURY_ENV: bindings.text("production"),
            FOILBURY_PREVIEW_USER_IDS: bindings.text("usr_prod_owner,usr_mvzm5yiky28tmcyedbg20wdx"),
            FOILBURY_PREVIEW_SERVICE_USER_IDS: bindings.text("usr_demo_discord"),
            FOILBURY_PUBLIC_ORIGIN: bindings.text("https://foilbury.loftwah.com"),
            FOILBURY_TENANT_SLUG: bindings.text("cabinet"),
            EMDASH_SITE_URL: bindings.text("https://foilbury.loftwah.com"),
            RESEND_FROM_ADDRESS: bindings.text("foilbury@loftwah.com"),
            FOILBURY_ACCESS_TEAM_DOMAIN: bindings.text("jolly-cake-2b85.cloudflareaccess.com"),
            FOILBURY_ACCESS_AUD: bindings.text(
              "c2529a1b72e9ed9d1dcd9d1efc4f30b36175d1a061b78ef0c723262c7e14be16",
            ),
            FOILBURY_ACCESS_API_AUD: bindings.text(
              "ecc6e454b7fe9d1251e79274e73ccd8645c1510031f0b1bb81804e9947cbe8aa",
            ),
            FOILBURY_ACCESS_PLATFORM_AUD: bindings.text(
              "89a773fff17de2bdbb1097a98c78aed35155114d7bd22433f7140609f0c37733",
            ),
            FOILBURY_ACCESS_PLATFORM_API_AUD: bindings.text(
              "df35f87f5433d07579bf48b66f75c9de352ee290750edb7f2465451f5e33b6e9",
            ),
            FOILBURY_ACCESS_EDITORIAL_AUD: bindings.text(
              "d012a3aa003ab8e15683cedf50c1c9cc29e16fcca2a8183dcd213f18b3a46639",
            ),
            DB: bindings.d1({
              name: "foilbury",
              id: "b67bb3d4-ace6-43f1-821a-f5620936bd3c",
            }),
            SESSION: bindings.kv({
              id: "f787803f3672485cb5c0b1a286066a4f",
            }),
            MEDIA: bindings.r2({
              name: "foilbury-media",
            }),
            ASSETS: bindings.assets(),
          }
        : {
            FOILBURY_LOCAL_MODE: bindings.secret(),
            FOILBURY_DEV_LOGIN: bindings.secret(),
            FOILBURY_SESSION_SECRET: bindings.secret(),
            FOILBURY_CSRF_SECRET: bindings.secret(),
            FOILBURY_AGENT_TOKEN_PEPPER: bindings.secret(),
            FOILBURY_BOOTSTRAP_TOKEN: bindings.secret(),
            EMDASH_ENCRYPTION_KEY: bindings.secret(),
            DISCORD_APPLICATION_ID: bindings.secret(),
            DISCORD_PUBLIC_KEY: bindings.secret(),
            FOILBURY_ENV: bindings.text("local"),
            FOILBURY_PUBLIC_ORIGIN: bindings.text("http://localhost:5173"),
            FOILBURY_TENANT_SLUG: bindings.text("cabinet"),
            EMDASH_SITE_URL: bindings.text("http://localhost:5173"),
            DB: bindings.d1({ name: "foilbury-local", id: "DB" }),
            MEDIA: bindings.r2({ name: "foilbury-media-local" }),
            ASSETS: bindings.assets(),
          },
    },
  };
});
