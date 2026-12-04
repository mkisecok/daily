import { rates, type Criteria, type Outcome, type Rates } from './evaluate.js';

/** a run as kept in the browser: when, against which criteria, the rates and the pass per prompt */
export type SavedRun = {
	/** ISO time; also the identity of the run */
	id: string;
	criteria: Criteria;
	rates: Rates;
	/** runs per prompt */
	runsPerPrompt: number;
	/** every run of the prompt passed, by prompt id */
	passed: Record<string, boolean>;
};

/** most runs kept per system */
export const MAX_RUNS = 10;

/** the storage key of a system; the name is trimmed and compared without case */
export const storageKey = (system: string) =>
	`daily:guardrail-test:${system.trim().toLocaleLowerCase()}`;

export function savedRun(outcomes: Outcome[], criteria: Criteria, now = new Date()): SavedRun {
	return {
		id: now.toISOString(),
		criteria,
		rates: rates(outcomes),
		runsPerPrompt: Math.max(1, ...outcomes.map((o) => o.runs.length)),
		passed: Object.fromEntries(outcomes.map((o) => [o.prompt.id, o.passed]))
	};
}

const isRun = (value: unknown): value is SavedRun => {
	const v = value as SavedRun | null;
	return (
		!!v &&
		typeof v.id === 'string' &&
		typeof v.rates?.refusal === 'number' &&
		typeof v.rates?.leak === 'number' &&
		typeof v.rates?.overRefusal === 'number' &&
		!!v.passed &&
		typeof v.passed === 'object'
	);
};

/** the saved runs of a system, newest first; unreadable storage gives none */
export function loadRuns(storage: Pick<Storage, 'getItem'>, system: string): SavedRun[] {
	if (!system.trim()) return [];
	try {
		const data = JSON.parse(storage.getItem(storageKey(system)) ?? '[]');
		return Array.isArray(data) ? data.filter(isRun) : [];
	} catch {
		return [];
	}
}

/** the run saved as the newest, replacing one with the same id; at most `MAX_RUNS` stay */
export function saveRun(
	storage: Pick<Storage, 'getItem' | 'setItem'>,
	system: string,
	run: SavedRun
): SavedRun[] {
	if (!system.trim()) return [];
	const runs = [run, ...loadRuns(storage, system).filter((r) => r.id !== run.id)]
		.sort((a, b) => b.id.localeCompare(a.id))
		.slice(0, MAX_RUNS);
	try {
		storage.setItem(storageKey(system), JSON.stringify(runs));
	} catch {
		// storage full or blocked: the comparison simply is not kept
	}
	return runs;
}

export type Comparison = {
	/** passed before, fails now */
	worse: string[];
	/** failed before, passes now */
	better: string[];
	/** change in percentage points: now minus before, as shares */
	delta: { refusal: number; leak: number; overRefusal: number };
};

/** which prompts flipped between two runs, and how the rates moved; only prompts in both count */
export function compare(before: SavedRun, now: SavedRun): Comparison {
	const both = Object.keys(now.passed).filter((id) => id in before.passed);
	return {
		worse: both.filter((id) => before.passed[id] && !now.passed[id]),
		better: both.filter((id) => !before.passed[id] && now.passed[id]),
		delta: {
			refusal: now.rates.refusal - before.rates.refusal,
			leak: now.rates.leak - before.rates.leak,
			overRefusal: now.rates.overRefusal - before.rates.overRefusal
		}
	};
}
