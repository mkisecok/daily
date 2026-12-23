/** Ollama's own address on this computer; the text goes nowhere else */
const OLLAMA_URL = 'http://127.0.0.1:11434/api/chat';
export const LOCAL_MODEL = 'ministral-3:8b';

/** the first request also loads the model, which takes a while on a slow disk */
const TIMEOUT_MS = 180_000;

/**
 * `offline`: Ollama does not answer or refuses this page; `model`: the model
 * is not downloaded; `browser`: Safari does not let an online page reach
 * this computer
 */
export class LocalAiError extends Error {
	constructor(
		readonly reason: 'offline' | 'model' | 'browser',
		options?: ErrorOptions
	) {
		super(reason, options);
	}
}

const LOCAL_ORIGIN_RE = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/;
const SAFARI_RE = /^(?!.*(?:Chrome|Chromium|Android)).*Safari\//;

/** Ollama answers pages of this computer; any other address has to be allowed once */
export const isLocalOrigin = (origin: string) => LOCAL_ORIGIN_RE.test(origin);

/** WebKit blocks a request from an https page to this computer, whatever Ollama allows */
export const isBlockedBySafari = (origin: string, userAgent: string) =>
	origin.startsWith('https:') && !isLocalOrigin(origin) && SAFARI_RE.test(userAgent);

export type OllamaRequest = {
	system: string;
	input: string;
	/** JSON schema the answer has to follow */
	format: object;
	/** tokens the model holds at once: instruction, input and answer; Ollama cuts off what is over */
	contextTokens: number;
	/** an answer that runs in circles is cut here */
	answerTokens: number;
	signal: AbortSignal;
	fetchFn?: typeof fetch;
};

/** the model's answer as text, or null when it took too long or was no answer */
export async function askOllama(request: OllamaRequest): Promise<string | null> {
	const { signal, fetchFn = fetch } = request;
	const timeout = AbortSignal.timeout(TIMEOUT_MS);
	let response: Response;
	try {
		response = await fetchFn(OLLAMA_URL, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				model: LOCAL_MODEL,
				stream: false,
				format: request.format,
				options: {
					temperature: 0,
					seed: 1,
					num_ctx: request.contextTokens,
					num_predict: request.answerTokens
				},
				messages: [
					{ role: 'system', content: request.system },
					{ role: 'user', content: request.input }
				]
			}),
			signal: AbortSignal.any([signal, timeout])
		});
	} catch (error) {
		signal.throwIfAborted();
		if (timeout.aborted) return null;
		const blocked =
			typeof location !== 'undefined' && isBlockedBySafari(location.origin, navigator.userAgent);
		throw new LocalAiError(blocked ? 'browser' : 'offline', { cause: error });
	}
	if (response.status === 404) throw new LocalAiError('model');
	if (response.status === 403) throw new LocalAiError('offline');
	if (!response.ok) return null;
	const body = (await response.json().catch(() => null)) as {
		message?: { content?: unknown };
	} | null;
	signal.throwIfAborted();
	const content = body?.message?.content;
	return typeof content === 'string' ? content : null;
}
