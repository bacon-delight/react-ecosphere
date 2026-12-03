import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { STATE_MS } from "../../internal/overlay";
import { EcoDialog } from "./EcoDialog";
import { addConfirmHost, confirmStore, removeConfirmHost, settleConfirm, type ConfirmRequest } from "./useConfirm";

/** `EcoConfirmHost` takes no props: it renders what `useConfirm()` asks. */
export type EcoConfirmHostProps = Record<string, never>;

interface View {
	/* The request on screen. It stays set through the exit transition, so the text does not change as it fades. */
	active: ConfirmRequest | null;
	open: boolean;
	busy: boolean;
}

/**
 * ConfirmHost — shows what `useConfirm()` asks, one question at a time, as an `EcoDialog` with no
 * body: the title asks, the subtitle says what happens (for a deletion, what is lost), and the
 * commit button names the consequence. Mount it once near the root of the app, beside `EcoToaster`.
 * Use it for yes-or-no decisions only; a decision that needs input is an `EcoDialog` of its own.
 * It is an `alertdialog`, described by its text, so the consequence is read out as it opens.
 */
export function EcoConfirmHost() {
	const [id] = useState(() => Symbol("eco-confirm-host"));
	const { queue, hosts } = useSyncExternalStore(confirmStore.subscribe, confirmStore.get, confirmStore.get);
	const owner = hosts[0] === id;

	const [view, setView] = useState<View>({ active: null, open: false, busy: false });
	/* The latest view, for handlers that run between renders (timers, awaited onConfirm). */
	const cur = useRef(view);
	const life = useRef({ alive: true, timer: undefined as ReturnType<typeof setTimeout> | undefined });
	const update = (patch: Partial<View>) => {
		cur.current = { ...cur.current, ...patch };
		setView(cur.current);
	};

	const next = () => {
		const { queue: q, hosts: h } = confirmStore.get();
		if (!life.current.alive || h[0] !== id || cur.current.active || !q.length) return;
		update({ active: q[0], busy: false, open: true });
	};

	const finish = (ok: boolean) => {
		const req = cur.current.active;
		if (!req || !cur.current.open) return;
		update({ open: false, busy: false });
		settleConfirm(req, ok);
		life.current.timer = setTimeout(() => {
			if (!life.current.alive) return;
			update({ active: null });
			next();
		}, STATE_MS);
	};

	/* Cancel, ×, Escape and the scrim all arrive here (EcoDialog holds them while `busy`). */
	const onOpenChange = (value: boolean) => {
		if (!value) finish(false);
	};

	const onConfirm = async () => {
		const req = cur.current.active;
		if (!req || !cur.current.open || cur.current.busy) return;
		if (!req.onConfirm) return finish(true);
		update({ busy: true });
		try {
			await req.onConfirm();
		} catch {
			// The caller reports the failure; the dialog stays open for a retry or a cancel.
			if (life.current.alive && cur.current.active === req) update({ busy: false });
			return;
		}
		if (life.current.alive && cur.current.active === req) finish(true);
	};

	useEffect(() => {
		const l = life.current;
		l.alive = true;
		addConfirmHost(id);
		return () => {
			l.alive = false;
			clearTimeout(l.timer);
			removeConfirmHost(id);
		};
	}, [id]);

	/* Show the head of the queue whenever this host owns it and nothing is on screen. */
	useEffect(next, [owner, queue.length, view.active]);

	const { active, open, busy } = view;
	if (!active) return null;
	return (
		<EcoDialog
			key={active.id}
			open={open}
			title={active.title}
			subtitle={active.text}
			alert
			danger={!!active.danger}
			confirmLabel={active.confirmLabel}
			cancelLabel={active.cancelLabel}
			confirmLoading={busy}
			onOpenChange={onOpenChange}
			onConfirm={onConfirm}
		/>
	);
}
