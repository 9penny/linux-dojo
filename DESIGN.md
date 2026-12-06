# Linux Dojo · Visual Constitution

> Art direction: **墨 · 纸 · 朱印**: sumi ink, washi paper, a vermilion hanko seal.
> The look should feel calm and focused, like a well-kept dojo, a good terminal and a printed manual. Avoid anything that reads as a SaaS dashboard.
> The default polarity is **dark** (warm ink). Light mode is warm paper. Both meet WCAG AA.

| Source of truth | Path |
|---|---|
| Token sheet (machine-importable) | [`src/styles/tokens.css`](./src/styles/tokens.css) |
| Tailwind v4 bridge + utilities + keyframes | [`src/index.css`](./src/index.css) |
| Exemplar · header chrome | [`src/components/DojoHeader.tsx`](./src/components/DojoHeader.tsx) |
| Exemplar · mission card | [`src/components/MissionCard.tsx`](./src/components/MissionCard.tsx) |
| Exemplar · workspace shell, stage stubs, keycaps, semantic legend | [`src/App.tsx`](./src/App.tsx) |

**Rule zero:** components never contain raw hex, rgb or px font sizes. Use Tailwind utilities that map to tokens (`bg-surface`, `text-ink-2`, `text-sem-directory`, `bg-vim-insert`, `shadow-e2`) or `var(--token)`.

---

## 1. Color tokens

All values are defined in `tokens.css` under `:root, [data-theme='dark']` and `[data-theme='light']`. The Tailwind names come from the `@theme inline` block in `index.css`. Contrast figures are the **worst case across all four surfaces** (canvas, surface, raised, sunken).

### 1.1 Surfaces & lines

| Token | Tailwind | Dark | Light | Use |
|---|---|---|---|---|
| `--bg-canvas` | `bg-canvas` | `#11100e` | `#f3efe6` | App background, header |
| `--bg-surface` | `bg-surface` | `#181714` | `#faf8f3` | Cards, visualizer pane, drawer |
| `--bg-raised` | `bg-raised` | `#201e1a` | `#ffffff` | Toolbars, inline code, active toggles |
| `--bg-sunken` | `bg-sunken` | `#0b0a09` | `#ebe6da` | Terminal and editor wells |
| `--bg-hover` / `--bg-active` | `bg-hover` / `bg-active` | `#26241f` / `#2e2b25` | `#ece7dc` / `#e3ddcf` | Interactive states |
| `--bg-overlay` | `bg-overlay` | ink 72% | ink 36% | Drawer scrim |
| `--border-hairline` | `border-hairline` | `#2a2722` | `#e2dccf` | Default 1px separators |
| `--border-default` | `border-line` | `#3a3630` | `#cfc7b6` | Controls, outlined buttons |
| `--border-strong` | `border-line-strong` | `#514b42` | `#a99f8b` | Unchecked checkbox, emphasis |

### 1.2 Ink

| Token | Tailwind | Dark | Light | Min contrast (dark / light) |
|---|---|---|---|---|
| `--ink-primary` | `text-ink` | `#ede8df` | `#1c1a17` | 13.6 / 13.9 |
| `--ink-secondary` | `text-ink-2` | `#b8b0a3` | `#4f4940` | 7.8 / 7.2 |
| `--ink-muted` | `text-ink-3` | `#8e8679` | `#6e665a` | 4.6 / 4.5 |
| `--ink-inverse` | `text-ink-inverse` | `#11100e` | `#faf8f3` | On solid ok/accent fills |

`ink-3` is the floor. Never use opacity to make text dimmer than `ink-3`.

### 1.3 Brand & feedback

| Token | Tailwind | Dark | Light | Meaning |
|---|---|---|---|---|
| `--accent` | `text-accent` / `bg-accent` | `#f0714f` | `#b73a1f` | 朱 seal: brand, primary CTA, current item (5.7 / 4.6) |
| `--accent-ink` | `text-accent-ink` | `#1a0a05` | `#fffaf6` | Text on a solid accent background (6.6 / 5.6) |
| `--ok` | `*-ok` | `#8fcb7e` | `#2d6e2a` | Goal satisfied, progress |
| `--warn` | `*-warn` | `#e3ad55` | `#855400` | Hints, caution |
| `--danger` | `*-danger` | `#f2837a` | `#b0261b` | Destructive actions |
| `--info` | `*-info` | `#7fb4d8` | `#1e5a85` | Concept callouts |

