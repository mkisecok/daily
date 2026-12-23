import type { RecordData } from '../../records/types.js';
import { advicePrompt, adviceSchema, readAdvice, type Advice, type Locale } from './advice.js';
import { adviceTopics } from '../advice.js';
import { askOllama } from './ollama.js';

const CONTEXT_TOKENS = 8192;
const ANSWER_TOKENS = 900;

export type AdviceRequest = {
	tool: string;
	/** the weak spot within the record */
	topic: string;
	data: RecordData;
	inPlace?: string[];
	locale: Locale;
	/** the model on the user's own computer answers, not one on the server */
	local: boolean;
};

/** answers of this page by weak spot and facts, so going back to one does not ask again */
const answers = new Map<string, Advice>();

const topicOf = ({ tool, topic, data, inPlace, locale }: AdviceRequest) =>
	adviceTopics[tool]?.(data, topic, locale, inPlace) ?? null;

const keyOf = (request: AdviceRequest) =>
	JSON.stringify([request.tool, request.topic, request.locale, topicOf(request)]);

export const hasAdviceTopic = (request: AdviceRequest) => topicOf(request) !== null;

export const knownAdvice = (request: AdviceRequest) => answers.get(keyOf(request)) ?? null;

async function askServer(request: AdviceRequest, signal: AbortSignal): Promise<Advice | null> {
	const { tool, topic, data, inPlace, locale } = request;
	const response = await fetch('/api/ai/massnahmen', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ tool, topic, data, inPlace, locale }),
		signal
	});
	const body = await response.json().catch(() => null);
	return body?.ok ? body.advice : null;
}

async function askLocally(
	request: AdviceRequest,
	signal: AbortSignal,
	onPartial: (advice: Advice) => void
): Promise<Advice | null> {
	const topic = topicOf(request);
	if (!topic) return null;

	const reply = await askOllama({
		...advicePrompt(topic, request.locale),
		format: adviceSchema(topic),
		contextTokens: CONTEXT_TOKENS,
		answerTokens: ANSWER_TOKENS,
		signal,
		onPartial: (answer) => {
			const advice = readAdvice(answer, topic, true);
			if (advice) onPartial(advice);
		}
	});
	return reply === null ? null : readAdvice(reply, topic);
}

/**
 * the AI's recommendation for one weak spot, or null without a usable answer.
 * `onPartial` gets what the local model has written so far. Throws a
 * `LocalAiError` when the model on this computer is out of reach.
 */
export async function askAdvice(
	request: AdviceRequest,
	signal: AbortSignal,
	onPartial: (advice: Advice) => void
): Promise<Advice | null> {
	const advice = request.local
		? await askLocally(request, signal, onPartial)
		: await askServer(request, signal);
	if (advice) answers.set(keyOf(request), advice);
	return advice;
}
