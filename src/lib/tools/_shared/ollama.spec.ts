import { describe, expect, it } from 'vitest';
import { askOllama, isBlockedBySafari, isLocalOrigin, LocalAiError } from './ollama.js';

const SAFARI =
	'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15';
const CHROME =
	'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';

const ask = (fetchFn: typeof fetch) =>
	askOllama({
		system: 's',
		input: 'i',
		format: {},
		contextTokens: 4096,
		answerTokens: 100,
		signal: new AbortController().signal,
		fetchFn
	});

describe('the address of the page', () => {
	it('needs no permission in Ollama only on this computer', () => {
		expect(isLocalOrigin('http://localhost:4175')).toBe(true);
		expect(isLocalOrigin('http://127.0.0.1')).toBe(true);
		expect(isLocalOrigin('https://localhost.example.org')).toBe(false);
	});

	it('is out of reach for Safari when online, and for no other browser', () => {
		expect(isBlockedBySafari('https://daily.example', SAFARI)).toBe(true);
		expect(isBlockedBySafari('https://daily.example', CHROME)).toBe(false);
		expect(isBlockedBySafari('http://localhost:4175', SAFARI)).toBe(false);
	});
});

describe('askOllama', () => {
	it('gives the text of the answer, and null when there is none', async () => {
		expect(await ask(async () => Response.json({ message: { content: '{}' } }))).toBe('{}');
		expect(await ask(async () => Response.json({}))).toBeNull();
		expect(await ask(async () => new Response('', { status: 500 }))).toBeNull();
	});

	it('tells a missing model from an Ollama that does not answer', async () => {
		await expect(ask(async () => new Response('', { status: 404 }))).rejects.toEqual(
			new LocalAiError('model')
		);
		await expect(ask(async () => new Response('', { status: 403 }))).rejects.toEqual(
			new LocalAiError('offline')
		);
		await expect(ask(async () => Promise.reject(new TypeError('refused')))).rejects.toEqual(
			new LocalAiError('offline')
		);
	});

	it('gives nothing when the model breaks off midway', async () => {
		const lines =
			'{"message":{"content":"Die Schwere ist hoch, weil"}}\n{"error":"runner stopped"}\n';
		const answer = await askOllama({
			system: 's',
			input: 'i',
			contextTokens: 4096,
			answerTokens: 100,
			signal: new AbortController().signal,
			onPartial: () => {},
			fetchFn: async () => new Response(lines)
		});
		expect(answer).toBeNull();
	});

	it('hands over the answer as it is written, whatever the network cuts in two', async () => {
		const lines = ['Für', ' die', ' Prüfung'].map(
			(content) => `${JSON.stringify({ message: { content } })}\n`
		);
		const bytes = new TextEncoder().encode(lines.join(''));
		const seen: string[] = [];
		const body = new ReadableStream({
			start(controller) {
				for (let at = 0; at < bytes.length; at += 7) controller.enqueue(bytes.slice(at, at + 7));
				controller.close();
			}
		});
		const answer = await askOllama({
			system: 's',
			input: 'i',
			contextTokens: 4096,
			answerTokens: 100,
			signal: new AbortController().signal,
			onPartial: (text) => seen.push(text),
			fetchFn: async () => new Response(body)
		});
		expect(answer).toBe('Für die Prüfung');
		expect(seen).toContain('Für die');
	});
});
