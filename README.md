# dsh-glass-theme

An adjustable **glassmorphism theme** for DeepSeek Harness (DSH), shipped as a self-contained
client plugin. It brings its own stylesheet, programmatic backdrops and settings panel — no
dependency on the skin-center plugin, and nothing is written into the DSH installation directory.

> 0.5.6 — local acceptance build. Feature-complete, installable, removable; not yet published to npm.

## Features

- **Full glass UI**: backdrop + translucent panels, backdrop blur, top sheen, inner rim, soft shadows, with separate light and dark palettes.
- **Three highlight modes** (`Settings → Glass theme → Highlight mode`):
  - **Layered backdrop · CSS** (default): `backdrop-filter` blur / saturation + translucent glass + top sheen + inner rim. No refraction; static and dependable.
  - **Edge refraction · SVG**: a `backdrop-filter: url(#…)` displacement map bends only the inner rim and adds warm/cool dispersion edges while the centre stays sharp. The displacement points inward so it no longer produces a bright top line or a crack at the top-left corner.
  - **Fresnel shader · WebGL**: a full-viewport canvas redraws the backdrop and surrounding glass, using rounded-box SDF normals for refraction, a 20-tap spiral blur and directional Fresnel highlights. When WebGL is unavailable or a custom photo is in use it falls back to the default CSS look while other settings keep working.
- **3 procedural backdrops**: Aurora Veil, Rain Neon, Stained Glass — painted locally with Canvas; no image files are read. The original picture is shown as-is in both light and dark themes: no white wash or scrim is layered over the background. Retired preset ids from older settings fall back to Aurora Veil.
- **Custom background image**: uploaded locally, downscaled to 2000px on the long edge and stored in the browser — never uploaded anywhere. It is shown as-is too; no automatic lift or scrim is added.
- **Per-mode controls**: each highlight mode has **seven independent values** — its three dedicated sliders, panel opacity / corner radius, and input opacity / blur (see the tables below). The first time you switch to a mode its defaults apply; switching back restores what you last set for that mode. The three groups never overwrite one another, and the control panel swaps as a whole. Two reply-content controls remain shared by all three modes.
- **Master switch and clean uninstall**: disabling the plugin removes every injected style.

## Install

```powershell
dsh plugin --profile desktop add <repo-dir-or-tgz>
```

Restart DSH afterwards (the desktop build does not restart itself), then open **Settings → 玻璃主题 (Glass theme)**.

## Usage

1. Open **Settings → Glass theme**.
2. Pick **Layered backdrop**, **Edge refraction** or **Fresnel shader**. Fresnel shader needs WebGL; to inspect edge refraction, switch the backdrop to **Stained Glass** and lower the 02-specific “Internal blur”.
3. Pick one of the three procedural backdrops, or upload your own image.
4. Drag the three dedicated sliders under the current highlight mode, then set **This mode's appearance** (panel opacity and corner radius) and **Input · current mode** (opacity and blur). Finally, **Reply content** is shared by all three modes. Switching modes swaps the whole group; everything applies instantly and is persisted in `localStorage` (`dsh-glass-theme:*`).

Each mode has seven values and seven defaults, stored separately in `dsh-glass-theme:v2` (`a*`, `b*`, `c*` fields), so switching modes never overwrites another group's values. **Reset current mode defaults** resets only the active mode; the other modes, the backdrop and any custom image stay untouched.

### Opacity (panel and input are separate; one pair per mode, all default 50%)

**This mode's appearance → Opacity** fills panels, the conversation area and the sidebar. **Input → Opacity** independently fills the composer. Neither one adds a wash over the background image itself. Both use the same multiplier `fillK = (opacity / 50) ^ 2.74`:

| Slider | fillK | Result |
| --- | --- | --- |
| 0% | 0 | Panel fill is fully transparent; the original backdrop is visible with no wash |
| 50% | 1 | Default for every mode; matches the established look |
| 80% | ≈ 3.62 | Most light panels are already near solid white |
| 100% | ≈ 6.68 | Fully opaque white cover (light panel `.15 × fillK > 1`) |

