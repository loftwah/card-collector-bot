# Foilbury dependencies, 23 December 2026

[Issue 123](https://github.com/loftwah/card-collector-bot/issues/123) tracks the release, timings and live verification. Before this change the public build was [e4dc3d1](https://github.com/loftwah/card-collector-bot/commit/e4dc3d16b577a2e1e36069e0c072ce09f9e5aff9) on Worker `365eb201-b8db-4782-8be5-05872e3fd576`. The [deployed lock](https://github.com/loftwah/card-collector-bot/blob/e4dc3d16b577a2e1e36069e0c072ce09f9e5aff9/pnpm-lock.yaml) and [replacement lock](../pnpm-lock.yaml) list every transitive resolution, including platform variants. The single [package](../package.json) pins direct versions exactly.

Use Node 22.24.0 and pnpm 10.34.10. These are the latest patches within the existing engine ranges. Node 26.15.1 and pnpm 12.30.1 are outside those ranges. The Foilbury maintainer should test a new LTS line and installer together in a separate checkout before changing the ceilings. Check the install script allowlist, overrides, local SQLite runner, offline install and cf release path. Keep Worker compatibility at 2026-11-01 in both configurations until the binding and runtime changes have their own compatibility check.

## Security and compatibility

[React CVE-2026-126187](https://github.com/react/react/security/advisories/GHSA-xqc2-xf4c-x3h3) does not apply. Astro uses React server rendering and hydrates islands. Neither graph contains a React Server Components implementation. Check the source, generated server and client bundles and both lockfiles for `react-server-dom-` packages and RSC plugins whenever the renderer changes.

The production audit previously reported one critical, five high, ten moderate and one low finding across dependency paths. Both full and production audits now return zero. Vite moved to 8.4.5. The lock resolves parse5 8.1.1 for Gutenberg imports, domutils 4.1.0 for HTML and SVG processing, sanitize-html 2.18.2, Hono 4.13.26 and semver 7.8.6 on the 7.x line. Recheck scoped overrides with `pnpm why` and both audits when their parents update.

The maintainer should revisit these limits before the next upgrade.

- [Cloudflare adapter 15](https://github.com/withastro/astro/releases/tag/%40astrojs%2Fcloudflare%4015.0.0) required the [cf configuration migration](https://github.com/loftwah/card-collector-bot/issues/191). The earlier table below predates cf 1.4.0, adapter 15.0.0 and Cloudflare Vite plugin 2.2.3. Use the current lockfile and [release guide](AGENT_GUIDE.md#cloudflare-tools).
- [EmDash 1.5](https://github.com/emdash-cms/emdash/releases/tag/emdash%401.5.0) includes migration 095. [1.8](https://github.com/emdash-cms/emdash/releases/tag/emdash%401.8.0) adds migration 101 affecting owner verification. Keep both EmDash packages at 1.4.0 and Kumo at the exact required peer 2.6.0 until the owner approves a migration window and rollback plan.
- Astro check 0.9.12 accepts TypeScript 5 or 6. Wait for a 7-compatible peer. Its Astro compiler bridge needs the stable emnapi runtime matching core 1.11.3. The automatically selected 2.x beta failed before checking any files.

## Next refresh

Run `pnpm outdated`, `pnpm list --depth Infinity`, `pnpm audit` and `pnpm audit --prod`. Inspect upstream security and migration notes first. Test one compatibility group at a time. Verify a clean frozen install, toolchain doctor, `pnpm check:types`, `pnpm check`, `pnpm test:unit`, affected Worker tests and `pnpm test:local-stack`. Build Storybook after changing its plugins. Preserve the isolated Discord transport. Follow the [release guide](AGENT_GUIDE.md#cloudflare-tools) for the production build and live replay.

## Registry snapshot

Declared and resolved pins matched. The tested column is the latest compatible version for this release. A dash marks a new dependency.

| Package                       | Deployed     | Tested       | Registry stable |
| ----------------------------- | ------------ | ------------ | --------------- |
| @astrojs/cloudflare           | 14.4.3       | 14.4.11      | 15.0.0          |
| @astrojs/react                | 7.1.2        | 7.1.11       | 7.1.11          |
| @cloudflare/kumo              | 2.6.0        | 2.6.0        | 2.22.0          |
| @emdash-cms/cloudflare        | 1.4.0        | 1.4.0        | 1.8.0           |
| @fontsource-variable/fraunces | 5.3.0        | 5.3.2        | 5.3.2           |
| @fontsource-variable/manrope  | 5.3.0        | 5.3.2        | 5.3.2           |
| @fontsource/ibm-plex-mono     | 5.3.0        | 5.3.2        | 5.3.2           |
| @modelcontextprotocol/sdk     | 1.32.2       | 1.32.3       | 1.32.3          |
| @phosphor-icons/react         | 2.1.10       | 2.1.10       | 2.1.10          |
| @radix-ui/react-accordion     | 1.3.1        | 1.3.6        | 1.3.6           |
| @radix-ui/react-checkbox      | 1.4.1        | 1.4.6        | 1.4.6           |
| @radix-ui/react-dialog        | 1.3.1        | 1.3.6        | 1.3.6           |
| @radix-ui/react-dropdown-menu | 2.2.1        | 2.3.1        | 2.3.1           |
| @radix-ui/react-label         | 2.1.17       | 2.1.21       | 2.1.21          |
| @radix-ui/react-select        | 2.4.1        | 2.5.1        | 2.5.1           |
| @radix-ui/react-separator     | 1.2.0        | 1.2.4        | 1.2.4           |
| @radix-ui/react-slot          | 1.5.0        | 1.5.4        | 1.5.4           |
| @radix-ui/react-switch        | 1.4.1        | 1.4.6        | 1.4.6           |
| @radix-ui/react-tabs          | 1.2.1        | 1.2.6        | 1.2.6           |
| @radix-ui/react-tooltip       | 1.4.1        | 1.5.1        | 1.5.1           |
| @simplewebauthn/browser       | 14.0.0       | 14.2.0       | 14.2.0          |
| @simplewebauthn/server        | 14.0.3       | 14.2.1       | 14.2.1          |
| @tailwindcss/vite             | 4.3.3        | 4.3.5        | 4.3.5           |
| astro                         | 7.4.7        | 7.5.3        | 7.5.3           |
| class-variance-authority      | 0.7.1        | 0.7.1        | 0.7.1           |
| clsx                          | 2.1.1        | 2.1.1        | 2.1.1           |
| cn                            | 0.5.2        | 0.5.2        | 0.5.2           |
| effect                        | 4.1.2        | 4.2.2        | 4.2.2           |
| emdash                        | 1.4.0        | 1.4.0        | 1.8.0           |
| image-size                    | 2.0.4        | 2.4.0        | 2.4.0           |
| jose                          | 6.2.15       | 6.3.1        | 6.3.1           |
| kysely                        | 0.29.8       | 0.29.10      | 0.29.10         |
| lucide-react                  | 1.66.0       | 1.96.0       | 1.96.0          |
| pg                            | 8.23.1       | 8.23.1       | 8.23.1          |
| radix-ui                      | 1.8.1        | 1.9.1        | 1.9.1           |
| react                         | 19.3.1       | 19.3.1       | 19.3.1          |
| react-dom                     | 19.3.1       | 19.3.1       | 19.3.1          |
| tailwind-merge                | 3.7.0        | 3.7.3        | 3.7.3           |
| tailwindcss                   | 4.3.3        | 4.3.5        | 4.3.5           |
| zod                           | 4.6.7        | 4.6.7        | 4.6.7           |
| @astrojs/check                | 0.9.12       | 0.9.12       | 0.9.12          |
| @axe-core/playwright          | 4.14.0       | 4.14.1       | 4.14.1          |
| @cloudflare/vitest-plugin     | 1.4.12       | 1.13.2       | 1.13.2          |
| @cloudflare/workers-types     | 5.20261102.1 | 5.20261217.1 | 5.20261217.1    |
| @emnapi/runtime               | —            | 1.11.3       | 1.11.3          |
| @playwright/test              | 1.64.1       | 1.66.1       | 1.66.1          |
| @resvg/resvg-js               | 2.6.2        | 2.6.2        | 2.6.2           |
| @storybook/addon-a11y         | 10.6.6       | 11.1.0       | 11.1.0          |
| @storybook/addon-docs         | 10.6.6       | 11.1.0       | 11.1.0          |
| @storybook/addon-themes       | 10.6.6       | 11.1.0       | 11.1.0          |
| @storybook/react-vite         | 10.6.6       | 11.1.0       | 11.1.0          |
| @types/node                   | 26.6.6       | 26.6.12      | 26.6.12         |
| @types/react                  | 19.3.0       | 19.3.4       | 19.3.4          |
| @types/react-dom              | 19.3.0       | 19.3.0       | 19.3.0          |
| @vitejs/plugin-react          | 6.2.1        | 6.4.0        | 6.4.0           |
| dotenv                        | 18.0.9       | 18.0.10      | 18.0.10         |
| prettier                      | 3.9.10       | 3.10.3       | 3.10.3          |
| prettier-plugin-astro         | 1.1.2        | 1.1.2        | 1.1.2           |
| prettier-plugin-tailwindcss   | 0.8.1        | 0.8.1        | 0.8.1           |
| sharp                         | 0.35.5       | 0.35.6       | 0.35.6          |
| storybook                     | 10.6.6       | 11.1.0       | 11.1.0          |
| tsx                           | 4.23.15      | 4.23.16      | 4.23.16         |
| typescript                    | 6.0.3        | 6.0.3        | 7.1.2           |
| vite                          | 8.3.5        | 8.4.5        | 8.4.5           |
| vitest                        | 4.1.12       | 5.1.2        | 5.1.2           |
| wrangler                      | 4.156.1      | 4.177.0      | 4.177.0         |