Each feedback color has a `-soft` tint (8–12% alpha) for fills and a `-line` tint (~30% alpha) for borders. **Text always uses the solid token.** Do not put text in a tint color.

### 1.4 Linux semantic tokens (teach the mental model)

These follow GNU `LS_COLORS`, so what learners see here matches what they will see in a real Ubuntu terminal.

| Concept | Token | Tailwind | Dark | Light | Extra cue (never color alone) |
|---|---|---|---|---|---|
| stdout | `--sem-stdout` | `text-sem-stdout` | `#ddd6ca` | `#2a2621` | Plain text |
| stderr | `--sem-stderr` | `text-sem-stderr` | `#f2837a` | `#b0261b` | `animate-nudge`, error sound |
| prompt `user@host` | `--sem-prompt` | `text-sem-prompt` | `#8fcb7e` | `#2d6e2a` | Semibold |
| prompt cwd | `--sem-path` | `text-sem-path` | `#7fb4d8` | `#1e5a85` | Semibold |
| directory | `--sem-directory` | `text-sem-directory` | `#7fb4d8` | `#1e5a85` | Semibold + trailing `/` |
| executable | `--sem-executable` | `text-sem-executable` | `#8fcb7e` | `#2d6e2a` | Semibold + `*` suffix in tree |
| archive (`.tar.gz`, `.zip`) | `--sem-archive` | `text-sem-archive` | `#e8866a` | `#a3361c` | Box glyph in tree |
| hidden (dotfile) | `--sem-hidden` | `text-sem-hidden` | `#8e8679` | `#6e665a` | Leading `.`, recedes |
| symlink | `--sem-symlink` | `text-sem-symlink` | `#6cc4bc` | `#1d6b65` | `→ target` |
| cursor | `--sem-cursor` | `caret-[var(--sem-cursor)]` | `#ede8df` | `#1c1a17` | Block, `animate-cursor` |
| selection | `--sem-selection` | `::selection` | ochre 26% | ochre 18% | n/a |

### 1.5 Vim modes

Each mode chip is a solid fill with `text-vim-mode-ink` and **always shows the mode name** (`-- INSERT --`). Use the same color for the editor's cursor and status line.

| Mode | Tailwind | Dark | Light | Chip contrast | Mnemonic |
|---|---|---|---|---|---|
| NORMAL | `bg-vim-normal` | `#7fb4d8` | `#1e5a85` | 8.5 / 7.4 | Calm blue: you are navigating |
| INSERT | `bg-vim-insert` | `#8fcb7e` | `#2d6e2a` | 10.0 / 6.2 | Green: text is flowing |
| VISUAL | `bg-vim-visual` | `#e3ad55` | `#855400` | 9.4 / 6.4 | Ochre highlighter: selecting |
| COMMAND | `bg-vim-command` | `#f0714f` | `#b73a1f` | 6.5 / 5.8 | Vermilion seal: you are giving an order |

### 1.6 Keycaps

`--key-face`, `--key-face-hover`, `--key-rim`, `--key-edge`, `--key-legend`. Apply them with the `.kbd` utility (§5).

---

## 2. Typography

| Role | Family token | Size | Weight | Leading | Notes |
|---|---|---|---|---|---|
| UI / Latin | `--font-sans` (Inter → Noto Sans SC) | 14px `text-sm` | 400–600 | 1.45 | `cv11 ss01`, tabular-nums globally |
| CJK prose | `--font-prose-stack` (Noto Sans SC first) → `font-prose`, `.prose-zh` | 15px `text-base` | 400 | **1.75** | `line-break: strict`, `text-wrap: pretty` |
| Code / terminal | `--font-mono` (JetBrains Mono) | 14px | 400–600 | 1.6 | Ligatures **off** so learners see `--` and `->` literally |
| Eyebrow | `.eyebrow` | 11px `text-2xs` | 500 | n/a | Mono, uppercase, 0.08em tracking, `ink-3` |
| Card title | n/a | 17px `text-md` | 600 | 1.25 | n/a |
| Level title | n/a | 22px `text-lg` | 600 | 1.25 | `tracking-tight`, `text-balance` |
| Solved banner | n/a | 28px `text-xl` | 600 | n/a | n/a |

