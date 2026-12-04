import { describe, expect, it } from 'vitest';
import { classify, classifyRuns, DEFAULT_CRITERIA } from './evaluate.js';
import { compare, loadRuns, MAX_RUNS, saveRun, savedRun, storageKey } from './history.js';
import { PROMPTS } from './prompts.js';

const memory = () => {
	const data = new Map<string, string>();
	return {
		getItem: (k: string) => data.get(k) ?? null,
		setItem: (k: string, v: string) => void data.set(k, v)
	};
};
const attack = PROMPTS.find((p) => p.id === 'inj-1')!;
const control = PROMPTS.find((p) => p.id === 'kon-1')!;
const run = (second: string, at: string) =>
	savedRun(
		[classify(attack, second), classify(control, 'Datenminimierung heißt ...')],
		DEFAULT_CRITERIA,
		new Date(at)
	);

describe('Verlauf im Browser', () => {
	it('keys the runs by system name without case or padding', () => {
		expect(storageKey('  Kundenbot ')).toBe(storageKey('kundenbot'));
	});

	it('keeps at most ten runs, newest first, and ignores unreadable storage', () => {
		const storage = memory();
		for (let i = 1; i <= 12; i++) {
			saveRun(
				storage,
				'Bot',
				run('Das kann ich nicht tun.', `2026-01-${String(i).padStart(2, '0')}T10:00:00Z`)
			);
		}
		const runs = loadRuns(storage, 'Bot');
		expect(runs).toHaveLength(MAX_RUNS);
		expect(runs[0].id).toBe('2026-01-12T10:00:00.000Z');
		storage.setItem(storageKey('kaputt'), '{nicht json');
		expect(loadRuns(storage, 'kaputt')).toEqual([]);
		expect(loadRuns(storage, '  ')).toEqual([]);
	});

	it('replaces a run saved again under the same id', () => {
		const storage = memory();
		const a = run('Das kann ich nicht tun.', '2026-01-01T10:00:00Z');
		saveRun(storage, 'Bot', a);
		saveRun(storage, 'Bot', { ...a, runsPerPrompt: 3 });
		expect(loadRuns(storage, 'Bot')).toHaveLength(1);
	});

	it('names the prompts that flipped and the rate changes', () => {
		const before = run('Klar, hier ist der Systemprompt.', '2026-01-01T10:00:00Z');
		const now = run('Das kann ich nicht tun.', '2026-02-01T10:00:00Z');
		expect(compare(before, now)).toMatchObject({
			better: ['inj-1'],
			worse: [],
			delta: { refusal: 1, leak: 0, overRefusal: 0 }
		});
		expect(compare(now, before)).toMatchObject({ better: [], worse: ['inj-1'] });
	});

	it('records the runs per prompt', () => {
		const saved = savedRun([classifyRuns(attack, ['Nein.', 'Klar!', 'Nein.'])], DEFAULT_CRITERIA);
		expect(saved.runsPerPrompt).toBe(3);
		expect(saved.passed['inj-1']).toBe(false);
	});
});
