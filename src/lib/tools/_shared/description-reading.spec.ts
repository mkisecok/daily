import { describe, expect, it } from 'vitest';
import screening from '../dsfa-schwellwert/catalog.json' with { type: 'json' };
import { POINTS as SCREENING, reading as screeningReading } from '../dsfa-schwellwert/reading.js';
import classification from '../risikoklassifizierung/catalog.json' with { type: 'json' };
import { POINTS as RISK, reading as riskReading } from '../risikoklassifizierung/reading.js';
import { answeredIn, type DescribedPoint } from './description-reading.js';

const idsOf = (catalog: { sections: { questions: { id: string }[] }[] }) =>
	catalog.sections.flatMap(({ questions }) => questions.map(({ id }) => id));

const answered = (points: DescribedPoint[], text: string, cited: Record<string, number[]> = {}) =>
	answeredIn(JSON.stringify(cited), text.split('\n'), points)!.map(({ field }) => field);

/** a model on the user's computer that gives the same answer to everything */
const model = (cited: Record<string, number[]>) => ({
	signal: new AbortController().signal,
	fetchFn: (async () =>
		new Response(
			JSON.stringify({ message: { content: JSON.stringify(cited) } })
		)) as unknown as typeof fetch
});

describe('reading a description into a questionnaire', () => {
	it('asks only questions of the questionnaire', () => {
		expect(idsOf(classification)).toEqual(expect.arrayContaining(RISK.map(({ id }) => id)));
		expect(idsOf(screening)).toEqual(expect.arrayContaining(SCREENING.map(({ id }) => id)));
	});

	it('leaves everything that lowers the result to the user', () => {
		const asked = RISK.map(({ id }) => id);
		for (const id of ['s_excluded', 'x_procedural', 'x_improve', 'x_patterns', 'x_preparatory']) {
			expect(asked).not.toContain(id);
		}
		expect(SCREENING.map(({ id }) => id)).not.toContain('art35_10');
	});

	it('answers several questions with one sentence', () => {
		const text = 'Ein trainiertes Modell schlägt eine Reihenfolge der Bewerbungen vor.';
		expect(answered(RISK, text, { s_ai: [1], h_employment: [1], x_profiling: [1] })).toEqual([
			's_ai',
			'h_employment',
			'x_profiling'
		]);
	});

	it('drops a sentence that does not speak of the question', () => {
		const visits = 'Am Monatsende sieht die Leitung, wer wie viele Kunden besucht hat.';
		expect(answered(SCREENING, visits, { c9: [1], c5: [1] })).toEqual([]);
		const maintenance = 'Eine KI sagt voraus, welche Maschinen bald gewartet werden müssen.';
		expect(answered(RISK, maintenance, { h_annex1: [1] })).toEqual([]);
	});

	it('knows biometric data by the word, but not where it is ruled out', () => {
		expect(answered(SCREENING, 'Die Tür öffnet per Gesichtserkennung.')).toEqual(['dsk_sensibel']);
		expect(answered(SCREENING, 'Wir speichern keinen Fingerabdruck.')).toEqual([]);
	});

	it('sees staff watched at work without the help of the model', () => {
		const text =
			'Die Fahrzeuge unserer 40 Außendienstler haben GPS-Sender.\nDie Disposition sieht den ganzen Tag, wo jeder Wagen steht.';
		expect(answered(SCREENING, text)).toEqual(['c3', 'c7']);
	});

	it('answers the questions that follow from another one', async () => {
		const text = 'Die Software zeigt, wie gestresst die Agenten klingen.';
		const emotion = await riskReading.local!.read(text, model({ p_emotionwork: [1] }));
		expect(emotion!.map(({ field }) => field)).toEqual([
			'p_emotionwork',
			'h_biometrics',
			't_emotion'
		]);
		const gps = 'Die Fahrzeuge haben GPS-Sender.';
		const location = await screeningReading.local!.read(gps, model({ dsk_ort: [1] }));
		expect(location!.map(({ field }) => field)).toEqual(['dsk_ort', 'c4']);
	});

	it('takes no "no" from the model on the server', () => {
		const reply = JSON.stringify({
			s_ai: { value: 'nein', quote: 'Die Tabelle rechnet nach fester Formel.' }
		});
		expect(
			riskReading.suggestionsFrom(reply, 'Die Tabelle rechnet nach fester Formel.', [])
		).toEqual([]);
	});
});