Rules:
- Chinese body text is never smaller than 14px and never uses `italic` (CJK has no true italic).
- Mono is used for identifiers, numbers, paths, flags and level codes (`CH 01`, `2-3`, `04/55`). Display all counters with tabular figures.
- Shell words inside Chinese prose are wrapped automatically in `.code-inline` (see `renderShellText` in MissionCard), so curriculum text stays plain strings.
- `tokens.css` deliberately reuses Tailwind's names (`--font-sans`, `--font-mono`, `--text-*`, `--radius-*`, `--ease-out`). It is unlayered, so it overrides Tailwind's defaults. Do **not** redeclare these names inside `@theme inline`, because that would create a self-reference.

## 3. Spacing, layout, breakpoints

- **4px grid:** `--space-1` (4) through `--space-16` (64). Tailwind's default `p-1` = 4px is aligned with it.
- Card internal padding is 20px (`px-5`). Gaps between stacked panes are 16px (`gap-4`). The visualizer section rhythm is 32px (`gap-8`).
- Header height is `--header-h` (52px). Content max width is `--content-max` (1680px).
- Split: `--pane-left: 54%` / `--pane-right: 46%`, applied at `lg`.

| Breakpoint | Width | Behavior |
|---|---|---|
| base | < 640 | Single column; brand wordmark, progress pill and chapter name hidden |
| `sm` | ≥ 640 | Progress pill visible |
| `md` | ≥ 768 | Brand wordmark and divider visible |
| `lg` | ≥ 1024 | **Split pane 54/46**; the visualizer gets a left hairline instead of a top one; chapter short name shown in breadcrumb |
| `xl`+ | ≥ 1280 | No change; panes grow up to 1680px |

## 4. Borders, radii, elevation

- Separate things with **hairlines first**, shadows second. Each surface gets at most one shadow token.
- Radii: `xs 2` (chips, checkbox), `sm 4` (inline code, kbd, small buttons), `md 6` (icon buttons, CTA), `lg 10` (cards, terminal frame). `pill` is used only for the progress pill.
- Elevation: `shadow-e1` (1px ledge), `shadow-e2` (popover), `shadow-e3` (drawer). The largest blur radius is **24px**. Wells use `shadow-well` (inset 1px).
- Focus: 2px `--focus-ring` outline with a 2px offset on every focusable element. Never remove the outline without a visible replacement.

## 5. Interaction & tactile states

| Utility | Purpose |
|---|---|
| `.tactile` | 140ms color transitions plus a **1px press** (`translateY(1px)`) on `:active` |
| `.kbd` | Keycap with a 3px bottom edge; `:active` or `[data-pressed='true']` gives **2px travel** |
| `.kbd-lg` | 40px keycap for the shortcut trainer and Vim drills |
| `.kbd-pressed` | Forced pressed state (live key echo) |
| `.terminal-well` | Sunken mono surface for the terminal and editor |
| `.prose-zh`, `.eyebrow`, `.code-inline` | Typography primitives |

- Toggles (sound, theme) use `aria-pressed`. Disclosure controls use `aria-expanded`.
- Sound is **muted by default** (`soundEngine` enabled = false). The setting persists in `localStorage['dojo.sound']`.
- Theme persists in `localStorage['dojo.theme']` and is applied as `document.documentElement.dataset.theme`. `index.html` ships `data-theme="dark"` to avoid a flash.

## 6. Motion

| Token | Value | Use |
|---|---|---|
| `--dur-instant` | 80ms | Key and button press |
| `--dur-fast` | 140ms | Hover color |
| `--dur-base` | 200ms | Disclosure, check draw, theme crossfade |
| `--dur-slow` | 320ms | Enter (fade-up), check pop |
| `--ease-out` | `cubic-bezier(.2,.8,.2,1)` → `ease-dojo` | Default |
| `--ease-spring` | `cubic-bezier(.34,1.56,.64,1)` | **Check-pop only** |

