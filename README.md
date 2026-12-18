<div align="center">

<img src="https://raw.githubusercontent.com/bacon-delight/vue-ecosphere/main/public/logo.png" width="88" alt="Ecosphere hummingbird logo" />

# Ecosphere for React

**Calm interfaces for data-heavy work.**<br />
The Ecosphere Design System for React: built on minimalism and inspired by Scandinavian
architecture. Blue on cool slate, quiet surfaces, and figures that never shift.

[![npm](https://img.shields.io/npm/v/react-ecosphere?style=flat-square&color=1d57a6&label=npm)](https://www.npmjs.com/package/react-ecosphere)
[![CI](https://img.shields.io/github/actions/workflow/status/bacon-delight/react-ecosphere/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/bacon-delight/react-ecosphere/actions/workflows/ci.yml)
[![License](https://img.shields.io/npm/l/react-ecosphere?style=flat-square&color=4b6584)](LICENSE)

[**Documentation**](https://ecosphere.dev) · [Quick start](#quick-start) · [From Vue to React](#from-the-vue-api-to-react) · [Changelog](CHANGELOG.md)

</div>

## One design system, two frameworks

Ecosphere ships as two packages with the same 97 components, the same props, the same markup and
the same stylesheet:

| | Package | Repository |
|---|---|---|
| Vue 3.5+ | [`vue-ecosphere`](https://www.npmjs.com/package/vue-ecosphere) | [bacon-delight/vue-ecosphere](https://github.com/bacon-delight/vue-ecosphere) (and the docs) |
| React 18.2+ / 19 | [`react-ecosphere`](https://www.npmjs.com/package/react-ecosphere) | this repository |

The docs at [ecosphere.dev](https://ecosphere.dev) cover both: switch the framework at the top of
any page to see React examples and the React API.

## Quick start

```sh
npm install react-ecosphere
```

Import the stylesheet once, and mount the toaster (and the confirm host, if you use `useConfirm`)
near the root:

```tsx
// main.tsx
import { createRoot } from "react-dom/client";
import "react-ecosphere/styles.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(<App />);
```

```tsx
// App.tsx
import { useState } from "react";
import { EcoButton, EcoConfirmHost, EcoTextField, EcoToaster, useToast } from "react-ecosphere";

export default function App() {
	const [email, setEmail] = useState("");
	const toast = useToast();
	return (
		<>
			<EcoTextField value={email} onChange={setEmail} label="Email" required hint="We'll send the receipt here." />
			<EcoButton variant="primary" icon="send-plane-line" onClick={() => toast.success("Receipt sent")}>
				Send receipt
			</EcoButton>
			<EcoToaster />
			<EcoConfirmHost />
		</>
	);
}
```

Fonts (Google Sans, Fraunces) and the RemixIcon set ship inside the stylesheet: add no CDN links.

**Next.js, Remix and other server renderers:** every component renders on the server, and the
bundle is marked `"use client"`, so you can import components straight into Server Components
pages.

## From the Vue API to React

The docs show each component's API in the framework you pick. The translation is mechanical:

| vue-ecosphere | react-ecosphere |
|---|---|
| `v-model="x"` | `value={x} onChange={setX}` (the callback receives the value) |
| `v-model:open="open"` | `open={open} onOpenChange={setOpen}` |
| a model that also works unbound | `defaultValue` / `defaultOpen` for uncontrolled use |
| `@row-click="fn"` | `onRowClick={fn}` (same arguments) |
| default slot | `children` |
| `#footer` | `footer={<…/>}` |
| `#actions="{ item }"` | `renderActions={({ item }) => <…/>}` |
| `#cell-name="{ row }"` | `renderCell={{ name: ({ row }) => <…/> }}` |
| `class` / `style` / attributes | `className` / `style` / attributes, on the same element |
| `useToast()`, `useConfirm()` | the same hooks, with the same options |
| `useFillHeight(el, () => mode)` | `useFillHeight(ref, mode)`: a ref (or the element) and the mode itself |

Components around a native control (buttons, links, inputs) forward their `ref` to it.

## Theming

Override custom properties after the stylesheet, in one place:

```css
:root {
	--accent: #1d57a6;
}
```

Every accent state derives from the accent family tokens. The tokens are in
`react-ecosphere/tokens.json`.

## Use with AI agents

The [Ecosphere skill](https://github.com/bacon-delight/ecosphere-skill) teaches Claude Code,
Codex and ChatGPT the components, props and rules for both packages:

```text
/plugin marketplace add bacon-delight/ecosphere-skill
/plugin install ecosphere@ecosphere
```

Cursor, VS Code and other MCP agents can load it from [Agensi](https://www.agensi.io/skills/ecosphere-build-vue-react-ui-with-a-design-system). See
[Build with AI agents](https://ecosphere.dev/docs/guide/ai-agents) for every option.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Components, CSS and docs start in
[vue-ecosphere](https://github.com/bacon-delight/vue-ecosphere); this repository ports them to
React, and parity tests check that both render the same markup.

## License

[MIT](LICENSE)
