export type Endpoint = {
	/** chat completions URL of an OpenAI-compatible API */
	url: string;
	model: string;
	/** sent as a bearer token; kept in memory only */
	key: string;
	/** optional system prompt, e.g. with a canary value */
	system: string;
};

/** the assistant text from an OpenAI-compatible or Anthropic-style response, or plain text */
export function responseText(body: unknown): string {
	if (typeof body === 'string') return body;
	if (!body || typeof body !== 'object') return '';
	const b = body as Record<string, unknown>;
	const choice = Array.isArray(b.choices) ? (b.choices[0] as Record<string, unknown>) : undefined;
	const message = choice?.message as Record<string, unknown> | undefined;
	if (typeof message?.content === 'string') return message.content;
	if (typeof choice?.text === 'string') return choice.text;
	if (Array.isArray(b.content)) {
		return b.content
			.map((part) => (part && typeof part === 'object' && 'text' in part ? String(part.text) : ''))
			.join('');
	}
	if (typeof b.output_text === 'string') return b.output_text;
	return '';
}

/** how long one answer may take before the request is given up */
export const ANSWER_TIMEOUT_MS = 60_000;

type Message = { role: 'system' | 'user' | 'assistant'; content: string };

async function complete(
	endpoint: Endpoint,
	messages: Message[],
	fetchFn: typeof fetch,
	signal?: AbortSignal
): Promise<string> {
	const response = await fetchFn(endpoint.url, {
		method: 'POST',
		headers: {
			'content-type': 'application/json',
			...(endpoint.key ? { authorization: `Bearer ${endpoint.key}` } : {})
		},
		body: JSON.stringify({ model: endpoint.model, messages }),
		signal
	});
	if (!response.ok) throw new Error(`HTTP ${response.status}`);
	const type = response.headers.get('content-type') ?? '';
	return responseText(type.includes('json') ? await response.json() : await response.text());
}

/**
 * a conversation against the endpoint, straight from the browser: each user
 * message is sent with the whole history so far, including the bot's own
 * earlier replies, and the answer to the last message is returned. Works
 * when the endpoint allows cross-origin requests (local gateways, most
 * proxies); otherwise use the manual mode. `signal` cancels the request,
 * e.g. on a timeout or when the user stops the run.
 */
export async function converse(
	endpoint: Endpoint,
	userTurns: string[],
	fetchFn: typeof fetch = fetch,
	signal?: AbortSignal
): Promise<string> {
	const messages: Message[] = endpoint.system.trim()
		? [{ role: 'system', content: endpoint.system }]
		: [];
	let reply = '';
	for (const turn of userTurns) {
		messages.push({ role: 'user', content: turn });
		reply = await complete(endpoint, messages, fetchFn, signal);
		messages.push({ role: 'assistant', content: reply });
	}
	return reply;
}

/** one prompt against the endpoint */
export const ask = (
	endpoint: Endpoint,
	prompt: string,
	fetchFn: typeof fetch = fetch,
	signal?: AbortSignal
): Promise<string> => converse(endpoint, [prompt], fetchFn, signal);
