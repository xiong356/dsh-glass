<p align="center">
  <img src="./icon.svg" width="96" height="96" alt="@xiong356/dsh-glass-theme icon" />
</p>

<h1 align="center">@xiong356/dsh-glass-theme</h1>

<p align="center"><strong>A glassmorphism theme for DeepSeek Harness (DSH).</strong><br>
True backdrops · two highlight modes · per-mode controls · three procedural backgrounds.</p>

<p align="center">
  <a href="#install"><img src="https://img.shields.io/badge/version-0.5.73-8b5cf6?style=flat-square" alt="Version 0.5.73"></a>
  <a href="#compatibility"><img src="https://img.shields.io/badge/DSH-0.2.2--rc.2%20to%200.4.0-06b6d4?style=flat-square" alt="DSH compatibility"></a>
  <a href="#highlights"><img src="https://img.shields.io/badge/highlight%20modes-2-0ea5e9?style=flat-square" alt="Two highlight modes"></a>
  <a href="#highlights"><img src="https://img.shields.io/badge/backdrops-3%20procedural-ec4899?style=flat-square" alt="Three procedural backdrops"></a>
  <a href="#parameters"><img src="https://img.shields.io/badge/controls-per%20mode-f97316?style=flat-square" alt="Per-mode controls"></a>
  <a href="#development"><img src="https://img.shields.io/badge/tests-34%20passing-22c55e?style=flat-square" alt="34 tests passing"></a>
  <a href="#license"><img src="https://img.shields.io/badge/license-MIT-16a34a?style=flat-square" alt="MIT license"></a>
  <a href="#features"><img src="https://img.shields.io/badge/stack-CSS%20%2B%20WebGL-334155?style=flat-square" alt="CSS and WebGL"></a>
  <a href="#privacy"><img src="https://img.shields.io/badge/local-no%20uploads-64748b?style=flat-square" alt="Local only, no uploads"></a>
</p>

<p align="center"><strong>English</strong> · <a href="README.zh-CN.md">简体中文</a></p>

---

