import { createElement, type ComponentType, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createApp, createSSRApp, h, nextTick, type Component } from "vue";
import { renderToString } from "vue/server-renderer";
import * as vueLib from "vue-ecosphere";
import * as reactLib from "../../src/lib";
import type { ParityCase } from "./types";

type Lib = Record<string, unknown>;

export function vueComponent(c: ParityCase): Component {
	const comp = (vueLib as Lib)[c.component];
	if (!comp) throw new Error(`vue-ecosphere has no export ${c.component}`);
	return comp as Component;
}

export function reactComponent(c: ParityCase): ComponentType<Record<string, unknown>> {
	const comp = (reactLib as Lib)[c.component];
	if (!comp) throw new Error(`react-ecosphere has no export ${c.component} (yet)`);
	return comp as ComponentType<Record<string, unknown>>;
}

function vueSlots(c: ParityCase): Record<string, (scope?: never) => unknown> {
	const slots: Record<string, (scope?: never) => unknown> = {};
	if (c.children !== undefined) slots.default = () => c.children;
	for (const [k, v] of Object.entries(c.slots ?? {})) slots[k] = () => v;
	return { ...slots, ...c.vueSlots };
}

export function reactElement(c: ParityCase) {
	const props: Record<string, unknown> = { ...c.props, ...c.slots, ...c.react };
	const kids = (c.reactChildren ?? c.children) as ReactNode;
	return kids === undefined ? createElement(reactComponent(c), props) : createElement(reactComponent(c), props, kids);
}

export function vueRoot(c: ParityCase) {
	const comp = vueComponent(c);
	const props = { ...c.props, ...c.vue };
	const slots = vueSlots(c);
	return { render: () => h(comp, props, slots as never) };
}

export async function renderVueServer(c: ParityCase): Promise<string> {
	return renderToString(createSSRApp(vueRoot(c)));
}

export function renderReactServer(c: ParityCase): string {
	return renderToStaticMarkup(reactElement(c));
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Mounts the Vue side in jsdom; returns document.body's HTML once it has settled, then unmounts. */
export async function renderVueClient(c: ParityCase): Promise<string> {
	const host = document.createElement("div");
	document.body.appendChild(host);
	const app = createApp(vueRoot(c));
	app.mount(host);
	await nextTick();
	await sleep(c.waitMs ?? 60);
	await nextTick();
	const html = document.body.innerHTML;
	app.unmount();
	document.body.innerHTML = "";
	document.body.removeAttribute("style");
	return html;
}

/** Mounts the React side in jsdom; returns document.body's HTML once it has settled, then unmounts. */
export async function renderReactClient(c: ParityCase): Promise<string> {
	const { render, act } = await import("@testing-library/react");
	const r = render(reactElement(c));
	await act(async () => {
		await sleep(c.waitMs ?? 60);
	});
	const html = document.body.innerHTML;
	r.unmount();
	document.body.innerHTML = "";
	document.body.removeAttribute("style");
	return html;
}
