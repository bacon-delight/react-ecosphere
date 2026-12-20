import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, useState } from "react";
import {
	EcoComposeModal,
	EcoConfirmHost,
	EcoDialog,
	EcoDrawer,
	EcoMenu,
	EcoNotice,
	EcoNotifications,
	EcoSpinner,
	EcoToast,
	EcoToaster,
	EcoTooltip,
	useConfirm,
	useToast,
	type EcoConfirmOptions,
	type EcoMenuHandle,
	type EcoMenuItem,
	type EcoNotification,
	type EcoNotificationTab,
} from "../src/lib";

/** Let effects, the next frame and short timers run (Vue tests' `flush`). */
const flush = () =>
	act(async () => {
		await new Promise((r) => setTimeout(r, 20));
	});
const q = <T extends Element = HTMLButtonElement>(sel: string) => document.querySelector<T>(sel)!;
const escape = () =>
	act(() => {
		document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
	});
const tab = (shiftKey = false) =>
	act(() => {
		document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey, bubbles: true, cancelable: true }));
	});

/* ── Menu ─────────────────────────────────────────────────────────────────── */

describe("EcoMenu", () => {
	const account: EcoMenuItem[] = [{ label: "Profile" }, { label: "Settings" }, { type: "separator" }, { label: "Sign out" }];

	function Host({ items = account, onSelect }: { items?: EcoMenuItem[]; onSelect?: (it: EcoMenuItem) => void }) {
		const [open, setOpen] = useState(false);
		return (
			<EcoMenu
				open={open}
				onOpenChange={setOpen}
				items={items}
				onSelect={onSelect}
				renderTrigger={({ attrs }) => (
					<button {...attrs} className="trigger" type="button">
						Account
					</button>
				)}
			/>
		);
	}

	it("opens from its trigger and closes on Escape, returning focus", async () => {
		render(<Host />);
		const menu = () => screen.getByRole("menu", { hidden: true });
		const trigger = q(".trigger");
		expect(menu().classList.contains("is-open")).toBe(false);
		expect(menu().getAttribute("aria-labelledby")).toBe(trigger.id);
		fireEvent.click(trigger);
		await flush();
		expect(menu().classList.contains("is-open")).toBe(true);
		expect(trigger.getAttribute("aria-expanded")).toBe("true");
		expect(trigger.getAttribute("aria-controls")).toBe(menu().id);
		expect(screen.getAllByRole("menuitem")).toHaveLength(3);
		expect(document.querySelector(".menu__sep")).not.toBeNull();
		const opts = () => document.querySelectorAll<HTMLElement>(".menu__opt");
		expect(document.activeElement).toBe(opts()[0]);

		fireEvent.keyDown(menu(), { key: "ArrowDown" });
		expect(document.activeElement).toBe(opts()[1]);
		fireEvent.keyDown(menu(), { key: "End" });
		expect(document.activeElement).toBe(opts()[2]);
		fireEvent.keyDown(menu(), { key: "ArrowDown" });
		expect(document.activeElement).toBe(opts()[0]);
		fireEvent.keyDown(menu(), { key: "ArrowUp" });
		expect(document.activeElement).toBe(opts()[2]);

		fireEvent.keyDown(menu(), { key: "Escape" });
		expect(menu().classList.contains("is-open")).toBe(false);
		expect(document.activeElement).toBe(trigger);
	});

	it("opens on ArrowUp at the last entry, and an action closes it and reports the item", async () => {
		const onSelect = vi.fn();
		render(<Host onSelect={onSelect} />);
		fireEvent.keyDown(q(".trigger"), { key: "ArrowUp" });
		await flush();
		const opts = document.querySelectorAll<HTMLElement>(".menu__opt");
		expect(document.activeElement).toBe(opts[2]);
		fireEvent.click(opts[1]);
		expect(onSelect).toHaveBeenCalledWith({ label: "Settings" });
		expect(q(".menu").classList.contains("is-open")).toBe(false);
		expect(document.activeElement).toBe(q(".trigger"));
	});

	it("closes without moving focus on Tab and on an outside pointer", async () => {
		render(<Host />);
		fireEvent.click(q(".trigger"));
		await flush();
		fireEvent.keyDown(q(".menu"), { key: "Tab" });
		expect(q(".menu").classList.contains("is-open")).toBe(false);

		fireEvent.click(q(".trigger"));
		await flush();
		const outside = document.createElement("button");
		document.body.appendChild(outside);
		outside.focus();
		fireEvent.pointerDown(outside);
		expect(q(".menu").classList.contains("is-open")).toBe(false);
		expect(document.activeElement).toBe(outside);
	});

	it("toggles checkbox entries without closing (controlled)", () => {
		function Filter() {
			const [checked, setChecked] = useState<(string | number)[]>(["starred"]);
			return (
				<EcoMenu
					open
					checked={checked}
					onCheckedChange={setChecked}
					items={[
						{ type: "checkbox", label: "Starred", value: "starred" },
						{ type: "checkbox", label: "Replied", value: "replied" },
					]}
				/>
			);
		}
		render(<Filter />);
		const opts = () => screen.getAllByRole("menuitemcheckbox");
		expect(opts()[0].classList.contains("on")).toBe(true);
		expect(opts()[0].getAttribute("aria-checked")).toBe("true");
		expect(opts()[0].querySelector(".check")).not.toBeNull();
		fireEvent.click(opts()[1]);
		expect(opts()[1].getAttribute("aria-checked")).toBe("true");
		fireEvent.click(opts()[0]);
		expect(opts()[0].getAttribute("aria-checked")).toBe("false");
		expect(q(".menu").classList.contains("is-open")).toBe(true);
	});

	it("picks a radio entry and closes (uncontrolled), skipping disabled entries", () => {
		const onSelectedChange = vi.fn();
		const onOpenChange = vi.fn();
		render(
			<EcoMenu
				defaultOpen
				defaultSelected="week"
				onSelectedChange={onSelectedChange}
				onOpenChange={onOpenChange}
				items={[
					{ type: "radio", label: "Week", value: "week" },
					{ type: "radio", label: "Month", value: "month" },
					{ type: "radio", label: "All time", value: "all", disabled: true },
				]}
			/>,
		);
		expect(q(".menu").classList.contains("rangemenu")).toBe(true);
		const opts = screen.getAllByRole("menuitemradio");
		expect(opts[0].getAttribute("aria-checked")).toBe("true");
		fireEvent.click(opts[2]);
		expect(onSelectedChange).not.toHaveBeenCalled();
		fireEvent.click(opts[1]);
		expect(onSelectedChange).toHaveBeenCalledWith("month");
		expect(opts[1].getAttribute("aria-checked")).toBe("true");
		expect(onOpenChange).toHaveBeenLastCalledWith(false);
		expect(q(".menu").classList.contains("is-open")).toBe(false);
	});

	it("exposes show / close / toggle on its ref, and passes close to children and the footer", async () => {
		const ref = createRef<EcoMenuHandle>();
		render(
			<EcoMenu ref={ref} label="Columns" renderFoot={({ close }) => <button type="button" className="done" onClick={() => close()}>Done</button>}>
				{() => (
					<button className="menu__opt" role="menuitem" type="button">
						Help
					</button>
				)}
			</EcoMenu>,
		);
		expect(q(".menu").getAttribute("aria-label")).toBe("Columns");
		expect(q(".menu").hasAttribute("aria-labelledby")).toBe(false);
		act(() => ref.current!.show());
		await flush();
		expect(q(".menu").classList.contains("is-open")).toBe(true);
		expect(document.activeElement).toBe(q(".menu__opt"));
		fireEvent.click(q(".done"));
		expect(q(".menu").classList.contains("is-open")).toBe(false);
		act(() => ref.current!.toggle());
		expect(q(".menu").classList.contains("is-open")).toBe(true);
		act(() => ref.current!.close());
		expect(q(".menu").classList.contains("is-open")).toBe(false);
	});
});

