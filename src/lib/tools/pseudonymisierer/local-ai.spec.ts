import { describe, expect, it, vi } from 'vitest';
import { buildRun, detect } from './detect.js';
import { LOCAL_MODEL, LocalAiError } from '../_shared/ollama.js';
import { mergeMark, piecesOf, searchWithLocalAi, toMarks } from './local-ai.js';
import { DEFAULT_OFF, RULE_KEYS } from './rules.js';
import type { TokenType } from './types.js';

const RULES = new Set(RULE_KEYS.filter((key) => !DEFAULT_OFF.has(key)));

const pseudonymised = (text: string, marks: [string, TokenType][], muted: string[] = []) =>
	buildRun(text, detect(text, RULES, new Map(), new Set(muted), [], new Map(marks))).text;

const reply = (findings: unknown) =>
	new Response(JSON.stringify({ message: { content: JSON.stringify({ findings }) } }));

describe('toMarks', () => {
	it('marks a value as the text writes it and drops what is not in the text', () => {
		const text = 'hallo, frau steinbrück hat angerufen';
		expect([...toMarks(text, [{ value: 'Frau Steinbrück', type: 'NAME' }])]).toEqual([
			['steinbrück', 'NAME']
		]);
		expect(toMarks(text, [{ value: 'Mehmet', type: 'NAME' }]).size).toBe(0);
	});

	it('finds a value across a line break', () => {
		const marks = toMarks('Es fehlt Imke\nFolkerts.', [{ value: 'Imke Folkerts', type: 'NAME' }]);
		expect([...marks.keys()]).toEqual(['Imke\nFolkerts']);
	});

	it('gives every sensitive detail one type, whatever category the model chose', () => {
		const marks = toMarks('Sie hat eine Angststörung.', [
			{ value: 'Angststörung', type: 'SEXUALITY' }
		]);
		expect(marks.get('Angststörung')).toBe('SENSITIVE');
	});

	it('leaves out laws, dates and the roles of data protection law', () => {
		const text = 'Der Verantwortliche meldet nach Art. 33 DSGVO am 03.12.2026 um 22:41 Uhr.';
		const marks = toMarks(text, [
			{ value: 'Verantwortliche', type: 'NAME' },
			{ value: 'Art. 33 DSGVO', type: 'ADDRESS' },
			{ value: '03.12.2026', type: 'NUMBER' },
			{ value: '22:41 Uhr', type: 'NUMBER' }
		]);
		expect(marks.size).toBe(0);
	});

	it('reads contact details by their shape', () => {
		const marks = toMarks('a@b.de, 0711 123, Neckarufer 12', [
			{ value: 'a@b.de', type: 'NAME' },
			{ value: '0711 123', type: 'CONTACT' },
			{ value: 'Neckarufer 12', type: 'CONTACT' }
		]);
		expect([...marks.values()]).toEqual(['EMAIL', 'PHONE', 'ADDRESS']);
	});

	it('takes a contact without a number for a company, not an address', () => {
		const marks = toMarks('Die Nordwind Logistik GmbH kündigt.', [
			{ value: 'Nordwind Logistik GmbH', type: 'CONTACT' }
		]);
		expect(marks.get('Nordwind Logistik GmbH')).toBe('ORGANISATION');
	});

	it('marks a sensitive word as the text inflects or extends it', () => {
		const text = 'Wegen eines Bandscheibenvorfalls fehlt er, danach folgt die Krebstherapie.';
		const marks = toMarks(text, [
			{ value: 'Bandscheibenvorfall', type: 'HEALTH' },
			{ value: 'Krebs', type: 'HEALTH' }
		]);
		expect([...marks.keys()]).toEqual(['Bandscheibenvorfalls', 'Krebstherapie']);
	});

	it('marks the genitive of a name, but no other word that starts like it', () => {
		const marks = toMarks('Jans Vertrag endet im Januar. Jane bleibt.', [
			{ value: 'Jan', type: 'NAME' }
		]);
		expect([...marks.keys()]).toEqual(['Jans']);
	});

	it('leaves other words alone that hold a sensitive one', () => {
		const text = 'Seine Sucht ist bekannt. Er hat uns besucht und suchte Rat.';
		expect([...toMarks(text, [{ value: 'Sucht', type: 'HEALTH' }]).keys()]).toEqual(['Sucht']);
	});
});

describe('mergeMark', () => {
	it('lets a sensitive reading win over a company, never over a name', () => {
		const marks = new Map<string, TokenType>([
			['ver.di', 'ORGANISATION'],
			['Imke Folkerts', 'NAME']
		]);
		mergeMark(marks, 'ver.di', 'SENSITIVE');
		mergeMark(marks, 'Imke Folkerts', 'SENSITIVE');
		mergeMark(marks, 'ver.di', 'ORGANISATION');
		expect([...marks.values()]).toEqual(['SENSITIVE', 'NAME']);
	});
});

