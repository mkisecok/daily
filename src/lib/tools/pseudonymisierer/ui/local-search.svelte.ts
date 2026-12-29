import { SvelteMap } from 'svelte/reactivity';
import { LocalAiError } from '../../_shared/ollama.js';
import { mergeMark, searchWithLocalAi } from '../local-ai.js';
import type { TokenType } from '../types.js';

export type SearchPhase =
	| { kind: 'idle' }
	/** a search is due once the user stops typing */
	| { kind: 'waiting' }
	| { kind: 'busy'; done: number; total: number }
	| { kind: 'done'; unread: number }
	| { kind: 'error'; reason: LocalAiError['reason'] | 'failed' };

/**
 * the search with the model on this computer: where it stands and what it
 * found. Finds arrive piece by piece, and earlier ones stay until the whole
 * text is read, so nothing masked shows again in between.
 */
export class LocalSearch {
	/** value as written → placeholder type */
	readonly marks = new SvelteMap<string, TokenType>();
	phase = $state<SearchPhase>({ kind: 'idle' });

	#known = new SvelteMap<string, Map<string, TokenType>>();
	#controller: AbortController | null = null;
	#timer: ReturnType<typeof setTimeout> | undefined;

	/** whether finds may still come in */
	get isReading() {
		return this.phase.kind === 'waiting' || this.phase.kind === 'busy';
	}

	/**
	 * searches by itself after `delay` ms. After an error it waits for the
	 * user to try again: each attempt can bring up the browser's question
	 * about the local network.
	 */
	schedule(text: string, delay: number) {
		if (this.phase.kind === 'error') return;
		this.cancel();
		if (!text.trim()) return;
		this.phase = { kind: 'waiting' };
		this.#timer = setTimeout(() => void this.search(text), delay);
	}

	async search(text: string) {
		this.cancel();
		const own = new AbortController();
		this.#controller = own;
		const fresh = new SvelteMap<string, TokenType>();
		this.phase = { kind: 'busy', done: 0, total: 1 };
		try {
			const unread = await searchWithLocalAi(text, {
				signal: own.signal,
				known: this.#known,
				onprogress: (done, total) => (this.phase = { kind: 'busy', done, total }),
				onmarks: (found) => {
					for (const [value, type] of found) {
						mergeMark(fresh, value, type);
						this.marks.set(value, fresh.get(value)!);
					}
				}
			});
			if (unread === 0) {
				for (const value of [...this.marks.keys()]) {
					if (!fresh.has(value)) this.marks.delete(value);
				}
			}
			this.phase = { kind: 'done', unread };
		} catch (error) {
			if (own.signal.aborted) return;
			this.phase = {
				kind: 'error',
				reason: error instanceof LocalAiError ? error.reason : 'failed'
			};
		}
	}

	/** stops a due or running search; what it found so far stays marked */
	cancel() {
		clearTimeout(this.#timer);
		this.#controller?.abort();
		this.#controller = null;
		this.phase = { kind: 'idle' };
	}

	/** forgets the text and everything found in it, but not that the AI is out of reach */
	reset() {
		const last = this.phase;
		this.cancel();
		if (last.kind === 'error') this.phase = last;
		this.marks.clear();
		this.#known.clear();
	}
}