/* ── Dialog ───────────────────────────────────────────────────────────────── */

describe("EcoDialog", () => {
	it("divides the header from the body once the body scrolls, and resets on reopen", async () => {
		const ui = (open: boolean) => (
			<EcoDialog open={open} title="New assessment">
				<p>Long form</p>
			</EcoDialog>
		);
		const r = render(ui(true));
		await flush();
		const head = () => q(".dlg__h");
		const body = q<HTMLElement>(".dlg__body");
		expect(head().classList.contains("is-scrolled")).toBe(false);
		body.scrollTop = 80;
		fireEvent.scroll(body);
		expect(head().classList.contains("is-scrolled")).toBe(true);
		body.scrollTop = 0;
		fireEvent.scroll(body);
		expect(head().classList.contains("is-scrolled")).toBe(false);
		body.scrollTop = 80;
		fireEvent.scroll(body);
		r.rerender(ui(false));
		await flush();
		r.rerender(ui(true));
		await flush();
		expect(head().classList.contains("is-scrolled")).toBe(false);
		r.unmount();
	});

	it("follows open, renders dlg + dlgscrim in body, and closes on Escape", async () => {
		function Host({ initial }: { initial: boolean }) {
			const [open, setOpen] = useState(initial);
			return (
				<>
					<button type="button" className="opener" onClick={() => setOpen(true)}>
						Delete
					</button>
					<EcoDialog
						open={open}
						onOpenChange={setOpen}
						title="Delete “Cold storage”?"
						subtitle="Everything routed here stops on save."
						danger
						confirmLabel="Delete destination"
					/>
				</>
			);
		}
		render(<Host initial={false} />);
		expect(document.querySelector(".dlg")).toBeNull();
		const opener = q(".opener");
		opener.focus();
		fireEvent.click(opener);
		await flush();
		const dlg = q<HTMLElement>(".dlg");
		expect(dlg.classList.contains("is-open")).toBe(true);
		expect(dlg.parentElement).toBe(document.body);
		expect(document.querySelector(".dlgscrim.is-open")).not.toBeNull();
		expect(dlg.getAttribute("role")).toBe("dialog");
		expect(dlg.getAttribute("aria-modal")).toBe("true");
		expect(document.getElementById(dlg.getAttribute("aria-labelledby")!)!.textContent).toBe("Delete “Cold storage”?");
		expect(dlg.querySelector(".dlg__f.dlg__f--end .btn--danger")!.textContent!.trim()).toBe("Delete destination");
		expect(document.body.style.overflow).toBe("hidden");
		// First focus skips the × and lands on Cancel.
		expect(document.activeElement).toBe(q(".dlg__f .btn--tertiary"));

		await escape();
		await flush();
		expect(dlg.classList.contains("is-open")).toBe(false);
		expect(document.body.style.overflow).toBe("");
		expect(document.activeElement).toBe(opener);
		await act(async () => {
			await new Promise((r) => setTimeout(r, 400));
		});
		expect(document.querySelector(".dlg")).toBeNull();
	});

	it("traps Tab inside the panel", async () => {
		render(<EcoDialog defaultOpen title="Add a destination" confirmLabel="Add destination" />);
		await flush();
		const [x, cancel, commit] = Array.from(document.querySelectorAll<HTMLButtonElement>(".dlg button"));
		commit.focus();
		await tab();
		expect(document.activeElement).toBe(x);
		await tab(true);
		expect(document.activeElement).toBe(commit);
		cancel.focus();
		await tab();
		expect(document.activeElement).toBe(cancel); // not the last: the browser moves on
	});

	it("calls onConfirm from the last footer button, and onCancel then onClose from Cancel (uncontrolled)", async () => {
		const onConfirm = vi.fn();
		const onCancel = vi.fn();
		const onClose = vi.fn();
		render(
			<EcoDialog defaultOpen title="Add a destination" confirmLabel="Add destination" onConfirm={onConfirm} onCancel={onCancel} onClose={onClose}>
				Body
			</EcoDialog>,
		);
		await flush();
		expect(q(".dlg__body").textContent).toBe("Body");
		const buttons = document.querySelectorAll<HTMLButtonElement>(".dlg__f .btn");
		fireEvent.click(buttons[buttons.length - 1]);
		expect(onConfirm).toHaveBeenCalledOnce();
		fireEvent.click(buttons[0]);
		expect(onCancel).toHaveBeenCalledOnce();
		expect(onClose).toHaveBeenCalledOnce();
		await flush();
		expect(q(".dlg").classList.contains("is-open")).toBe(false);
	});

	it("closes on a scrim click unless not dismissible, and offers close / cancel to renderFooter", async () => {
		const onCancel = vi.fn();
		const { rerender } = render(
			<EcoDialog defaultOpen dismissible={false} title="New class" onCancel={onCancel} renderFooter={({ cancel }) => <button type="button" className="mine" onClick={cancel}>Back</button>} />,
		);
		await flush();
		expect(q(".dlg__f").classList.contains("dlg__f--end")).toBe(false);
		fireEvent.click(q(".dlgscrim"));
		expect(q(".dlg").classList.contains("is-open")).toBe(true);
		fireEvent.click(q(".mine"));
		expect(onCancel).toHaveBeenCalledOnce();
		await flush();
		expect(q(".dlg").classList.contains("is-open")).toBe(false);

		rerender(<EcoDialog open title="Details" />);
		await flush();
		fireEvent.click(q(".dlgscrim"));
		await flush();
		// Controlled and still open: the parent did not follow onOpenChange.
		expect(q(".dlg").classList.contains("is-open")).toBe(true);
	});

	it("confirmLoading: the commit is busy and every way out is held", async () => {
		const onConfirm = vi.fn();
		const onClose = vi.fn();
		const onOpenChange = vi.fn();
		const props = { open: true, title: "Delete “Cold storage”?", danger: true, confirmLabel: "Delete destination", onConfirm, onClose, onOpenChange };
		const { rerender } = render(<EcoDialog {...props} confirmLoading />);
		await flush();
		const commit = q(".dlg__f .btn--danger");
		expect(commit.classList.contains("is-loading")).toBe(true);
		expect(commit.getAttribute("aria-busy")).toBe("true");
		expect(commit.querySelector(".spinner")).not.toBeNull();
		expect(commit.textContent!.trim()).toBe("Delete destination");
		fireEvent.click(commit);
		expect(onConfirm).not.toHaveBeenCalled();

		expect(q(".dlg__f .btn--tertiary").disabled).toBe(true);
		expect(q(".dlg__x").disabled).toBe(true);
		await escape();
		fireEvent.click(q(".dlgscrim"));
		await flush();
		expect(onOpenChange).not.toHaveBeenCalled();
		expect(onClose).not.toHaveBeenCalled();

		rerender(<EcoDialog {...props} confirmLoading={false} />);
		expect(commit.classList.contains("is-loading")).toBe(false);
		fireEvent.click(commit);
		expect(onConfirm).toHaveBeenCalledOnce();
	});
});