describe('detect with marks of the local AI', () => {
	it('adds names no rule knows, and their parts where they stand alone', () => {
		expect(
			pseudonymised('Tamme Harms rief an. Später schrieb Harms.', [['Tamme Harms', 'NAME']])
		).toBe('«NAME_1» rief an. Später schrieb «NAME_2».');
	});

	it('takes over a shorter finding of the same type', () => {
		expect(
			pseudonymised('Es schreibt Dr. Hedda von Rautenfeld.', [['Hedda von Rautenfeld', 'NAME']])
		).toBe('Es schreibt Dr. «NAME_1».');
	});

	it('keeps the rest of a mark when a rule holds part of it', () => {
		expect(
			pseudonymised('Büro: Haus Seeblick, info@example.de', [
				['Haus Seeblick, info@example.de', 'ADDRESS']
			])
		).toBe('Büro: «ADDRESS_1», «EMAIL_1»');
	});

	it('leaves the type to the rule for the same value', () => {
		expect(
			pseudonymised('IBAN DE89 3704 0044 0532 0130 00', [['DE89 3704 0044 0532 0130 00', 'PHONE']])
		).toBe('IBAN «NUMBER_1»');
	});

	it('can be switched off like any finding', () => {
		expect(pseudonymised('Lohse kommt.', [['Lohse', 'NAME']], ['Lohse'])).toBe('Lohse kommt.');
	});
});

describe('searchWithLocalAi', () => {
	const run = (text: string, fetchFn: typeof fetch, signal = new AbortController().signal) => {
		const marks = new Map<string, TokenType>();
		const progress: string[] = [];
		const result = searchWithLocalAi(text, {
			fetchFn,
			signal,
			onprogress: (done, total) => progress.push(`${done}/${total}`),
			onmarks: (found) => found.forEach((type, value) => marks.set(value, type))
		});
		return { result, marks, progress };
	};

	it('asks this computer only, twice per piece', async () => {
		const fetchFn = vi.fn<typeof fetch>(async () => reply([{ value: 'Lohse', type: 'NAME' }]));
		const { result, marks, progress } = run('Lohse kommt morgen.', fetchFn);
		expect(await result).toBe(0);
		expect([...marks]).toEqual([['Lohse', 'NAME']]);
		expect(progress).toEqual(['0/1']);
		expect(fetchFn).toHaveBeenCalledTimes(2);
		for (const [url, init] of fetchFn.mock.calls) {
			expect(url).toBe('http://127.0.0.1:11434/api/chat');
			expect(JSON.parse(String(init?.body)).model).toBe(LOCAL_MODEL);
		}
	});

	it('says why it cannot start', async () => {
		const offline = run('Text', async () => {
			throw new TypeError('Failed to fetch');
		});
		await expect(offline.result).rejects.toEqual(new LocalAiError('offline'));
		const missing = run('Text', async () => new Response('{}', { status: 404 }));
		await expect(missing.result).rejects.toEqual(new LocalAiError('model'));
	});

	it('asks again in halves after an unusable answer, and counts what stays unread', async () => {
		const text = 'Ein Satz ohne Namen. '.repeat(20);
		let calls = 0;
		const once = run(text, async () => (calls++ === 0 ? new Response('{}') : reply([])));
		expect(await once.result).toBe(0);
		expect(calls).toBeGreaterThan(2);
		const never = run(text, async () => new Response('{}'));
		expect(await never.result).toBe(1);
	});

	it('keeps what one half gave when the other cannot be read', async () => {
		const filler = 'Ein Satz ohne Namen. '.repeat(10);
		const text = `Lohse kommt. ${filler}\n\nEs folgt der Rest. ${filler}Auch Harms kommt.`;
		const answerHalf = (name: string) => async (_: unknown, init?: RequestInit) => {
			const piece: string = JSON.parse(String(init?.body)).messages[1].content;
			const isHalf = piece.length < text.length / 1.5;
			return isHalf && piece.includes(name)
				? reply([{ value: name, type: 'NAME' }])
				: new Response('{}');
		};
		for (const name of ['Lohse', 'Harms']) {
			const { result, marks } = run(text, answerHalf(name));
			expect(await result).toBe(1);
			expect([...marks.keys()]).toEqual([name]);
		}
	});

	it('reads a piece it already knows no second time, unless it stayed unread', async () => {
		const known = new Map<string, Map<string, TokenType>>();
		const options = {
			known,
			signal: new AbortController().signal,
			onprogress: () => {}
		};
		const unusable = vi.fn<typeof fetch>(async () => new Response('{}'));
		await searchWithLocalAi('Lohse kommt.', { ...options, onmarks: () => {}, fetchFn: unusable });
		expect(known.size).toBe(0);

		const fetchFn = vi.fn<typeof fetch>(async () => reply([{ value: 'Lohse', type: 'NAME' }]));
		await searchWithLocalAi('Lohse kommt.', { ...options, onmarks: () => {}, fetchFn });
		const again = new Map<string, TokenType>();
		await searchWithLocalAi('Lohse kommt.', {
			...options,
			onmarks: (found) => found.forEach((type, value) => again.set(value, type)),
			fetchFn
		});
		expect(fetchFn).toHaveBeenCalledTimes(2);
		expect([...again]).toEqual([['Lohse', 'NAME']]);
	});

	it('stops when it is cancelled', async () => {
		const controller = new AbortController();
		const { result } = run(
			'Text',
			async () => {
				controller.abort();
				return reply([]);
			},
			controller.signal
		);
		await expect(result).rejects.toMatchObject({ name: 'AbortError' });
	});
});

describe('piecesOf', () => {
	it('keeps the whole text, in pieces short enough for the model', () => {
		const text = `${'Ein Satz mit Inhalt. '.repeat(200)}\f${'Zweite Seite. '.repeat(10)}`;
		const pieces = piecesOf(text);
		expect(pieces.every((piece) => piece.length <= 1210)).toBe(true);
		expect(pieces.join('')).toBe(text.replace('\f', ''));
	});
});