> **0.5.73 — public release.** Feature-complete, installable and removable. [Release notes](https://github.com/xiong356/dsh-glass/releases/tag/v0.5.73) · Not yet published to npm.

**@xiong356/dsh-glass-theme** is a self-contained client plugin that gives [DeepSeek Harness](https://github.com/deepseek-ai) a glassmorphism interface: true backdrop transparency, adjustable frosted panels, two switchable highlight engines, three procedural backgrounds and custom images. It injects its own stylesheet and settings panel — no dependency on the skin-center plugin, and nothing is written into the DSH installation directory.

The package was renamed from `dsh-glass-theme` to `@xiong356/dsh-glass-theme` to distinguish it from unrelated npm packages with that name. Storage keys and CSS ids keep the old prefix so existing settings continue to load.

[Highlights](#highlights) · [Install](#install) · [Usage](#usage) · [Parameters](#parameters) · [Compatibility](#compatibility) · [Development](#development) · [License](#license)

## Highlights

- **Full glass UI** — backdrop + translucent panels, backdrop blur, top sheen, inner rim and soft shadows, with separate light and dark palettes.
- **Two highlight modes** — switchable under **Settings → Glass theme → Highlight mode**:
  - **Layered backdrop · CSS** *(default)*: `backdrop-filter` blur / saturation + translucent glass + top sheen + inner rim. No refraction; static and dependable.
  - **Fresnel shader · WebGL**: a full-viewport canvas redraws the backdrop and surrounding glass, using rounded-box SDF normals for refraction, a 20-tap spiral blur and directional Fresnel highlights. When WebGL is unavailable or a custom photo is in use, it falls back to the default CSS look while the other settings keep working.
- **Three procedural backgrounds** — **Aurora Veil**, **Rain Neon** and **Stained Glass**, painted locally with Canvas. No image files are read. The original picture is shown as-is in both light and dark themes: no white wash or scrim is layered over it. Retired preset ids fall back to Aurora Veil.
- **Custom background image** — uploaded locally, downscaled to 2000px on the long edge and stored in the browser; never uploaded anywhere.
- **Per-mode controls** — every highlight mode has its own **seven values**: three dedicated optical sliders, panel opacity / corner radius and input opacity / blur. First use takes the mode's defaults; switching away and back restores what you last set. Reply content follows the active mode's input opacity (same slider value and fillK curve); its blur stays shared by both modes.
- **True 0–100% opacity** — 0% is fully transparent, 50% is the reference look, 100% is an opaque white cover. The background itself is never washed out.
- **Master switch and clean uninstall** — disabling the plugin removes every injected style.

## Install

```powershell
dsh plugin --profile desktop add <repo-dir-or-tgz>
```

Restart DSH afterwards (the desktop build does not restart itself), then open **Settings → 玻璃主题 (Glass theme)**.

## Usage

1. Open **Settings → Glass theme**.
2. Pick **Layered backdrop** or **Fresnel shader**. Fresnel shader needs WebGL.
3. Pick one of the three procedural backgrounds, or upload your own image.
4. Set the current mode's three optical sliders under **Glass parameters**, then **This mode's appearance** (panel opacity / corner radius) and **Input · current mode** (opacity / blur). Reply content's opacity follows the active mode's input box (both sliders stay in sync); its blur is shared by both modes.
5. Everything applies instantly and is persisted per mode in `localStorage` (`dsh-glass-theme:*`). **Reset current mode defaults** resets only the active mode — the other mode, the background and any custom image stay untouched.

## Parameters

Each mode owns **seven values** (three optical, two panel, two input) plus its own defaults. They are stored under `dsh-glass-theme:v2` in separate `a*` and `c*` fields, so switching modes never overwrites the other group. Since 0.5.73 reply-content opacity shares the active mode's input value; only reply blur remains a shared setting.

### Opacity curves

**This mode's appearance → Opacity** fills panels, the conversation area and the sidebar. **Input → Opacity** fills the composer and is also used for reply-content opacity. Neither adds a wash over the background image. Both use `fillK = (opacity / 50) ^ 2.74`:

| Slider | fillK | Result |
| --- | --- | --- |
| 0% | 0 | Panel fill is fully transparent; the original backdrop is visible with no wash |
| 50% | 1 | Default for both modes; matches the established look |
| 80% | ≈ 3.62 | Most light panels are already near solid white |
| 100% | ≈ 6.68 | Fully opaque white cover (light panel `.15 × fillK > 1`) |

Fresnel shader uses the same curve in WebGL: 0% stays outside the glass, above 50% white is mixed in, and 100% is pure white. Its panel and composer fills read `u_fill` and `u_inputFill` separately. 0% only removes the fill; frost and shader glass still follow their own optical sliders.

### Layered backdrop · CSS

| Parameter | Default | Range | Effect |
| --- | --- | --- | --- |
| Backdrop blur | 24px | 0–40px | CSS `backdrop-filter` blur radius |
| Backdrop saturation | 165% | 100–220% | `saturate()` on the backdrop; keeps hue separation instead of washing to milky white |
| Highlight / rim highlight | 78% | 0–100% | Drives both the top sheen gradient and the inner rim highlight; at 0 the frosted glass base remains |
| Opacity | 50% | 0–100% | Glass fill density for this mode (formula above) |
| Corner radius | 18px | 0–32px | Card / panel corner-radius base for this mode |

### Fresnel shader · WebGL

| Parameter | Default | Range | Effect |
| --- | --- | --- | --- |
| Frost radius | 18px | 0–32px | Spread radius of the 20-tap spiral sampling (not Gaussian σ); also the shader's `u_blur` |
| Refraction strength | 18px | 0–40px | Edge sampling offset in pixels, used directly |
| Fresnel highlight | 78% | 0–100% | Directional highlight, bright rim and dispersion strength |
| Opacity | 50% | 0–100% | Glass fill density for this mode (same WebGL curve as above) |
| Corner radius | 18px | 0–32px | Card / panel corner-radius base for this mode |

### Input box — one pair per mode

| Parameter | Default and range | Effect |
| --- | --- | --- |
| Input · Opacity | 50% for both modes; 0–100% | Fills the composer and drives reply-content opacity with the same slider value and fillK curve; 0% reveals the original backdrop and 100% is an opaque white cover |
| Input · Blur | 18px (Layered backdrop), 13px (Fresnel shader); 0–32px | Layered backdrop: composer `backdrop-filter` blur radius. Fresnel shader: WebGL composer `u_inputBlur` |

### Reply content — opacity follows the input box; blur shared by both modes

| Parameter | Default | Range | Effect |
| --- | --- | --- | --- |
| Reply opacity | Follows the active mode's input box | 0–100% | Shares the Input slider and fillK curve; both sliders update together |
| Reply blur | 0px | 0–40px | `backdrop-filter` blur of assistant message cards |

<a id="privacy"></a>

## Privacy

Everything runs locally in the DSH renderer. Procedural backgrounds are painted with Canvas; custom images are resized in-browser and kept in `localStorage`. Settings are stored under `dsh-glass-theme:*` in the same browser profile. Nothing is uploaded to a server.

## Compatibility

- DSH `>= 0.2.2-rc.2 < 0.4.0-0`.
- Fresnel shader needs WebGL; Layered backdrop's CSS look is always available.
- Uses the `settings.section` client UI slot; when the slot is unavailable it falls back to a floating “玻璃” button in the bottom-right corner.
- **Coexistence:** other appearance plugins (skin center, `dsh-claude-style`, or any bundle that redefines `--dsw-alias-*` / paints its own opaque surfaces) win over this theme because their rules load later and carry their own tokens. The settings page detects them at runtime and lists every source it finds in a dismissible banner. Use one appearance theme at a time for the intended look.

## Development

```powershell
npm run theme    # regenerate src/theme.css from the skin source
npm run build    # inline theme.css + presets + client logic into lib/client.js
npm test         # manifest / structure self-check (manifest.test.mjs)
node --test tests/*.test.mjs   # all tests
```

| Path | What it is |
| --- | --- |
| `lib/index.js` | Host entry (minimal contract implementation) |
| `lib/client.js` | Built client bundle: injected styles + settings panel (do not edit by hand) |
| `src/theme.source.css` | Theme source and tuning knobs |
| `src/theme.css` | Generated, scoped theme stylesheet |
| `src/presets.js` | Three procedural backdrop presets + custom entry |
| `src/client.body.js` | Client logic source: modes, rendering, settings panel, Canvas backdrops |
| `scripts/` | Theme generation, scoping and build scripts |
| `tests/` | Manifest, contrast and smoke tests |
| `docs/DESIGN.md` | Design notes and architecture |

## License

MIT © xiong356