/* ── Drawer ───────────────────────────────────────────────────────────────── */

describe("EcoDialog closable", () => {
	it("closable=false: no ×, Escape and the scrim do nothing, the footer still closes it", async () => {
		const onClose = vi.fn();
		function Host() {
			const [open, setOpen] = useState(true);
			return (
				<>
					<span className="state">{open ? "open" : "closed"}</span>
					<EcoDialog
						open={open}
						onOpenChange={setOpen}
						title="Before you continue"
						closable={false}
						onClose={onClose}
						renderFooter={({ close }) => (
							<button className="btn btn--primary" type="button" onClick={close}>
								Continue
							</button>
						)}
					>
						Review the policies.
					</EcoDialog>
				</>
			);
		}
		render(<Host />);
		await flush();
		expect(document.querySelector(".dlg__x")).toBeNull();
		// Initial focus lands on the footer's own button, the only way on.
		expect(document.activeElement?.textContent).toBe("Continue");
		escape();
		act(() => q<HTMLElement>(".dlgscrim").click());
		await flush();
		expect(q(".state").textContent).toBe("open");
		expect(onClose).not.toHaveBeenCalled();
		expect(document.querySelector(".dlg.is-open")).not.toBeNull();
		act(() => q(".dlg__f .btn--primary").click());
		await flush();
		expect(q(".state").textContent).toBe("closed");
		expect(onClose).toHaveBeenCalledOnce();
	});

	it("keeps the × by default", async () => {
		render(<EcoDialog open title="Add a destination" />);
		await flush();
		expect(q(".dlg__x").getAttribute("aria-label")).toBe("Close");
	});
});

describe("EcoDrawer", () => {
	it("sets --drawer-w from width (px for numbers) and leaves the default alone", async () => {
		const { rerender } = render(<EcoDrawer open title="Student" width={560} />);
		await flush();
		const drawer = q<HTMLElement>(".drawer");
		expect(drawer.style.getPropertyValue("--drawer-w")).toBe("560px");
		rerender(<EcoDrawer open title="Student" width="40rem" />);
		expect(drawer.style.getPropertyValue("--drawer-w")).toBe("40rem");
		rerender(<EcoDrawer open title="Student" />);
		expect(drawer.style.getPropertyValue("--drawer-w")).toBe("");
	});

	it("focuses past the ×, closes on Escape and from a function child, and restores focus", async () => {
		const onClose = vi.fn();
		function Host() {
			const [open, setOpen] = useState(false);
			return (
				<>
					<button type="button" className="opener" onClick={() => setOpen(true)}>
						Reminders
					</button>
					<EcoDrawer open={open} onOpenChange={setOpen} onClose={onClose} title="Reminders due" note="2 people" actions={<button type="button" className="act">Snooze all</button>}>
						{({ close }) => (
							<button type="button" className="done" onClick={close}>
								Done
							</button>
						)}
					</EcoDrawer>
				</>
			);
		}
		render(<Host />);
		const opener = q(".opener");
		opener.focus();
		fireEvent.click(opener);
		await flush();
		expect(q(".drawer").classList.contains("is-open")).toBe(true);
		expect(q(".drawer__head .note").textContent).toBe("2 people");
		expect(document.activeElement).toBe(q(".act"));
		await escape();
		await flush();
		expect(q(".drawer").classList.contains("is-open")).toBe(false);
		expect(document.activeElement).toBe(opener);
		expect(onClose).toHaveBeenCalledOnce();

		fireEvent.click(opener);
		await flush();
		fireEvent.click(q(".done"));
		await flush();
		expect(q(".drawer").classList.contains("is-open")).toBe(false);
		expect(onClose).toHaveBeenCalledTimes(2);
	});
});

/* ── ComposeModal ─────────────────────────────────────────────────────────── */

