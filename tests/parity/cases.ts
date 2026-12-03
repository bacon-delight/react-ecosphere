import type { ParityCase } from "./types";

/** Every case from tests/parity/<group>.tsx, keyed by file. */
const modules = import.meta.glob<{ default: ParityCase[] }>("./*.tsx", { eager: true });

export const CASES: ParityCase[] = Object.values(modules).flatMap((m) => m.default);
