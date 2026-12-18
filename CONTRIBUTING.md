# Contributing to react-ecosphere

react-ecosphere is the React edition of the Ecosphere Design System. The design system itself
lives in [vue-ecosphere](https://github.com/bacon-delight/vue-ecosphere): its stylesheet, tokens,
fonts, design notes and the docs at [ecosphere.dev](https://ecosphere.dev). This package renders
**the same markup** as vue-ecosphere for the same inputs and ships vue-ecosphere's stylesheet
unchanged, so a component looks and behaves the same in both frameworks.

## What lives where

| Change | Repository |
|---|---|
| A new component, prop, or look (CSS, tokens, fonts) | vue-ecosphere first, then port it here |
| A React-only bug (hooks, refs, SSR, React 18/19) | here |
| Docs and examples (Vue and React snippets) | vue-ecosphere (`src/docs/pages/…`) |

Versions: **major.minor match** vue-ecosphere's (1.1 here implements vue-ecosphere 1.1's
components and API). Patch releases are independent. `vue-ecosphere` is a pinned devDependency:
the build copies its `dist/ecosphere.css`, `dist/fonts/` and `dist/tokens.json`, and the parity
tests render its components.

## Layout

```
src/lib/
  components/<group>/Eco<Name>.tsx   one component per file, same group and name as in vue-ecosphere
  components/<group>/index.ts        the group's exports (components, hooks, types)
  components/<group>/types.ts        the group's exported types, same names as vue-ecosphere's
  hooks/                             useEcoId, useFillHeight
  internal/                          cx, useControllableState, Portal, useIsClient, inert, overlay, useScrollable
  types.ts                           IconName, StatusTone, ToastTone, EcoOption
tests/
  <group>.spec.tsx                   behaviour tests (Testing Library), ported from vue-ecosphere's tests
  parity/<group>.tsx                 Vue ↔ React parity cases
  pending/<group>.ts                 vue-ecosphere exports not yet ported
```

## Porting a component from vue-ecosphere

Read the Vue SFC (`src/lib/components/<group>/Eco<Name>.vue` in vue-ecosphere) and its docs page.
Then:

1. **Same markup.** Render the same elements, classes, attributes, ARIA and text, in the same
   order, for the same inputs. Never add a class, an inline style or CSS of your own: the stylesheet
   is vue-ecosphere's. If the markup needs something the stylesheet lacks, vue-ecosphere is wrong
   too: fix it there first.
2. **Same props.** Same names (camelCase), same defaults, same types; copy the doc comments.
   Reuse the shared types (`IconName`, `EcoOption`…) and export the group's types under
   vue-ecosphere's names.
3. **v-model → controlled props.**
   - `v-model` (`modelValue`) → `value` + `onChange(value)`. `onChange` gets the **value**, not an
     event.
   - `v-model:foo` → `foo` + `onFooChange(foo)`.
   - Where the Vue model also works unbound (`defineModel` with a default, or a local fallback),
     accept `defaultValue` / `defaultFoo` too, via `useControllableState(value, default, onChange)`.
4. **Events → callbacks.** `emit("foo-bar", a, b)` → `onFooBar?.(a, b)`, same arguments.
   Native events Vue passes through to the root (`@click` on a button) are plain React props.
5. **Slots → props.**
   - Default slot → `children`; a scoped default slot → `children` as a function of the scope.
   - `#foo` → `foo?: ReactNode`. A prop that a slot overrides (`label` vs the default slot) stays:
     `children ?? label`.
   - Scoped `#foo="{ a }"` → `renderFoo?: (scope: { a }) => ReactNode`.
   - A slot family `#cell-<key>` → `renderCell?: Record<string, (scope) => ReactNode>`.
6. **Attribute fallthrough.** Where Vue's root takes `class`, `style` and other attributes, accept
   `className`, `style` and `...rest` HTML attributes on the same element (extend the element's
   `HTMLAttributes`, minus the props you redefine), merging `className` after the component's own
   classes with `cx(…)`. With `inheritAttrs: false`, spread them where Vue binds `$attrs`.
7. **Refs.** Components around a native control (button, link, input, textarea) forward their
   ref to it with `forwardRef`. `defineExpose({ focus })` → `forwardRef` + `useImperativeHandle`
   with the same method names.
8. **Teleport → `<Portal>`** (internal): client-only `createPortal` into `document.body`. It renders
   nothing on the server, as a teleport does.
9. **Lifecycle.** Keep the Vue component's state machine and timings (`STATE_MS`, delays, focus
   order) exactly: `watch` → `useEffect`, `nextTick` → an effect after the state that renders the
   node, `onBeforeUnmount` → effect cleanup. Clear every timer and listener on unmount.
   The overlay helpers (`useModalOverlay`, `useOutsideClick`, `focusables`, `moveFocus`,
   `nextFrame`, `STATE_MS`) are in `internal/overlay.ts`.
10. **ids** come from `useEcoId(prefix)` (React's `useId`, made safe for `url(#…)` and selectors).
11. **SSR.** Nothing touches `window` or `document` during render; do it in effects. The bundle
    carries `"use client"`, so files need no directive.
12. **React 18.2 and 19.** No `use()`, no ref-as-a-prop, no `<form action>`. For `inert`, spread
    `{...inert(on)}` from `internal/attrs`.
13. **Shared state.** `useToast` / `useConfirm` keep vue-ecosphere's API: a module-level store read
    with `useSyncExternalStore` by the host component (`<EcoToaster />`, `<EcoConfirmHost />`).

## Done means

- The component is exported from its group's `index.ts` with its `Props` type, and removed from
  `tests/pending/<group>.ts`.
- `tests/parity/<group>.tsx` has cases for its main states (variants, sizes, empty, disabled,
  open, selected…). Server mode by default; `mode: "client"` for portals and effects.
- `tests/<group>.spec.tsx` covers its behaviour, ported from vue-ecosphere's tests: keyboard,
  ARIA, callbacks, controlled and uncontrolled use.
- `npm run type-check && npm test && npm run build:lib` pass.

## Reporting a bug or accessibility gap

Open an issue or a pull request: both have templates. Reproduce with the smallest generic Eco markup, and cite the WCAG success criterion for an accessibility gap.

AI agents report here too, through the [Ecosphere skill](https://github.com/bacon-delight/ecosphere-skill), and only after their user agrees. They end the body with the line `Reported by an AI agent`, and a workflow labels those reports `agent-reported` so they can be triaged together (`is:open label:agent-reported`). Review them like any other contribution: nothing merges on its own.

## Releasing

1. Release vue-ecosphere first when the stylesheet or API changed, then pin the `vue-ecosphere`
   devDependency to that version (`npm install -D -E vue-ecosphere@<version>`).
2. Bump `version` in package.json (major.minor = vue-ecosphere's), add a CHANGELOG entry, merge to
   `main`.
3. Publish a GitHub Release `v<version>`. [release.yml](.github/workflows/release.yml) checks that
   nothing is pending, then publishes to npm with provenance and tells the Ecosphere skill to sync.
   If that version is already on npm (the first release was published by hand, because npm needs
   the package to exist before it accepts a trusted publisher), it skips the publish and only tells
   the skill.