describe("EcoComposeModal", () => {
	it("sendLoading: Send is busy and the window cannot be closed", async () => {
		const onSend = vi.fn();
		const onOpenChange = vi.fn();
		const props = { open: true, to: "grace.kim@example.com", body: "Thanks for the update.", onSend, onOpenChange };
		const { rerender } = render(<EcoComposeModal {...props} sendLoading />);
		await flush();
		const send = q(".cfoot .btn--primary");
		expect(send.classList.contains("is-loading")).toBe(true);
		expect(send.getAttribute("aria-busy")).toBe("true");
		expect(send.querySelector(".spinner")).not.toBeNull();
		expect(send.querySelector(".ri-send-plane-line")).toBeNull();
		fireEvent.click(send);
		expect(onSend).not.toHaveBeenCalled();
		expect(q(".cmodal__x").disabled).toBe(true);
		await escape();
		await flush();
		expect(onOpenChange).not.toHaveBeenCalled();

		rerender(<EcoComposeModal {...props} sendLoading={false} />);
		fireEvent.click(send);
		expect(onSend).toHaveBeenCalledWith({ to: "grace.kim@example.com", cc: "", bcc: "", subject: "", body: "Thanks for the update." });
	});

	it("enables Send once To and a message are filled (uncontrolled), and writes field values as properties", async () => {
		const onSend = vi.fn();
		const onToChange = vi.fn();
		render(<EcoComposeModal defaultOpen onSend={onSend} onToChange={onToChange} />);
		await flush();
		const send = q(".cfoot .btn--primary");
		expect(send.disabled).toBe(true);
		expect(document.activeElement).toBe(screen.getByLabelText("To"));
		fireEvent.change(screen.getByLabelText("To"), { target: { value: "ops@example.com" } });
		expect(onToChange).toHaveBeenCalledWith("ops@example.com");
		expect(send.disabled).toBe(true);
		fireEvent.change(screen.getByLabelText("Subject"), { target: { value: "Rota" } });
		expect(send.disabled).toBe(false);
		fireEvent.click(q(".split-btn__c"));
		fireEvent.click(send);
		expect(onSend).toHaveBeenCalledWith({ to: "ops@example.com", cc: "", bcc: "", subject: "Rota", body: "" });
		expect(screen.getByLabelText("To").hasAttribute("value")).toBe(false);
		expect((screen.getByLabelText("To") as HTMLInputElement).value).toBe("ops@example.com");
	});

	it("follows a controlled field, shows Cc, Bcc and the formatting bar, and discards", async () => {
		const onFormat = vi.fn();
		const onDiscard = vi.fn();
		const onClose = vi.fn();
		const { rerender } = render(<EcoComposeModal defaultOpen subject="First" onFormat={onFormat} onDiscard={onDiscard} onClose={onClose} />);
		await flush();
		const subject = screen.getByLabelText("Subject") as HTMLInputElement;
		expect(subject.value).toBe("First");
		rerender(<EcoComposeModal defaultOpen subject="Second" onFormat={onFormat} onDiscard={onDiscard} onClose={onClose} />);
		expect(subject.value).toBe("Second");

		const cc = screen.getByText("Cc", { selector: "button" });
		expect(screen.getByLabelText("Cc").closest(".cfield")!.hasAttribute("hidden")).toBe(true);
		fireEvent.click(cc);
		expect(cc.getAttribute("aria-pressed")).toBe("true");
		expect(screen.getByLabelText("Cc").closest(".cfield")!.hasAttribute("hidden")).toBe(false);

		const fmt = screen.getByLabelText("Formatting options");
		fireEvent.click(fmt);
		expect(q(".fmt").hasAttribute("hidden")).toBe(false);
		fireEvent.click(screen.getByLabelText("Bulleted list"));
		expect(onFormat).toHaveBeenCalledWith("ul");

		fireEvent.click(screen.getByLabelText("Discard request"));
		expect(onDiscard).toHaveBeenCalledOnce();
		expect(onClose).toHaveBeenCalledOnce();
		await flush();
		expect(q(".cmodal").classList.contains("is-open")).toBe(false);
	});
});

/* ── Spinner ──────────────────────────────────────────────────────────────── */

describe("EcoSpinner", () => {
	it("is a status named by a hidden label, with a size and an optional caption", () => {
		const { container } = render(<EcoSpinner size="lg" caption="Recalculating totals…" />);
		const s = container.firstElementChild!;
		expect(s.getAttribute("role")).toBe("status");
		expect(s.className).toBe("spinner spinner--lg");
		expect(s.querySelector(".spinner__ring")!.getAttribute("aria-hidden")).toBe("true");
		expect(s.querySelector(".sr")!.textContent).toBe("Loading");
		expect(s.querySelector(".spinner__cap")!.textContent).toBe("Recalculating totals…");
	});

	it("renders nothing when not spinning, and decoratively with an empty label", () => {
		const { container, rerender } = render(<EcoSpinner spinning={false} />);
		expect(container.querySelector(".spinner")).toBeNull();
		rerender(<EcoSpinner label="" />);
		const d = container.firstElementChild!;
		expect(d.getAttribute("aria-hidden")).toBe("true");
		expect(d.hasAttribute("role")).toBe(false);
		expect(d.querySelector(".sr")).toBeNull();
	});

	it("wraps content: it stays rendered, busy and inert under a mask with the spinner", () => {
		const content = (
			<button className="inner" type="button">
				Pay invoice
			</button>
		);
		const { container, rerender } = render(<EcoSpinner label="Loading invoices">{content}</EcoSpinner>);
		const wrap = container.firstElementChild!;
		expect(wrap.className).toBe("spinwrap is-spinning");
		const c = wrap.querySelector(".spinwrap__c")!;
		expect(c.getAttribute("aria-busy")).toBe("true");
		expect(c.hasAttribute("inert")).toBe(true);
		const status = wrap.querySelector('.spinwrap__mask [role="status"]')!;
		expect(status.textContent).toBe("Loading invoices");

		rerender(
			<EcoSpinner label="Loading invoices" spinning={false}>
				{content}
			</EcoSpinner>,
		);
		expect(wrap.className).toBe("spinwrap");
		expect(wrap.querySelector(".spinwrap__mask")).toBeNull();
		expect(c.hasAttribute("aria-busy")).toBe(false);
		expect(c.hasAttribute("inert")).toBe(false);
		expect(wrap.querySelector("button.inner")).not.toBeNull();
	});
});

/* ── useConfirm / EcoConfirmHost ──────────────────────────────────────────── */

