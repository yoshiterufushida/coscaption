# CosCaption — Offline-first cosplay photo caption assistant

CosCaption helps a cosplay photographer turn a quick shooting memo into a
post-ready social media caption with hashtags — **at the shoot, on-device,
even with no network**, and then polish it in the cloud back home.

Built for the **#BuildHybridAI** hackathon (Google / Firebase).

## Why hybrid?

Photo shoots happen in studios, rooftops and event halls where connectivity
is weak or absent. Caption writing, however, is needed right there — while
the mood of the shoot is still fresh.

- **On-device draft (Gemini Nano, via Firebase AI Logic
  `InferenceMode.PREFER_ON_DEVICE`)** — generates a caption + hashtag draft
  locally in Chrome. Works offline; nothing leaves the device.
- **Cloud polish (Gemini, `InferenceMode.ONLY_CLOUD`)** — once back online,
  the cloud model rewrites the draft into a more vivid, post-ready version.
- The two results are shown **side by side**, so the user can compare and
  pick — and the demo can show the exact moment the app keeps working when
  the network drops.

The page also shows a live environment panel: whether Gemini Nano is
`available` on the current device (Chrome Prompt API status) and whether
the browser is online/offline, updating as connectivity changes.

## How it works

| Step | Where | What happens |
| --- | --- | --- |
| 1. Draft | On-device (Gemini Nano) | Memo → caption (2–3 sentences) + 8–12 hashtags |
| 2. Polish | Cloud (Gemini 2.5 Flash) | Draft + memo → polished caption + hashtags |
| 3. Compare | In the page | Both versions side by side, one-tap copy |

All AI inference goes through **Firebase AI Logic** with the Gemini
Developer API backend (free Spark plan). No server of our own, no API keys
in the client beyond the standard public Firebase web config.

## Run it

It is a static web app — serve this folder with any static host:

```sh
npx serve .
# or
python3 -m http.server 8080
```

Then open it in a recent Chrome. For the on-device path, the device must
support Gemini Nano (Chrome's built-in AI); the environment panel at the
top of the page reports its status. The cloud polish works in any modern
browser with network access.

## Project layout

- `index.html` — page, layout, environment panel
- `app.js` — Firebase AI Logic setup, prompts, generation, UI wiring
- `firebase-config.js` — public Firebase web config for the
  `coscaption-hybrid` project

## License

MIT — see [LICENSE](LICENSE).
