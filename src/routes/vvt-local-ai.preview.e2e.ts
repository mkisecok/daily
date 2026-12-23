import { expect, test, type Page } from '@playwright/test';
import { makeDocx, p } from '../lib/tools/pseudonymisierer/document/fixture.js';

const OLLAMA = 'http://127.0.0.1:11434/api/chat';
const TEXT =
	'Bewerber schicken uns ihre Unterlagen per E-Mail. Sechs Monate nach der Absage löschen wir alles.';

const answer = (fields: Record<string, { saetze: number[]; wert: string | string[] }>) => ({
	json: { message: { content: JSON.stringify(fields) } }
});

async function readText(page: Page) {
	await page.goto('werkzeuge/vvt/eintraege?neu=1');
	await page.getByLabel('Oder Text einfügen').fill(TEXT);
	await page.getByRole('button', { name: 'Eingefügten Text auslesen' }).click();
}

test('a description fills the form with what the user ticks', async ({ page }) => {
	const asked: string[] = [];
	await page.route(OLLAMA, (route) => {
		asked.push(route.request().postData() ?? '');
		return route.fulfill(
			answer({
				bezeichnung: { saetze: [1], wert: 'Bewerbungen' },
				betroffene: { saetze: [1], wert: ['bewerber'] },
				loeschfristen: { saetze: [2], wert: 'Sechs Monate nach der Absage' }
			})
		);
	});
	await readText(page);

	const suggestions = page.locator('.suggestions li');
	await expect(suggestions).toHaveCount(3);
	await expect(suggestions.nth(2)).toContainText(
		'„Sechs Monate nach der Absage löschen wir alles.“'
	);
	expect(asked).toHaveLength(1);

	// the user ticks what is right; nothing is chosen beforehand
	await expect(page.getByRole('button', { name: 'Ausgewählte übernehmen (0)' })).toBeDisabled();
	await suggestions.nth(1).getByRole('checkbox').check();
	await suggestions.nth(2).getByRole('checkbox').check();
	await page.getByRole('button', { name: 'Ausgewählte übernehmen (2)' }).click();
	await expect(page.getByLabel('Fristen für die Löschung')).toHaveValue(
		'Sechs Monate nach der Absage'
	);
	await expect(
		page.locator('.field', { hasText: 'Kategorien betroffener Personen' })
	).toContainText('Bewerber');
	await expect(page.locator('#field-bezeichnung')).toHaveValue('');
});

test('without Ollama the form says so and shows the set-up', async ({ page }) => {
	await page.route(OLLAMA, (route) => route.abort('connectionrefused'));
	await readText(page);
	await expect(page.locator('.assist').getByRole('alert')).toHaveText(
		'Ollama antwortet nicht. Die Schritte zum Einrichten stehen unten.'
	);
	await expect(page.getByText('ollama pull ministral-3:8b')).toBeVisible();
});

test('a running reading can be cancelled', async ({ page }) => {
	await page.route(OLLAMA, () => {});
	await readText(page);
	await page.locator('.assist').getByRole('button', { name: 'Lesen abbrechen' }).click();
	await expect(page.locator('.assist').getByRole('status')).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Eingefügten Text auslesen' })).toBeEnabled();
});

test('a reading cancelled while its file opens never reaches the model', async ({ page }) => {
	let asked = 0;
	await page.route(OLLAMA, (route) => {
		asked++;
		return route.fulfill(answer({ bezeichnung: { saetze: [1], wert: 'Bewerbungen' } }));
	});
	await page.addInitScript(() => {
		const { arrayBuffer } = Blob.prototype;
		const opened = new Promise<void>((resolve) => Object.assign(window, { openFile: resolve }));
		Blob.prototype.arrayBuffer = async function () {
			await opened;
			return arrayBuffer.call(this);
		};
	});
	await page.goto('werkzeuge/vvt/eintraege?neu=1');
	const assist = page.locator('.assist');
	await assist.locator('input[type="file"]').setInputFiles({
		name: 'Beschreibung.docx',
		mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
		buffer: Buffer.from(makeDocx({ body: p(TEXT) }))
	});
	await expect(assist.getByRole('status')).toContainText('Beschreibung.docx');
	await assist.getByRole('button', { name: 'Lesen abbrechen' }).click();
	await page.evaluate(() => (window as unknown as { openFile: () => void }).openFile());
	await page.waitForTimeout(1500);
	await expect(assist.getByRole('status')).toHaveCount(0);
	await expect(page.locator('.suggestions')).toHaveCount(0);
	expect(asked).toBe(0);
});

test('a tool without a local reading offers none', async ({ page }) => {
	await page.goto('werkzeuge/tom-pruefung/eintraege?neu=1');
	await expect(page.locator('#field-auftragnehmer')).toBeVisible();
	await expect(page.locator('.assist')).toHaveCount(0);
});
