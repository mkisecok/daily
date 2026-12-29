import { expect, test } from '@playwright/test';

const OLLAMA = 'http://127.0.0.1:11434/api/chat';

test('a description answers questions, and the rules of the questionnaire decide', async ({
	page
}) => {
	const cited = { s_ai: [2], h_employment: [1], x_profiling: [1] };
	await page.route(OLLAMA, (route) =>
		route.fulfill({ json: { message: { content: JSON.stringify(cited) } } })
	);
	await page.goto('werkzeuge/risikoklassifizierung/pruefen/', { waitUntil: 'networkidle' });
	const panel = page.getByRole('region', { name: 'Fragen aus einer Beschreibung beantworten' });
	await panel
		.getByLabel('Beschreibung', { exact: true })
		.fill(
			'Die Software bewertet Bewerbungen und schlägt eine Reihenfolge vor. Dahinter steckt ein trainiertes Modell.'
		);
	await panel.getByRole('button', { name: 'Antworten vorschlagen' }).click();
	const rows = panel.locator('.suggestions li');
	await expect(rows).toHaveCount(3);
	for (const row of await rows.all()) await row.getByRole('checkbox').check();
	await panel.getByRole('button', { name: 'Ausgewählte übernehmen (3)' }).click();

	await expect(page.locator('input[name="answer.s_ai"][value="yes"]')).toBeChecked();
	await expect(page.locator('input[name="answer.h_employment"][value="yes"]')).toBeChecked();
	// everything the description does not answer stays open
	await expect(page.locator('input[name="answer.h_justice"]:checked')).toHaveCount(0);

	// the taken answers are kept like chosen ones
	await page.reload({ waitUntil: 'networkidle' });
	await expect(page.locator('input[name="answer.h_employment"][value="yes"]')).toBeChecked();
});

test('a description that answers nothing says so', async ({ page }) => {
	await page.route(OLLAMA, (route) => route.fulfill({ json: { message: { content: '{}' } } }));
	await page.goto('werkzeuge/dsfa-schwellwert/pruefen/', { waitUntil: 'networkidle' });
	await page
		.getByLabel('Beschreibung', { exact: true })
		.fill('Wir verschicken einmal im Monat einen Newsletter an rund 300 Empfänger.');
	await page.getByRole('button', { name: 'Antworten vorschlagen' }).click();
	await expect(page.getByText('Ihre Beschreibung beantwortet keine weitere Frage')).toBeVisible();
});

test('a questionnaire without a reading shows no panel', async ({ page }) => {
	await page.goto('werkzeuge/interessenabwaegung/pruefen/', { waitUntil: 'networkidle' });
	await expect(page.locator('fieldset.row').first()).toBeVisible();
	await expect(page.locator('.assist')).toHaveCount(0);
});