describe("useConfirm", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	const ask = (o: EcoConfirmOptions) => {
		let p!: Promise<boolean>;
		act(() => {
			p = useConfirm()(o);
		});
		return p;
	};

	it("asks with a body-less dialog and resolves true on confirm", async () => {
		render(<EcoConfirmHost />);
		const ok = ask({
			title: "Delete this report?",
			text: "It disappears for everyone. This cannot be undone.",
			confirmLabel: "Delete report",
			cancelLabel: "Keep it",
			danger: true,
		});
		await flush();
		const dlg = q<HTMLElement>(".dlg.is-open");
		expect(dlg.querySelector(".dlg__t")!.textContent).toBe("Delete this report?");
		expect(dlg.querySelector(".dlg__s")!.textContent).toBe("It disappears for everyone. This cannot be undone.");
		expect(dlg.querySelector(".dlg__body")).toBeNull();
		// A confirmation interrupts for a decision, and its consequence is read out as it opens.
		expect(dlg.getAttribute("role")).toBe("alertdialog");
		expect(document.getElementById(dlg.getAttribute("aria-describedby")!)!.textContent).toBe(
			"It disappears for everyone. This cannot be undone.",
		);
		const buttons = dlg.querySelectorAll<HTMLButtonElement>(".dlg__f .btn");
		expect(buttons[0].textContent!.trim()).toBe("Keep it");
		expect(buttons[1].classList.contains("btn--danger")).toBe(true);
		expect(buttons[1].textContent!.trim()).toBe("Delete report");
		fireEvent.click(buttons[1]);
		await expect(ok).resolves.toBe(true);
		await flush();
		expect(document.querySelector(".dlg.is-open")).toBeNull();
	});

	it.each([
		["Cancel", () => fireEvent.click(q(".dlg__f .btn--tertiary"))],
		["×", () => fireEvent.click(q(".dlg__x"))],
		["Escape", () => void escape()],
		["the scrim", () => fireEvent.click(q(".dlgscrim"))],
	])("resolves false on %s", async (_route, leave) => {
		render(<EcoConfirmHost />);
		const ok = ask({ title: "Archive 12 requests?", confirmLabel: "Archive requests" });
		await flush();
		expect(q(".dlg__f .btn--tertiary").textContent!.trim()).toBe("Cancel");
		leave();
		await expect(ok).resolves.toBe(false);
	});

	it("runs an async onConfirm with the commit loading and the dialog held, then resolves true", async () => {
		render(<EcoConfirmHost />);
		let done!: () => void;
		const onConfirm = vi.fn(() => new Promise<void>((r) => (done = r)));
		let result: boolean | undefined;
		void ask({ title: "Delete this report?", confirmLabel: "Delete report", danger: true, onConfirm }).then((v) => (result = v));
		await flush();
		const commit = q(".dlg__f .btn--danger");
		fireEvent.click(commit);
		await flush();
		expect(onConfirm).toHaveBeenCalledOnce();
		expect(commit.classList.contains("is-loading")).toBe(true);
		expect(commit.getAttribute("aria-busy")).toBe("true");

		fireEvent.click(commit);
		await escape();
		fireEvent.click(q(".dlgscrim"));
		await flush();
		expect(onConfirm).toHaveBeenCalledOnce();
		expect(result).toBeUndefined();
		expect(document.querySelector(".dlg.is-open")).not.toBeNull();

		await act(async () => done());
		await flush();
		expect(result).toBe(true);
		expect(document.querySelector(".dlg.is-open")).toBeNull();
	});

	it("keeps the dialog open when onConfirm throws, so the user can retry", async () => {
		render(<EcoConfirmHost />);
		const onConfirm = vi.fn().mockRejectedValueOnce(new Error("503")).mockResolvedValueOnce(undefined);
		const ok = ask({ title: "Revoke access?", confirmLabel: "Revoke access", onConfirm });
		await flush();
		const commit = q(".dlg__f .btn--primary");
		fireEvent.click(commit);
		await flush();
		expect(onConfirm).toHaveBeenCalledTimes(1);
		expect(commit.classList.contains("is-loading")).toBe(false);
		expect(document.querySelector(".dlg.is-open")).not.toBeNull();

		fireEvent.click(commit);
		await flush();
		await expect(ok).resolves.toBe(true);
		expect(onConfirm).toHaveBeenCalledTimes(2);
	});

	it("after a failed onConfirm, Cancel resolves false", async () => {
		render(<EcoConfirmHost />);
		const onConfirm = vi.fn().mockRejectedValue(new Error("503"));
		const ok = ask({ title: "Revoke access?", confirmLabel: "Revoke access", onConfirm });
		await flush();
		fireEvent.click(q(".dlg__f .btn--primary"));
		await flush();
		expect(q(".dlg__f .btn--tertiary").disabled).toBe(false);
		fireEvent.click(q(".dlg__f .btn--tertiary"));
		await expect(ok).resolves.toBe(false);
	});

	it("shows queued questions one at a time", async () => {
		render(<EcoConfirmHost />);
		const first = ask({ title: "Archive 12 requests?", confirmLabel: "Archive requests" });
		const second = ask({ title: "Notify the requesters?", confirmLabel: "Send 12 emails" });
		await flush();
		expect(document.querySelectorAll(".dlg")).toHaveLength(1);
		expect(q(".dlg__t").textContent).toBe("Archive 12 requests?");
		fireEvent.click(q(".dlg__f .btn--primary"));
		await expect(first).resolves.toBe(true);
		await act(async () => {
			await new Promise((r) => setTimeout(r, 400));
		});
		await flush();
		expect(q(".dlg.is-open .dlg__t").textContent).toBe("Notify the requesters?");
		fireEvent.click(q(".dlg__f .btn--tertiary"));
		await expect(second).resolves.toBe(false);
	});

	it("shows each question in the first mounted host only", async () => {
		render(
			<>
				<EcoConfirmHost />
				<EcoConfirmHost />
			</>,
		);
		const ok = ask({ title: "Archive 12 requests?", confirmLabel: "Archive requests" });
		await flush();
		expect(document.querySelectorAll(".dlg")).toHaveLength(1);
		fireEvent.click(q(".dlg__f .btn--tertiary"));
		await expect(ok).resolves.toBe(false);
	});

	it("resolves what is still pending false when the host unmounts", async () => {
		const host = render(<EcoConfirmHost />);
		const ok = ask({ title: "Archive 12 requests?", confirmLabel: "Archive requests" });
		await flush();
		host.unmount();
		await expect(ok).resolves.toBe(false);
	});

	it("without a host, logs one console error and resolves false", async () => {
		vi.resetModules();
		const { useConfirm: fresh } = await import("../src/lib/components/feedback/useConfirm");
		const error = vi.spyOn(console, "error").mockImplementation(() => {});
		await expect(fresh()({ title: "Delete this report?", confirmLabel: "Delete report" })).resolves.toBe(false);
		await expect(fresh()({ title: "Delete this report?", confirmLabel: "Delete report" })).resolves.toBe(false);
		expect(error).toHaveBeenCalledOnce();
		expect(String(error.mock.calls[0][0])).toContain("Mount <EcoConfirmHost /> once near the app root");
	});

	it("resolves false on the server, without asking", async () => {
		const error = vi.spyOn(console, "error").mockImplementation(() => {});
		const confirm = useConfirm();
		vi.stubGlobal("document", undefined);
		const ok = confirm({ title: "Delete this report?", confirmLabel: "Delete report" });
		vi.unstubAllGlobals();
		await expect(ok).resolves.toBe(false);
		expect(error).not.toHaveBeenCalled();
	});
});

