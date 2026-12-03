// Library build: `npm run build:lib` → dist/
//   dist/react-ecosphere.{js,cjs}  components, with a "use client" banner (React Server Components)
//   dist/ecosphere.css             the stylesheet, copied from vue-ecosphere's build
//   dist/fonts/*.woff2             Google Sans, Fraunces, RemixIcon (referenced relatively)
//   dist/tokens.json               the design tokens
//
// The look has one source: the vue-ecosphere repository. Its built stylesheet, fonts and tokens
// are copied here from the pinned `vue-ecosphere` devDependency, whose major.minor must match
// this package's (both implement the same components and markup).
import { fileURLToPath, URL } from "node:url";
import { copyFileSync, cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { defineConfig, type Plugin } from "vite";
import dts from "vite-plugin-dts";

const require = createRequire(import.meta.url);
const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };

function stylesheet(): Plugin {
	return {
		name: "ecosphere-stylesheet",
		apply: "build",
		closeBundle() {
			const source = dirname(require.resolve("vue-ecosphere/package.json"));
			const vue = JSON.parse(readFileSync(join(source, "package.json"), "utf8")) as { version: string };
			const minor = (v: string) => v.split(".").slice(0, 2).join(".");
			if (minor(vue.version) !== minor(pkg.version))
				throw new Error(
					`vue-ecosphere ${vue.version} does not match react-ecosphere ${pkg.version}: pin the devDependency to the same major.minor.`,
				);
			const dist = join(source, "dist");
			if (!existsSync(join(dist, "ecosphere.css"))) throw new Error(`No stylesheet in ${dist}.`);
			const css = readFileSync(join(dist, "ecosphere.css"), "utf8").replace(
				/^\/\*![^*]*\*\/\n?/,
				`/*! react-ecosphere ${pkg.version} — Ecosphere Design System (stylesheet of vue-ecosphere ${vue.version}). MIT. Fonts: Google Sans, Fraunces (OFL-1.1), RemixIcon (Apache-2.0). */\n`,
			);
			writeFileSync("dist/ecosphere.css", css);
			cpSync(join(dist, "fonts"), "dist/fonts", { recursive: true });
			copyFileSync(join(dist, "tokens.json"), "dist/tokens.json");
		},
	};
}

export default defineConfig({
	publicDir: false,
	plugins: [
		dts({ tsconfigPath: "./tsconfig.build.json", include: ["src/lib"], entryRoot: "src/lib" }),
		stylesheet(),
	],
	build: {
		outDir: "dist",
		emptyOutDir: true,
		lib: {
			entry: fileURLToPath(new URL("./src/lib/index.ts", import.meta.url)),
			formats: ["es", "cjs"],
			fileName: (format) => (format === "es" ? "react-ecosphere.js" : "react-ecosphere.cjs"),
		},
		rollupOptions: {
			external: [/^react($|\/)/, /^react-dom($|\/)/],
			output: { exports: "named", banner: '"use client";' },
		},
	},
});