Fresnel shader uses the same `fillK` curve in WebGL: 0% stays outside the glass, above 50% white is mixed in, and 100% is pure white. Its panel and composer fills read `u_fill` and `u_inputFill` separately. 0% only removes the fill: 01's frost, 02's refraction and 03's shader glass still follow their own optical sliders.

### 01 Layered backdrop · CSS

| Parameter | Default | Range | Effect |
| --- | --- | --- | --- |
| Backdrop blur | 24px | 0–40px | CSS `backdrop-filter` blur radius |
| Backdrop saturation | 165% | 100–220% | `saturate()` on the backdrop; keeps hue separation instead of washing to milky white |
| Highlight / rim highlight | 78% | 0–100% | Drives both the top sheen gradient and the inner rim highlight; at 0 the frosted glass base remains |
| Opacity | 50% | 0–100% | Glass fill density for this mode (formula above) |
| Corner radius | 18px | 0–32px | Card / panel corner-radius base for this mode |

### 02 Edge refraction · SVG

| Parameter | Default | Range | Effect |
| --- | --- | --- | --- |
| Edge refraction displacement | 30px | 0–48px | Sampling offset inside the rim in pixels; used directly, 0 means no bend |
| Dispersion edge strength | 76% | 0–100% | Strength of the warm/cool dispersion edges; 0 keeps only the bend |
| Internal blur | 8px | 0–30px | Panel `backdrop-filter` blur radius; lower it to see the edge bend more clearly |
| Opacity | 50% | 0–100% | Panel glass fill density for this mode (formula above) |
| Corner radius | 18px | 0–32px | Card / panel corner-radius base for this mode |

### 03 Fresnel shader · WebGL

| Parameter | Default | Range | Effect |
| --- | --- | --- | --- |
| Frost radius | 18px | 0–32px | Spread radius of the 20-tap spiral sampling (not Gaussian σ); also the shader's `u_blur` |
| Refraction strength | 18px | 0–40px | Edge sampling offset in pixels, used directly |
| Fresnel highlight | 78% | 0–100% | Directional highlight, bright rim and dispersion strength |
| Opacity | 50% | 0–100% | Glass fill density for this mode (same WebGL curve as above) |
| Corner radius | 18px | 0–32px | Card / panel corner-radius base for this mode |

### Input box (one pair per mode)

| Parameter | Default and range | Effect |
| --- | --- | --- |
| Input · Opacity | 50% for every mode; 0–100% | Fills only the composer; 0% reveals the original backdrop and 100% is an opaque white cover |
| Input · Blur | 18px (Layered backdrop), 8px (Edge refraction), 13px (Fresnel shader); 0–32px | 01: composer `backdrop-filter` blur radius; 02: composer SVG backdrop internal blur; 03: WebGL composer `u_inputBlur` |

### Reply content (shared by all three modes)

| Parameter | Default | Range | Effect |
| --- | --- | --- | --- |
| Reply opacity | 31% | 0–100% | Assistant message card fill as a fraction of its full scale (0.26 light / 0.58 dark) |
| Reply blur | 0px | 0–40px | `backdrop-filter` blur of assistant message cards |

## Compatibility

- DSH `>= 0.2.2-rc.2 < 0.4.0-0`.
- Fresnel shader needs WebGL; Layered backdrop's CSS look always remains available, and Edge refraction does not depend on WebGL.
- Uses the `settings.section` client UI slot; when the slot is unavailable it falls back to a floating “玻璃” button in the bottom-right corner.
- Coexistence: other appearance plugins (skin center, `dsh-claude-style`, or any bundle that redefines `--dsw-alias-*` / paints its own opaque surfaces) win over this theme because their rules load later and carry their own tokens. The settings page detects them at runtime and lists every source it finds in a dismissible banner. Use one appearance theme at a time for the intended look.

## Development

```powershell
npm run theme    # regenerate src/theme.css from the skin source
npm run build    # inline theme.css + presets + client logic into lib/client.js
npm test         # manifest / structure self-check (manifest.test.mjs)
node --test tests/manifest.test.mjs tests/smoke.test.mjs tests/glass-contrast.test.mjs   # all tests
```

## License

MIT