/* ── useToast / EcoToaster / EcoToast ─────────────────────────────────────── */

describe("useToast", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});
	afterEach(() => {
		act(() => {
			useToast().clear();
			vi.runAllTimers();
		});
		vi.useRealTimers();
	});

	it("pushes toasts with the tone's fixed icon and dismisses them", () => {
		render(<EcoToaster />);
		const toast = useToast();
		let id = 0;
		act(() => {
			id = toast.success("Destination added", { description: "Primary cluster is receiving traffic.", duration: 0 });
			toast.danger("Rotation failed", { action: "View log", duration: 0 });
		});
		expect(toast.toasts).toHaveLength(2);
		const els = document.querySelectorAll(".toasts .toast");
		expect(els).toHaveLength(2);
		// Newest first in the column-reverse stack.
		expect(els[0].classList.contains("toast--danger")).toBe(true);
		// The persistent list announces; the toasts inside it are not nested live regions.
		expect(q(".toasts").getAttribute("aria-live")).toBe("polite");
		els.forEach((el) => expect(el.hasAttribute("role")).toBe(false));
		const ok = q(".toast--success");
		expect(ok.querySelector(".toast__ico")!.classList.contains("ri-checkbox-circle-line")).toBe(true);
		expect(ok.querySelector(".toast__t")!.textContent).toBe("Destination added");
		expect(q(".toast--danger .toast__ico").classList.contains("ri-close-circle-line")).toBe(true);

		act(() => toast.dismiss(id));
		expect(toast.toasts.find((t) => t.id === id)?.leaving).toBe(true);
		act(() => vi.advanceTimersByTime(400));
		expect(toast.toasts).toHaveLength(1);
		expect(document.querySelectorAll(".toasts .toast")).toHaveLength(1);
	});

	it("auto-dismisses after its duration", () => {
		const toast = useToast();
		toast.info("Export queued", { duration: 1000 });
		expect(toast.toasts).toHaveLength(1);
		vi.advanceTimersByTime(1000);
		expect(toast.toasts[0].leaving).toBe(true);
		vi.advanceTimersByTime(400);
		expect(toast.toasts).toHaveLength(0);
	});

	it("runs onAction and dismisses from the action link; the × dismisses", () => {
		render(<EcoToaster />);
		const onAction = vi.fn();
		const toast = useToast();
		act(() => {
			toast.warning("Certificate expires in 6 days", { action: "Renew now", onAction, duration: 0 });
		});
		fireEvent.click(screen.getByText("Renew now"));
		expect(onAction).toHaveBeenCalledOnce();
		expect(toast.toasts[0].leaving).toBe(true);
		act(() => vi.advanceTimersByTime(400));
		act(() => {
			toast.push({ title: "Rebuilding search index", duration: 0 });
		});
		expect(q(".toast").className).toBe("toast");
		act(() => vi.advanceTimersByTime(20));
		expect(q(".toast").classList.contains("is-in")).toBe(true);
		fireEvent.click(screen.getByLabelText("Dismiss"));
		expect(toast.toasts[0].leaving).toBe(true);
		expect(q(".toast").classList.contains("is-in")).toBe(false);
	});

	it("EcoToast on its own reports dismiss and action", () => {
		const onDismiss = vi.fn();
		const onAction = vi.fn();
		render(<EcoToast tone="info" title="Export queued" action="Open" dismissLabel="Close" onDismiss={onDismiss} onAction={onAction} />);
		fireEvent.click(screen.getByText("Open"));
		fireEvent.click(screen.getByLabelText("Close"));
		expect(onAction).toHaveBeenCalledOnce();
		expect(onDismiss).toHaveBeenCalledOnce();
		expect(q(".toast").getAttribute("role")).toBe("status");
	});

	it("EcoToast with live off is not a live region", () => {
		render(<EcoToast title="Saved" live={false} />);
		expect(q(".toast").hasAttribute("role")).toBe(false);
	});
});

/* ── Tooltip ──────────────────────────────────────────────────────────────── */

describe("EcoTooltip", () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	const Tip = (props: { disabled?: boolean; placement?: "top" | "bottom" }) => (
		<EcoTooltip text="Copy link" {...props}>
			<button type="button" className="iconbtn" aria-label="Copy" aria-describedby="own-hint"></button>
		</EcoTooltip>
	);
	const root = () => q<HTMLElement>(".tip");

	it("renders a role=tooltip bubble and points the trigger's aria-describedby at it", () => {
		const { rerender } = render(<Tip placement="bottom" />);
		const bubble = screen.getByRole("tooltip");
		expect(bubble.className).toBe("tip__b tip__b--bottom");
		expect(bubble.textContent).toBe("Copy link");
		const id = bubble.id;
		expect(id).toBeTruthy();
		const btn = screen.getByRole("button");
		expect(btn.getAttribute("aria-describedby")!.split(" ")).toEqual(["own-hint", id]);

		rerender(<Tip placement="bottom" disabled />);
		expect(screen.queryByRole("tooltip")).toBeNull();
		expect(btn.getAttribute("aria-describedby")).toBe("own-hint");

		rerender(<Tip placement="bottom" />);
		expect(btn.getAttribute("aria-describedby")).toContain(id);
	});

	it("opens on hover after the delay and closes on mouseleave", () => {
		vi.useFakeTimers();
		render(<Tip />);
		fireEvent.mouseEnter(root());
		act(() => vi.advanceTimersByTime(399));
		expect(root().classList.contains("is-open")).toBe(false);
		act(() => vi.advanceTimersByTime(1));
		expect(root().classList.contains("is-open")).toBe(true);
		fireEvent.mouseLeave(root());
		expect(root().classList.contains("is-open")).toBe(false);

		// Leaving before the delay cancels it.
		fireEvent.mouseEnter(root());
		act(() => vi.advanceTimersByTime(200));
		fireEvent.mouseLeave(root());
		act(() => vi.advanceTimersByTime(400));
		expect(root().classList.contains("is-open")).toBe(false);

		// Pressing the trigger hides it, as [data-tip]:active does.
		fireEvent.mouseEnter(root());
		act(() => vi.advanceTimersByTime(400));
		fireEvent.pointerDown(screen.getByRole("button"));
		expect(root().classList.contains("is-open")).toBe(false);
	});

	it("opens at once on keyboard focus, and Escape and blur close it", () => {
		const outside = document.createElement("button");
		document.body.appendChild(outside);
		render(<Tip />);
		const btn = screen.getByLabelText("Copy");
		act(() => btn.focus());
		expect(root().classList.contains("is-open")).toBe(true);

		const onDocKey = vi.fn();
		document.addEventListener("keydown", onDocKey);
		act(() => {
			btn.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
		});
		expect(root().classList.contains("is-open")).toBe(false);
		// Consumed: a surrounding dialog does not also close.
		expect(onDocKey).not.toHaveBeenCalled();
		document.removeEventListener("keydown", onDocKey);

		act(() => btn.blur());
		act(() => btn.focus());
		expect(root().classList.contains("is-open")).toBe(true);
		act(() => outside.focus());
		expect(root().classList.contains("is-open")).toBe(false);
	});

	it("does not open over a trigger whose popup is expanded", () => {
		render(
			<EcoTooltip text="More">
				<button type="button" aria-expanded="true">
					More
				</button>
			</EcoTooltip>,
		);
		act(() => screen.getByRole("button").focus());
		expect(root().classList.contains("is-open")).toBe(false);
	});

	it("takes rich content from content", () => {
		render(
			<EcoTooltip
				content={
					<span>
						Save <kbd>⌘S</kbd>
					</span>
				}
			>
				<button type="button">Save</button>
			</EcoTooltip>,
		);
		expect(q(".tip__b kbd").textContent).toBe("⌘S");
		expect(q(".tip__b").classList.contains("tip__b--top")).toBe(true);
	});
});