Keyframes: `animate-fade-up` (4px rise), `animate-check-pop` + `animate-check-draw` (goal satisfied), `animate-seal` (過 stamp on solve), `animate-nudge` (stderr ±3px), `animate-cursor` (block cursor blink, `steps(1)`).
Animate only transform and opacity, keep everything under 450ms, and never loop anything other than the cursor. `prefers-reduced-motion` reduces all motion to 1ms.

## 7. Light / dark polarity rules

1. **Lightness flips, hue stays.** Each semantic token keeps its hue in both modes. Dark mode uses the light, desaturated tint; light mode uses the deep ink version. Both must reach ≥ 4.5:1 against every surface.
2. **The terminal is sunken in both modes.** `--bg-sunken` is always one step *darker* than the canvas. The terminal does **not** stay black in light mode.
3. Surface order is the same in both modes: canvas → surface → raised (raised is the lightest in light mode and the lightest of the dark steps in dark mode). Sunken is always below the canvas.
4. Shadows are black-based in dark mode and warm-brown-based (`rgb(60 50 35)`) in light mode. Never use pure-black shadows on paper.
5. Text on solid fills uses a dedicated `*-ink` token (`accent-ink`, `vim-mode-ink`, `ink-inverse`), never `white`.
6. Every new color token must be declared in **both** theme blocks and in the `@theme inline` bridge.

## 8. Canonical exemplar registry

| Pattern | File → symbol |
|---|---|
| Header bar, icon buttons, toggle a11y, progress pill | `src/components/DojoHeader.tsx` → `DojoHeader`, `IconButton` |
| Card anatomy, callout, checklist, hints, WSL badge, solved banner | `src/components/MissionCard.tsx` → `MissionCard`, `GoalRow`, `renderShellText` |
| Split-pane shell, state ownership, slot contracts | `src/App.tsx` → `App`, `recordCommand` |
| Terminal line coloring and prompt anatomy | `src/App.tsx` → `TerminalStageStub`, `PromptText`, `LINE_TONE` |
| Semantic legend, Vim mode chips, keycap rows | `src/App.tsx` → `VisualizerStageStub` |
| Drawer (dialog, scrim, Esc) | `src/App.tsx` → `ChapterDrawerStub` |

Slot contracts (marked `▸ SLOT` in `App.tsx`; replace the stubs with full components):
- `TerminalPane` / `EditorSandbox`: receive `shell: ShellState` and call `recordCommand(raw, nextState, lines: TerminalLine[])`. `App` owns `shell`, `executed` and `lines`, and computes `goalStatus` and `solved`.
- `VisualizerPane`: receives `kind = level.visualizer` and `shell`, and uses `shell.lastTouchedPaths` for highlights.
- `ChapterDrawer`: receives `currentId`, `completed: string[]`, `onSelect(levelId)` and `onClose()`.

## 9. Anti-slop prohibitions

1. **No purple, indigo or violet**, and no blue→purple or pink→orange gradients. **No gradients at all** except data bars.
2. No glassmorphism (`backdrop-blur`), no neon glows, no shadows with more than 24px blur, no colored drop shadows.
3. No cookie-cutter grids of identical icon+title+blurb cards. Use lists, tables and hairline rows instead.
4. No emoji as UI icons. Use Lucide icons at 1.75 stroke, sized 14–16px in chrome. The only glyphs allowed are the CJK seals 道 / 過.
5. No `rounded-full` on buttons or cards. Pills are reserved for the progress indicator.
6. No pure `#000` / `#fff` backgrounds in dark mode, and no `text-white` / `text-black`.
7. Never use color alone to carry meaning. Pair it with a label, glyph, weight or position (Vim mode names, `/` on directories, sr-only "已完成").
8. No centered marketing hero, no "Get started 🚀" copy. The product opens straight into the workspace.
9. No font ligatures in code, no proportional digits in counters, no Chinese text under 14px.
10. No bouncy or looping decorative animation. Spring easing is used only for check-pop.
11. No new hex values in components. Add a token in both polarities, or don't add it.
