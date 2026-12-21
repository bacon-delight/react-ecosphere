# Changelog

react-ecosphere follows vue-ecosphere's major.minor: the same components, props and markup.
Patch releases are independent.

## 1.13.2 — 2026-12-21

The same fix as [vue-ecosphere 1.14.1](https://github.com/bacon-delight/vue-ecosphere/pull/63). No
markup, prop or stylesheet change.

### Fixed

- **A menu inside a CSS container opens at its trigger.** An open menu, select or picker is fixed
  in place, measured from the ancestor that fixed-position descendants are placed against. That
  ancestor was guessed from styles, and any `container-type` one counted. Current Chrome does not
  place fixed descendants against a container, so a menu in a card that is a container opened up
  and to the left of its trigger, by the card's place on the page, and did not follow it when the
  page scrolled. The box is now measured, so it is right in every browser, and for whatever makes
  an ancestor hold fixed descendants (a transform, layout containment, `content-visibility`).
- **A menu in an app shell stays clear of the sidebar.** A panel was kept inside the window, but
  the sidebar lies over the left of it: a right-aligned menu on a control near the left of the page
  opened half under the sidebar. Inside `EcoAppShell` the left limit is now the page area's edge.

## 1.13.1 — 2026-12-20

The stylesheet, markup and props of [vue-ecosphere 1.13.0](https://github.com/bacon-delight/vue-ecosphere/releases/tag/v1.13.0)
and [1.13.1](https://github.com/bacon-delight/vue-ecosphere/releases/tag/v1.13.1). (No react-ecosphere 1.13.0 was published:
this release carries both.)

### Fixed

- **A table in a flush card has one frame and room under the head**
  ([vue-ecosphere#60](https://github.com/bacon-delight/vue-ecosphere/issues/60)). `EcoCard flush`
  renders `card__body--flush` on the body (was `style={{ padding: 0 }}`), and so does
  `EcoTimetable card`. Through that class:
  - a table, data table or task list straight inside drops its own border and radius, and sits
    under a hairline;
  - the head keeps a 16px gap above it;
  - a plain table's columns line up with the head;
  - (1.13.1) a timetable's legend inside a flush card keeps the grid's 16px inset.
- **A dialog's header separates from a scrolled body.** `dlg__h` takes `is-scrolled` once
  `dlg__body` is scrolled, and the flag resets when the dialog reopens.
  ([vue-ecosphere#58](https://github.com/bacon-delight/vue-ecosphere/issues/58))
- **`EcoNumberField` no longer silently clamps a typed figure outside `min`/`max`.** The figure stays
  as typed, the input is `aria-invalid`, and the field shows a range error in the hint's place. A
  figure above a non-negative `max` is flagged at once; one below `min` once the field is left.

### Added

- `EcoNumberField` `clamp` (pull a figure to the nearest bound on blur, as before) and `rangeError`
  (custom range message; `error` still wins).

### Changed

- `EcoCard flush` no longer writes an inline `padding: 0`; a `bodyStyle` is passed through as is.
- Tests: parity cases for the range error, `rangeError`, `clamp` and caller error; NumberField and
  Dialog behaviour tests ported from vue-ecosphere; the flush card asserts the class; stylesheet
  checks for the flush-card and legend rules.

## 1.12.3 — 2026-12-20

The stylesheet of [vue-ecosphere 1.12.3](https://github.com/bacon-delight/vue-ecosphere/releases/tag/v1.12.3)
(and of 1.12.1 and 1.12.2 before it), and vue-ecosphere 1.12.2's `useFillHeight` fix. No markup or
props change.

### Fixed

- **A card, table or data table that does not fill keeps its own height.** `useFillHeight` took
  `height` and `min-height` off its element every time it fitted, fill or not, so an inline style on
  an `EcoCard` (`style={{ minHeight: 240 }}`) was wiped on mount. It now remembers the element,
  property and inline value it replaced, only ever removes the height it set itself, and puts back
  the value it replaced when `fill` goes off.
- **A card rendered through a component keeps working with `fill`.** With `tag={Link}` the card's
  ref is whatever the component hands it: a forwarded ref gives the anchor, which fills; a ref with
  no element behind it (a class component's instance, or no ref at all) is left alone.
- From the stylesheet (1.12.1): a card's head actions stay together at the right and the title is
  centred on them (also `EcoStat`'s head); a table under text in a card body keeps the body's 16px
  gap; `EcoSegmented` never stretches (`width:fit-content`).
- From the stylesheet (1.12.3): a squeezed table no longer breaks a short name word by word.
  `.table__t` and `.table__s` keep a measure of their own (`width:max-content`, `max-width` 12em
  and 14em, `overflow-wrap:anywhere`), so a short name stays on one line and only longer text
  wraps. `.table__t` is now an `inline-block`; a link name (`link table__t`) stays `inline-flex`.
- Tests: the two vue-ecosphere 1.12.2 fill-height cases (a card whose tag is a component, a card's
  own height), and stylesheet checks for the 1.12.1 and 1.12.3 rules.

## 1.12.0 — 2026-12-20

The components and stylesheet of [vue-ecosphere 1.12.0](https://github.com/bacon-delight/vue-ecosphere/releases/tag/v1.12.0):
`user` can sit in the sidebar foot even with a topbar.

### Added

- **`EcoAppShell` takes `userPlacement`** (`"auto" | "sidebar" | "topbar"`, default `"auto"`), which
  decides where the `user` prop goes. `auto` is today's behaviour (the sidebar foot with
  `topbarStyle="none"`, the topbar otherwise); `sidebar` always renders it in `.sidebar__me` beside
  the rail button and never in the topbar; `topbar` always renders it in the topbar. Same markup and
  classes as before. Tests for all three values and two parity cases.

## 1.11.0 — 2026-12-20

The components and stylesheet of [vue-ecosphere 1.11.0](https://github.com/bacon-delight/vue-ecosphere/releases/tag/v1.11.0):
an account menu for the app shell, and a sidebar whose nav scrolls.

### Added

- **`EcoAccountMenu`**, the signed-in user's control for `EcoAppShell`'s `user` prop: one compact
  row (small avatar, name over a muted detail, a trailing chevron) that opens an `EcoMenu` of
  `items`, headed by the name and detail or the `head` prop. Props: `name`, `detail`, `src`,
  `initials` (the first letters of the first two words of `name` by default), `items`, `label`
  (`Account, <name>` by default), `onSelect(value)`. Same markup and classes as vue-ecosphere; in the
  rail only the avatar shows.
- Tests: the component and parity cases for it.

### Fixed

- From the stylesheet: only the app shell's sidebar nav scrolls, so the brand and the foot (the
  account and the rail button) stay reachable when the navigation is taller than the window.

## 1.10.1 — 2026-12-20

The stylesheet of [vue-ecosphere 1.10.1](https://github.com/bacon-delight/vue-ecosphere/releases/tag/v1.10.1).

### Fixed

- **A donut with one slice at 100% shows no divider lines.** `donutPath` drew a full ring as two
  half rings, whose radial edges at 12 and 6 o'clock took the slice's stroke. A full ring is now one
  path of two whole circles (outer clockwise, inner counter-clockwise) with no radial edge, as in
  vue-ecosphere. Partial slices are unchanged. Tests: the path, the component and a parity case.

## 1.10.0 — 2026-12-20

The components and stylesheet of [vue-ecosphere 1.10.0](https://github.com/bacon-delight/vue-ecosphere/releases/tag/v1.10.0):
a padded card footer.

### Added

- **`EcoCard` pads its `footer`.** It renders inside `div.card__foot` (only when a footer is
  given): the body's 20px side and bottom inset, no top padding, and its children in a wrapping row
  with a 12px gap, so a button or link there no longer sits flush against the card's edges.
- **`flushFooter` prop.** Keeps the old edge-to-edge footer for a bar that brings its own padding,
  such as `EcoPagination form="bar"`; the wrapper takes `card__foot--flush`.
- Tests: the wrapper's markup and order, its absence without a footer, the flush variant, and
  parity cases for a footer action and a flush footer.

### Changed

- A card with a `footer` gains the `card__foot` wrapper in its markup. A footer that is a bar with
  its own padding needs `flushFooter` to look as before.

## 1.9.1 — 2026-12-19

The stylesheet of [vue-ecosphere 1.9.1](https://github.com/bacon-delight/vue-ecosphere/releases/tag/v1.9.1).

### Fixed

- **A table cell's name wraps.** A long name (`table__t`) in a `table--nowrap` table, such as
  "Bright Futures Montessori & Kindergarten Trust" in a nine-column table, forced its column wide
  and pushed the table into sideways scroll at 1440px. `table__t` is now `white-space:normal`, as
  the secondary line already was. A table that fits is unchanged; figures, headers and other cells
  stay on one line.

## 1.9.0 — 2026-12-19

The components and stylesheet of [vue-ecosphere 1.9.0](https://github.com/bacon-delight/vue-ecosphere/releases/tag/v1.9.0):
a card subtitle, and card, empty state, table, list row and area chart fixes.

### Added

- **`EcoCard` takes a `subtitle`** (`ReactNode`): one muted line under the title, `p.card__sub`,
  inside the head's text block, after the title and before `head`. It works with or without an
  eyebrow, and a subtitle alone is enough to render the head. Use it for a sentence about what the
  card is for, and keep the eyebrow to a short label. Without a subtitle the head's markup is
  unchanged.
- Tests: the subtitle's markup, parity cases for a subtitle with a title, with an eyebrow, head and
  actions, alone and as a node, a parity case and a check that the area chart's curve stays between
  the baseline and its peak, and stylesheet checks for the fixes below.

### Fixed

- **`EcoAreaChart`'s curve no longer overshoots.** `smoothPath` is now monotone cubic interpolation
  (Fritsch–Carlson, as d3's `curveMonotoneX`) instead of Catmull–Rom, which dipped below the
  baseline (`[0, 0, 0, 0, 5]` drew under the zero line) and could rise above a peak. Each piece of
  the curve stays between its two points; the points and the area's baseline are unchanged.
- From the stylesheet:
  - **An eyebrow over a card title has room**: a 6px gap (`.card__head .eyebrow + .card-title`).
  - **A stat inside a card body is no longer padded twice**: any `card__head` inside a card body
    is flush (`.card__body :not(.card) > .card__head`), so `<EcoCard><EcoStat /></EcoCard>` lines
    up with the card's title; a nested `EcoCard`'s own head keeps its padding.
  - **An empty state inside a card body or a data table is compact** (40px and 32px of padding,
    the 72px icon well, an 18px headline), so it no longer outranks the container's title. A
    page-level empty state keeps its full size.
  - **A table cell's secondary line (`table__s`) wraps** inside its column in a `table--nowrap`
    table instead of widening it; the name, figures and headers stay on one line.
  - **A list of rows in a narrow container takes the narrow layouts.** `EcoListRows` (`.listrows`)
    is an inline-size container: at 720px and below the preview drops out, at 520px and below the
    rows stack, the title over a wrapping subtitle, as in a narrow window. The app shell's split
    list still answers to the window only. A list of rows takes its width from its container, so
    give it one in a shrink-to-fit box (a flex row item with no width, an inline-block).

## 1.8.0 — 2026-12-19

The components and stylesheet of [vue-ecosphere 1.8.0](https://github.com/bacon-delight/vue-ecosphere/releases/tag/v1.8.0):
bar list rows that route, and task row titles that wrap.

### Added

- **`EcoBarList` items take `to`.** `BarListItem.to` (`NavTarget`: a path string or a route
  object), with the new `as` prop on `EcoBarList` (your router's link component, react-router's
  `Link`), renders the item's name through that component with its `to`, as `as` works on
  `EcoTabs` and `EcoProgressSteps`: an `a.barlist__n` that navigates client-side. It takes
  precedence over `href`. Without `as`, `href` or a string `to` is a plain link and an object
  leaves the name as text. `href` is unchanged, and an item with neither is not a link.
- Tests: the bar list's link behaviour (a `to` row through `as`, `href` unchanged, a row with
  neither, `to` without `as`), a parity case for `to` without a router, and a stylesheet check for
  the task row title.

### Fixed

- From the stylesheet: **a long `EcoTaskRow` title wraps instead of running under the row's
  actions.** The title (`taskrow__t`) shrinks with its column (`flex:0 1 auto`, `min-width:0`) and
  wraps, breaking a long unbroken name where it must (`overflow-wrap:anywhere`).

## 1.7.0 — 2026-12-19

The components and stylesheet of [vue-ecosphere 1.7.0](https://github.com/bacon-delight/vue-ecosphere/releases/tag/v1.7.0):
a heatmap.

### Added

- **`EcoHeatmap`**: one amount across two categories, such as requests by weekday and hour. Props
  `rows` and `columns` (the header labels), `values` (`rows.length` × `columns.length` numbers),
  `ariaLabel` (the grid's accessible name, default `"Heatmap"`, as on the other charts) and `format`
  (the figure in the tooltip and in each cell's name). A CSS grid of cells with the row and column
  headers shown, shaded on the chart ramp in five steps: zero takes the empty step (`--p0`), and the
  distinct values above zero (each counted once, however many cells hold it) are split by quartile
  into steps 1–4 (`--p2`…`--p5`); the largest value always takes step 4. The grid is `role="grid"`
  and one tab stop (arrow keys, Home and End, Ctrl+Home and Ctrl+End); each cell is a `gridcell`
  named "<row> <column>: <value>", and the cell under the pointer or focus opens a chart tooltip. A
  row of values that does not match `columns` (or a missing row) warns in the console
  (`[react-ecosphere] EcoHeatmap: …`) and never throws: its missing cells render blank, never as
  zero. `className`, `style` and other attributes land on the root (`heatmap`).
- From the stylesheet: the `heatmap` classes, and a grid that scrolls sideways inside its own box
  once its cells reach 18px, never the page.
- Tests: the heatmap behaviour tests ported from vue-ecosphere's charts spec, and parity cases for
  a full week by hour, every step, tied low counts, an all-zero grid, ragged and missing rows, no
  rows and a mounted grid.

## 1.6.0 — 2026-12-18

The components and stylesheet of [vue-ecosphere 1.6.0](https://github.com/bacon-delight/vue-ecosphere/releases/tag/v1.6.0):
accessibility, touch and phone-layout fixes, menus that float over the tables and dialogs that hold
them, and tables that fill the page.

### Added

- **Tables that fill the page.** `EcoDataTable`, `EcoTable` and `EcoCard` take `fill`, for a screen
  that only shows that table or card. `EcoDataTable` takes the page down to the bottom of the window
  (never under 320px): its rows scroll inside the frame, the footer stays in view, and an empty
  state sits in the middle. `EcoTable` and `EcoCard` grow to the bottom when the page is short and
  grow past it with longer content.
- `useFillHeight(ref, mode)`, the hook behind `fill`, is exported with its `EcoFillMode` type
  (`"min" | "height" | false`). Pass a ref or the element; it returns `{ fit }`.
- `EcoTable` prop `scrollLabel` (default `"Table"`): the name of the table's scroll area when it has
  no `caption`.
- Tokens `text-danger` and `text-accent-hover`, beside the existing `text-accent` (stylesheet).

### Fixed

- **Menus are no longer cut off by the table or dialog that holds them.** An open select, menu,
  date or time picker is fixed in place over the page at its trigger: under it, or over it when
  there is more room above, with its list shortened when it fits neither way. It follows its
  trigger when anything scrolls. Its markup does not move, so focus, outside clicks and a dialog's
  focus trap work as before. Keeping the highlighted option in view scrolls only the list.
- Escape in an open select or menu inside a dialog closes the select, not the dialog.
- An open menu, picker or notifications panel that would leave the viewport is nudged back inside
  it, and again when the window is resized, so a phone never scrolls sideways (WCAG 1.4.10).
- **A list row and a row item are one real button (WCAG 4.1.2).** The title (`listrow__t`,
  `rowitem__n`) is a `<button>` whose hit area covers the row; it is described by the rest of the
  row and carries `aria-current` when `selected`. The row no longer nests its star, save and
  overflow buttons inside a `role="button"`.
- **Tree view: the row is the tree item.** `role="treeitem"` and its state sit on `tree__item`, named
  by what the row shows; the branch is its sibling (WCAG 2.5.3).
- **Names that contain what is shown (WCAG 2.5.3).** A searchable `EcoSelect` with nothing chosen is
  named by its label and placeholder, and an `EcoSelectButton` given only `aria-label` by that and
  the chosen option.
- `EcoDatePicker` and `EcoTimePicker` inputs are `role="combobox"`.
- **Scroll areas can be scrolled from the keyboard (WCAG 2.1.1).** While an `EcoTable` or the
  messages of an `EcoThread` overflow, the scroll area is a named tab stop.
- From the stylesheet: contrast of muted text and of accent and danger text in the dark theme
  (WCAG 1.4.3), target sizes (WCAG 2.5.8), touch hit areas and pagination on phones and tablets,
  select menus that fit their options (up to 360px), and phone layouts down to 320px. See
  [vue-ecosphere's changelog](https://github.com/bacon-delight/vue-ecosphere/blob/main/CHANGELOG.md#160--2026-12-18).

### Changed

- **Number field steppers sit side by side**, decrease then increase, with minus and plus icons.
- **Markup, for anyone who styles or tests against it.** `listrow` and `rowitem` no longer have
  `role="button"`, `tabindex` or handlers of their own; `listrow__t` and `rowitem__n` are `<button>`
  elements. In a selectable tree, `role="treeitem"` and its ARIA state moved from `tree__node` to
  `tree__item`, and the `<li>` is `role="none"`. A `className`, `onClick` or other attribute you
  pass to `EcoListRow` or `EcoRowItem` still lands on the row.
- **Types.** `EcoListRow` and `EcoRowItem` `onOpen` receives the title button's click,
  `MouseEvent<HTMLButtonElement>` (was the row's mouse or keyboard event); a native button turns
  Enter and Space into that click.
- CI: the agent-reports labeller runs on `pull_request` instead of `pull_request_target`, which GitHub
  blocks on public repositories by default, so it no longer fails at startup. Pull requests from forks
  are skipped, since their token can't add labels.

## 1.5.1 — 2026-12-18

The stylesheet of [vue-ecosphere 1.5.1](https://github.com/bacon-delight/vue-ecosphere/releases/tag/v1.5.1).

### Fixed

- **An account menu fits the no-topbar shell.** With `topbarStyle="none"`, `user` sits in the
  sidebar foot, which used to clip anything wider than its box, so a menu there was cut off. It no
  longer clips, and a menu in the sidebar foot opens upward instead of off the bottom of the screen.

## 1.5.0 — 2026-12-04

The app shell of [vue-ecosphere 1.5.0](https://github.com/bacon-delight/vue-ecosphere/releases/tag/v1.5.0).

### Changed

- `EcoAppShell`'s `topbarStyle` defaults to `inset`, the floating glass topbar, and is the
  recommended one. Pass `topbarStyle="static"` for the previous in-flow bar. Turn on
  `topbarAutoHide` only on the pages that need the room.

## 1.4.0 — 2026-12-04

The stylesheet and app shell of [vue-ecosphere 1.4.0](https://github.com/bacon-delight/vue-ecosphere/releases/tag/v1.4.0).

### Added

- `EcoAppShell` `topbarStyle`: `static` (default), `inset` or `island` (a floating glass topbar that
  lifts as the page scrolls, with no shadow), or `none` (no topbar on desktop; `user` sits in the
  sidebar foot beside the collapse button).
- `topbarAutoHide` hides a floating topbar while scrolling down and shows it on any scroll up;
  `scroller` points it at a scrolling container instead of the document.
- `user` prop: the signed-in user, after `topbarEnd` or in the sidebar with `topbarStyle="none"`.

### Fixed

- A free-form screen in the work area gets the page's top, right and bottom spacing, so it no
  longer starts flush under the topbar.

## 1.3.0 — 2026-12-04

The stylesheet of [vue-ecosphere 1.3.0](https://github.com/bacon-delight/vue-ecosphere/releases/tag/v1.3.0).
No component API changed.

### Added

- **Dark theme.** Set `data-theme="dark"` on the root element, or `data-theme="auto"` to follow the
  system setting. Every colour and elevation token has a dark value (`dark` in `tokens.json`).
- Tokens `--border-hover`, `--scrollbar`, `--veil-surface` and `--scrim-blur`.

### Changed

- The scrims behind dialogs, drawers, the compose modal and confirmations blur the page behind
  them, and the drawer's scrim covers the app shell's sidebar too.

### Fixed

- Avatars used as buttons or links no longer show the browser's button border.
- Disabled phone, OTP and search fields read as disabled (grey ground, muted text).
- A dialog without a body leaves space under its subtitle.

## 1.2.2 — 2026-12-03

Pinned to vue-ecosphere 1.2.2.

### Added

- `EcoDialog`: `alert` (default `false`) renders `role="alertdialog"`, for a dialog that interrupts to
  ask for a decision.

### Fixed

- `EcoTabs` (and the notification tabs): a row of tabs wider than its container scrolls sideways
  inside it instead of widening the page (stylesheet from vue-ecosphere 1.2.2).
- `EcoDialog`: the subtitle describes the dialog (`aria-describedby`), so it is read with the title.
- `useConfirm()` / `EcoConfirmHost`: a confirmation is an `alertdialog` described by its `text`.
- `EcoCheckbox` and `EcoSwitch`: a label with no hint is wrapped in a `<span>`, so inline links in it
  stay in one line of text instead of each becoming a row.

## 1.2.1 — 2026-12-03

Pinned to vue-ecosphere 1.2.1; the same bug fixes, with parity kept.

### Added

- `EcoTreeView`: `renderMore(node)` replaces the "show more" button of every branch that has `more`
  (vue-ecosphere's `#more` slot), e.g. with a link to the next page.

### Fixed

- Charts: the width observer follows the figure, so a chart that starts empty sizes itself once data
  arrives. Area, bar, diverging, line and step-line charts are one tab stop (roving tabindex): arrow
  keys, Home and End move between periods.
- `EcoLineChart`: a line's `<title>` names the period of its own last point, and the hover dot no
  longer doubles the end dot. Chart legends are keyed by position, so repeated names don't collide.
- `EcoRowGroup`: rows without `saved` show `aria-pressed="false"`.
- `EcoTreeView` (selectable): Enter and Space on a Retry or Show-more button stay with the button.
- `EcoTable`: the server render no longer writes an `indeterminate` attribute on select-all.
- `EcoFindings`: a passed `aria-labelledby` names the list instead of the default "Findings".
- `EcoLeaderRow`: `onClick` reaches the plain row too, not only the selectable button.
- `EcoListRow`: with a node `title`, the star and actions buttons are named by the title element.
- `EcoTimeline`: the group variant has a wrapper `div`, so `className` and other attributes land.
- `EcoNotifications`: closing returns focus to a `renderTrigger` button; the unread dot is
  `role="img"` so its "Unread" name is read.
- `EcoMenu`: no `aria-labelledby` pointing at a trigger that isn't rendered.
- `EcoSelectButton`: without a label, the menu is named by `aria-label` or by its trigger.
- `EcoSearchField`: the filter button's tooltip is `filterLabel`.
- `EcoTimePicker`: sections are labelled groups, unchosen options report `aria-selected="false"`, and
  the list has one tab stop.
- `EcoDatePicker`: a controlled `open` that starts or turns true sets the panel up on the chosen
  month and focuses the day, like the field's own button.
- `EcoFilterChips`: Clear filters calls `onFilterChange` for each filter it clears.
- `EcoTabs`: only the current tab carries `aria-controls`.
- `EcoAppShell`: a drawer that mounts open moves focus into it and closes on Escape.

## 1.2.0 — 2026-12-03

Matches vue-ecosphere 1.2.0: the stylesheet is copied from it, and the components carry its
additions and fixes.

### Added

- `EcoButton`, `EcoLink`, `EcoTabs` items and `EcoProgressSteps` steps take `to`. Pass your router's
  link component as `as` (react-router's `Link`), as on `EcoNavItem`: the link renders through it.
  Without `as`, a string `to` becomes the `href`. A disabled or loading button still renders a
  `<button>`. The router decides the current page: pass `aria-current="page"` to a button, and the
  current route's key as `EcoTabs`' `value` (routed tabs have no first-tab fallback).
- `EcoProgressSteps` (horizontal): `reachable` marks an upcoming step people may skip ahead to; with
  `href` or `to` it links too, keeping its number.
- `EcoDialog`: `closable` (default `true`). `false` drops the × and makes Escape and the scrim do
  nothing, for a dialog that must be answered.
- `EcoAppShell`: `contentTag` (`"main"` by default; `"div"` when the children render their own
  `<main>`).
- `EcoToast`: `live` (default `true`); `EcoToaster` sets it to `false`.

### Fixed

- `EcoAppShell`: the work area is a `<main>` landmark.
- `EcoToaster`: the always-present `.toasts` list is the `aria-live="polite"` region, so toasts are
  read out reliably; the toasts inside it are no longer `role="status"` regions of their own.
- Dialogs stack above an open drawer, and `.page` carries the right gutter (stylesheet).
- `EcoMeter` is a `role="meter"` with its value on the bar or ring, named by the ring's `label` or an
  `aria-label` / `aria-labelledby` you pass.
- `EcoNumberField`: a typed figure outside `min` / `max` is pulled back to the nearest bound on blur;
  text that is not a number reports `null` and sets `aria-invalid`; a fractional `step` uses
  `inputMode="decimal"`, and an `inputMode` you pass wins.
- `EcoTextField`, `EcoEmailField`, `EcoNumberField`, `EcoTextarea` and `EcoSwitch` merge an
  `aria-describedby` you pass after their own hint or error id.
- `EcoSearchField`: attributes other than `className` and `style` (`id`, `role`, `aria-*`, handlers)
  go to the `<input>`, so it can be a combobox's input; an `onKeyDown` that calls
  `preventDefault()` keeps Enter and Escape for itself. Its props type now extends the input's
  attributes.
- `EcoPhoneField` without `codes` shows the dial code as text (`phonefield__cc--fixed`) that
  describes the number, instead of a button that opened nothing.
- `EcoTimeline` (trail): a stage status shows its badge dot unless `dot` is `false`.

## 1.1.0 — 2026-12-03

First release: the Ecosphere Design System for React, matching vue-ecosphere 1.1.0.

- All 97 components, with vue-ecosphere's props and markup. Vue's `v-model` becomes controlled
  props (`value` / `onChange`, `foo` / `onFooChange`), emits become `on…` callbacks, and slots
  become `children`, ReactNode props and `render…` props.
- `useToast()` with `<EcoToaster />`, `useConfirm()` with `<EcoConfirmHost />`, and `useEcoId()`.
- The stylesheet (`react-ecosphere/styles.css`), fonts and `tokens.json`, identical to
  vue-ecosphere 1.1.0's.
- React 18.2 and 19; server rendering; `"use client"` for React Server Components.
- Parity tests render every component in both packages and compare the markup.

Where the React API is not the mechanical translation of the Vue one:

- `EcoCheckbox` and `EcoSwitch` take `checked` / `defaultChecked` / `onChange(checked)`.
- `EcoField` takes `htmlFor`; its props type is `EcoFieldComponentProps`.
- `EcoNavItem` renders a plain `<a>`; pass your router's link as `as` and set `active` from the
  router's match (there is no `exact`).
- Where Vue has a prop and a slot of the same name (a dialog's `title`, a toast's `action`), React
  has one ReactNode prop. `EcoSearchField`'s `#filter` slot is `filterButton`, and
  `EcoComposeModal`'s `#to` slot is `toField`.
- `useToast()` and `useConfirm()` can be called anywhere, not only in components.