/* ── Notice ───────────────────────────────────────────────────────────────── */

describe("EcoNotice", () => {
	it("keeps the warning look by default and colours other tones with their own icon", () => {
		const { container, rerender } = render(<EcoNotice title="Limit reached." text="Resets at 9:00." />);
		const n = () => container.firstElementChild!;
		expect(n().className).toBe("notice");
		expect(n().getAttribute("role")).toBe("status");
		expect(n().querySelector("i.notice__i")!.classList.contains("ri-information-line")).toBe(true);
		expect(n().querySelector(".notice__b")!.textContent).toBe("Limit reached. Resets at 9:00.");
		expect(n().querySelector(".notice__x")).toBeNull();

		rerender(<EcoNotice title="Limit reached." tone="success" />);
		expect(n().classList.contains("notice--success")).toBe(true);
		expect(n().querySelector("i.notice__i")!.classList.contains("ri-checkbox-circle-line")).toBe(true);
		expect(n().querySelector(".notice__b")!.textContent).toBe("Limit reached.");
		rerender(<EcoNotice tone="danger" />);
		expect(n().classList.contains("notice--danger")).toBe(true);
		expect(n().querySelector("i.notice__i")!.classList.contains("ri-close-circle-line")).toBe(true);
		rerender(<EcoNotice tone="info" icon="lightbulb-line" />);
		expect(n().classList.contains("notice--info")).toBe(true);
		expect(n().querySelector("i.notice__i")!.classList.contains("ri-lightbulb-line")).toBe(true);
	});

	it("calls onDismiss from its × button and onAction from its link", () => {
		const onDismiss = vi.fn();
		const onAction = vi.fn();
		const { rerender } = render(
			<EcoNotice text="Imported 120 students." tone="success" action="Undo" dismissible dismissLabel="Hide" onDismiss={onDismiss} onAction={onAction} />,
		);
		const x = q(".notice__x");
		expect(x.className).toBe("iconbtn iconbtn--sm notice__x");
		expect(x.getAttribute("aria-label")).toBe("Hide");
		expect(x.getAttribute("type")).toBe("button");
		fireEvent.click(x);
		expect(onDismiss).toHaveBeenCalledOnce();
		fireEvent.click(q(".notice__a .link"));
		expect(onAction).toHaveBeenCalledOnce();
		expect(onDismiss).toHaveBeenCalledOnce();
		rerender(<EcoNotice dismissible />);
		expect(q(".notice__x").getAttribute("aria-label")).toBe("Dismiss");
	});
});

/* ── Notifications ────────────────────────────────────────────────────────── */

