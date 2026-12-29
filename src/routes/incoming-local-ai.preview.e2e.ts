import { expect, test, type Page } from '@playwright/test';

const OLLAMA = 'http://127.0.0.1:11434/api/chat';

type Answers = Record<string, { saetze: number[]; wert?: string | number | string[] }>;

/** pastes a text into the form of a new entry and lets the mocked model answer */
async function read(page: Page, tool: string, text: string, answers: Answers) {
	await page.route(OLLAMA, (route) =>
		route.fulfill({ json: { message: { content: JSON.stringify(answers) } } })
	);
	await page.goto(`werkzeuge/${tool}/eintraege?neu=1`);
	await page.getByLabel('Oder Text einfügen').fill(text);
	await page.getByRole('button', { name: 'Eingefügten Text auslesen' }).click();
	return page.locator('.suggestions li');
}

const fieldOf = (page: Page, label: string) => page.locator('div.field', { hasText: label });

test('a request fills in receipt, channel and each right that is ticked', async ({ page }) => {
	const suggestions = await read(
		page,
		'betroffenenanfrage',
		`Von: Sabine Krause <s.krause@example.org>
Gesendet: Montag, 28. Dezember 2026 09:14

Bitte teilen Sie mir mit, welche Daten Sie über mich gespeichert haben.
Danach sollen Sie alles löschen.`,
		{
			recht_auskunft: { saetze: [3], wert: 'ja' },
			recht_loeschung: { saetze: [4], wert: 'ja' }
		}
	);
	await expect(suggestions).toHaveCount(4);
	await expect(suggestions.nth(0)).toContainText('28.12.2026 09:14');
	await expect(suggestions.nth(2)).toContainText('Geltend gemachte Rechte');
	for (const index of [0, 2, 3]) await suggestions.nth(index).getByRole('checkbox').check();
	await page.getByRole('button', { name: 'Ausgewählte übernehmen (3)' }).click();
	await expect(fieldOf(page, 'Eingang am')).toContainText(/28\D+12\D+2026\D+09:14/);
	const rights = fieldOf(page, 'Geltend gemachte Rechte');
	await expect(rights).toContainText('Auskunft (Art. 15)');
	await expect(rights).toContainText('Löschung (Art. 17)');
});

test('a letter from the authority brings its deadline and its questions', async ({ page }) => {
	const suggestions = await read(
		page,
		'aufsichtsanfrage',
		`Aktenzeichen: 43.2.1-8812/26
1. Ist die Anfrage vom 3. September 2026 eingegangen?
2. Warum wurde sie nicht beantwortet?
Ihre Antwort erwarte ich bis zum 18. Januar 2027.`,
		{
			aktenzeichen: { saetze: [1], wert: '43.2.1-8812/26' },
			frist: { saetze: [4], wert: '2027-01-18' },
			fragen: { saetze: [2, 3] }
		}
	);
	await expect(suggestions).toHaveCount(3);
	for (const row of await suggestions.all()) await row.getByRole('checkbox').check();
	await page.getByRole('button', { name: 'Ausgewählte übernehmen (3)' }).click();
	await expect(fieldOf(page, 'Antwortfrist der Behörde')).toContainText(/18\D+01\D+2027/);
	await expect(page.locator('#field-fragen')).toHaveValue(
		'1. Ist die Anfrage vom 3. September 2026 eingegangen?\n2. Warum wurde sie nicht beantwortet?'
	);
});

test('the report of a breach gives awareness and number, never the time it was sent', async ({
	page
}) => {
	const suggestions = await read(
		page,
		'datenpanne',
		`Gesendet: Montag, 28. Dezember 2026 10:05
Heute um 8:40 Uhr rief eine Bewerberin an, sie hat eine Liste mit 43 Bewerbern bekommen.`,
		{
			kenntnis: { saetze: [2], wert: '2026-12-28T08:40' },
			anzahl_betroffene: { saetze: [2], wert: 43 }
		}
	);
	await expect(suggestions).toHaveCount(2);
	for (const row of await suggestions.all()) await row.getByRole('checkbox').check();
	await page.getByRole('button', { name: 'Ausgewählte übernehmen (2)' }).click();
	await expect(fieldOf(page, 'Kenntnis am')).toContainText(/28\D+12\D+2026\D+08:40/);
	await expect(page.locator('#field-anzahl_betroffene')).toHaveValue('43');
});

test('documents of a provider answer only points in scope and note where it says so', async ({
	page
}) => {
	const finds = [
		{ satz: 1, stand: 'gilt', aussage: 'v_training_nein' },
		{ satz: 2, stand: 'gilt', aussage: 'v_standort_1' }
	];
	await page.route(OLLAMA, (route) =>
		route.fulfill({ json: { message: { content: JSON.stringify({ funde: finds }) } } })
	);
	await page.goto('werkzeuge/ki-einfuehrung/eintraege?neu=1');
	const paste = page.getByLabel('Oder Text einfügen');
	const read = page.getByRole('button', { name: 'Eingefügten Text auslesen' });
	const suggestions = page.locator('.suggestions li');
	const text =
		'We may use Customer Content to improve our models and services.\nCustomer Content is hosted in Frankfurt, Germany.';

	await paste.fill(text);
	await read.click();
	await expect(suggestions).toHaveCount(1);
	await page.getByRole('button', { name: 'Verwerfen' }).click();

	await page
		.getByRole('button', { name: 'Eingaben oder Ausgaben enthalten personenbezogene Daten' })
		.click();
	await read.click();
	await expect(suggestions).toHaveCount(2);
	for (const row of await suggestions.all()) await row.getByRole('checkbox').check();
	await page.getByRole('button', { name: 'Ausgewählte übernehmen (2)' }).click();
	await expect(page.locator('input[name$="v_training"][value="nein"]')).toBeChecked();
});
