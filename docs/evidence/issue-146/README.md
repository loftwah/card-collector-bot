# Inspect a print and return to the same shelf

Open [Foilbury’s Bubbles shelf](https://foilbury.loftwah.com/cabinet?collection=bubbles), choose **Pressure Orbit**, select **Holographic (Diamond)**, then choose **View back**. **Expand** opens the full-size viewer. Escape closes the viewer and returns focus to Expand. **Back to the catalogue** keeps the Bubbles filter. [Watch the live replay](https://raw.githubusercontent.com/loftwah/card-collector-bot/main/docs/evidence/issue-146/print-review.webm)

The three 44 px actions sit together below the card. The narrow strip uses an 8 px backdrop effect on supported browsers and an opaque base with forced colours. The reduced-motion check suppressed the transition. The normal and plain prints both decoded in the actual inspector.

| Chromium viewport | Prior release | Live release |
| --- | --- | --- |
| 390 px | [Controls before](foilbury-before-390.webp) | [Normal](foilbury-after-390.webp) · [Forced colours](foilbury-solid-390.webp) |
| 1440 px | [Controls before](foilbury-before-1440.webp) | [Normal](foilbury-after-1440.webp) |

The card-face route stayed the same for the matched holographic print. Its current bytes hash to `0d37023a8f35e4dc323fede5fe1c5947d66b057a5431df34f2880140f05628d3`. The Plain print hashes to `05678899cb2b15cbb601065fcaf09323218725725f4edf3e714d6bcd6acc903d`. The runtime diff only changes styling below the artwork. [Runtime diff](https://github.com/loftwah/card-collector-bot/pull/183)

| Browser sample | Prior | Live |
| --- | ---: | ---: |
| 390 px click to change face, four clicks | 50 / 36 / 41 / 35 ms | 40 / 38 / 39 / 39 ms |
| 1440 px click to change face, four clicks | 244 / 38 / 36 / 35 ms | 237 / 34 / 34 / 37 ms |
| p95 across each 30-frame sample | 16.7 ms | 16.7–16.8 ms |

The matched browser samples cover live face-switching, without a physical device claim. The guarded release took 57.6 s and verified source `70aacef075b3d132c9a25977b978b765acf4a365`, Worker `cd87173d-10e8-4f9b-a5f1-d3971dd5a244`, artifact SHA-256 `016880018142b0c60eeeffc7fabebd3560ce97bc8e447ec623872c8a45d782b9`. Prior live source `bb79b30956f758e0582b2aa20c6e5cc9c3dba0fc`. The integrated command verified deployment and read-only production smoke.

The owning issue remains open for the player cabinet, other routes, exported art evidence and physical-device acceptance. [Foilbury #146](https://github.com/loftwah/card-collector-bot/issues/146)