describe("EcoNotifications", () => {
	const items: EcoNotification[] = [
		{ id: 1, kind: "reply", category: "rep", title: "Grace Kim", text: "Replied to your request", unread: true },
		{ id: 2, kind: "fup", category: "alr", section: "Needs a follow-up", title: "Adam Woods" },
		{ id: 3, kind: "err", category: "alr", section: "Errors", title: "Message could not be delivered" },
	];
	const tabs: EcoNotificationTab[] = [
		{ key: "all", label: "All" },
		{ key: "rep", label: "Replies", count: 1 },
		{ key: "alr", label: "Alerts", count: 2 },
	];

	it("opens from the bell into the active tab, moves between tabs with arrows, and closes on Escape", async () => {
		const onTabChange = vi.fn();
		render(<EcoNotifications items={items} tabs={tabs} onTabChange={onTabChange} />);
		const bell = screen.getByLabelText("Notifications", { selector: "button" });
		const pop = q<HTMLElement>(".notif");
		expect(bell.querySelector(".iconbtn__dot")).not.toBeNull();
		expect(bell.getAttribute("aria-controls")).toBe(pop.id);
		expect(pop.classList.contains("is-open")).toBe(false);
		fireEvent.click(bell);
		await flush();
		expect(pop.classList.contains("is-open")).toBe(true);
		expect(bell.getAttribute("aria-expanded")).toBe("true");
		const tabEls = screen.getAllByRole("tab", { hidden: true });
		expect(document.activeElement).toBe(tabEls[0]);
		// On "all", rows are grouped under their category's tab label.
		expect(Array.from(document.querySelectorAll("#" + CSS.escape(tabEls[0].getAttribute("aria-controls")!) + " .notif__sec")).map((p) => p.textContent)).toEqual(["Replies", "Alerts"]);

		fireEvent.keyDown(tabEls[0], { key: "ArrowLeft" });
		expect(onTabChange).toHaveBeenLastCalledWith("alr");
		expect(document.activeElement).toBe(tabEls[2]);
		expect(tabEls[2].getAttribute("aria-selected")).toBe("true");
		expect(tabEls[2].tabIndex).toBe(0);
		const panel = document.getElementById(tabEls[2].getAttribute("aria-controls")!)!;
		expect(panel.hidden).toBe(false);
		expect(Array.from(panel.querySelectorAll(".notif__sec")).map((p) => p.textContent)).toEqual(["Needs a follow-up", "Errors"]);
		fireEvent.keyDown(tabEls[2], { key: "Home" });
		expect(document.activeElement).toBe(tabEls[0]);

		fireEvent.keyDown(document.activeElement!, { key: "Escape" });
		expect(pop.classList.contains("is-open")).toBe(false);
		expect(document.activeElement).toBe(bell);
	});

	it("reports row, mark-all and view-all, and closes on an outside pointer", async () => {
		const onSelect = vi.fn();
		const onMarkAll = vi.fn();
		const onViewAll = vi.fn();
		const onOpenChange = vi.fn();
		render(<EcoNotifications items={items} defaultOpen onOpenChange={onOpenChange} onSelect={onSelect} onMarkAll={onMarkAll} onViewAll={onViewAll} />);
		fireEvent.click(screen.getByText("Grace Kim").closest("button")!);
		expect(onSelect).toHaveBeenCalledWith(items[0]);
		fireEvent.click(screen.getByText("Mark all as read"));
		expect(onMarkAll).toHaveBeenCalledOnce();
		fireEvent.click(screen.getByText("View all notifications"));
		expect(onViewAll).toHaveBeenCalledOnce();
		await flush();
		fireEvent.pointerDown(document.body);
		expect(onOpenChange).toHaveBeenLastCalledWith(false);
		expect(q(".notif").classList.contains("is-open")).toBe(false);
	});

	it("hands its trigger attributes to renderTrigger and fills an empty tab from renderEmpty", () => {
		render(
			<EcoNotifications
				items={items}
				tabs={[...tabs, { key: "sys", label: "System" }]}
				defaultTab="sys"
				renderTrigger={({ attrs, open }) => (
					<button {...attrs} type="button" className="mine">
						{open ? "Hide" : "Show"}
					</button>
				)}
				renderEmpty={({ tab: key }) => <p className="empty">Nothing in {key}</p>}
			/>,
		);
		const mine = q(".mine");
		expect(mine.getAttribute("aria-haspopup")).toBe("dialog");
		fireEvent.click(mine);
		expect(mine.textContent).toBe("Hide");
		expect(q(".notif").classList.contains("is-open")).toBe(true);
		expect(q(".empty").textContent).toBe("Nothing in sys");
	});
});

describe("feedback fixes (1.2.1)", () => {
	const items: EcoNotification[] = [
		{ id: "1", title: "Kiara replied", unread: true },
		{ id: "2", title: "Build finished" },
	];

	it("EcoNotifications with a controlled open moves focus into the panel", async () => {
		function Host() {
			const [open, setOpen] = useState(false);
			return <EcoNotifications items={items} open={open} onOpenChange={setOpen} />;
		}
		const { container, unmount } = render(<Host />);
		const bell = container.querySelector<HTMLButtonElement>("button.iconbtn")!;
		act(() => bell.focus());
		fireEvent.click(bell);
		await flush();
		expect(container.querySelector(".notif")!.classList.contains("is-open")).toBe(true);
		expect(document.activeElement?.classList.contains("nrow")).toBe(true);
		unmount();
	});

	it("EcoNotifications: the unread marker is a named image, not a labelled span", () => {
		const { container } = render(<EcoNotifications items={items} />);
		const dot = container.querySelector(".nrow__unread")!;
		expect(dot.getAttribute("role")).toBe("img");
		expect(dot.getAttribute("aria-label")).toBe("Unread");
	});

	it("EcoNotifications: Escape returns focus to a renderTrigger button", async () => {
		const { container, unmount } = render(
			<EcoNotifications
				items={items}
				renderTrigger={({ attrs }) => (
					<button className="mine" type="button" {...attrs}>
						Alerts
					</button>
				)}
			/>,
		);
		const mine = container.querySelector<HTMLButtonElement>("button.mine")!;
		act(() => mine.focus());
		fireEvent.click(mine);
		await flush();
		expect(document.activeElement?.classList.contains("nrow")).toBe(true);
		fireEvent.keyDown(container.querySelector(".notif")!, { key: "Escape" });
		await flush();
		expect(container.querySelector(".notif")!.classList.contains("is-open")).toBe(false);
		expect(document.activeElement).toBe(mine);
		unmount();
	});

	it("EcoMenu: no aria-labelledby to a missing trigger; the trigger names it when present", () => {
		const menuItems: EcoMenuItem[] = [{ label: "Rename" }];
		const bare = render(<EcoMenu items={menuItems} />).container;
		expect(bare.querySelector('[role="menu"]')!.hasAttribute("aria-labelledby")).toBe(false);
		const withTrigger = render(
			<EcoMenu
				items={menuItems}
				renderTrigger={({ attrs }) => (
					<button type="button" {...attrs}>
						More
					</button>
				)}
			/>,
		).container;
		const ref = withTrigger.querySelector('[role="menu"]')!.getAttribute("aria-labelledby")!;
		expect(withTrigger.querySelector("button")!.id).toBe(ref);
		const named = render(<EcoMenu items={menuItems} label="Row actions" />).container.querySelector('[role="menu"]')!;
		expect(named.getAttribute("aria-label")).toBe("Row actions");
		expect(named.hasAttribute("aria-labelledby")).toBe(false);
	});
});

describe("EcoDialog descriptions (1.2.2)", () => {
	it("the subtitle describes the dialog", async () => {
		const { unmount } = render(<EcoDialog open title="Delete route?" subtitle="Everything routed here stops on save." confirmLabel="Delete" />);
		await flush();
		const dlg = q<HTMLElement>(".dlg");
		expect(dlg.getAttribute("role")).toBe("dialog");
		expect(document.getElementById(dlg.getAttribute("aria-describedby")!)!.textContent).toBe("Everything routed here stops on save.");
		unmount();
	});

	it("is an alertdialog with alert, and has no description without a subtitle", async () => {
		const { unmount } = render(<EcoDialog open title="Leave without saving?" alert confirmLabel="Leave" />);
		await flush();
		const dlg = q<HTMLElement>(".dlg");
		expect(dlg.getAttribute("role")).toBe("alertdialog");
		expect(dlg.hasAttribute("aria-describedby")).toBe(false);
		unmount();
	});
});
