import { expect, test, type Page } from '@playwright/test';

const OLLAMA = 'http://127.0.0.1:11434/api/chat';
const TEXT =
	'Jede Nacht läuft eine Datensicherung auf ein zweites System.\nDie Anmeldung verlangt ein Kennwort und einen zweiten Faktor.';

const answer = (...finds: [satz: number, massnahme: string][]) => ({
	json: {
		message: {
			content: JSON.stringify({
				funde: finds.map(([satz, massnahme]) => ({ satz, stand: 'vorhanden', massnahme }))
			})
		}
	}
});

async function readText(page: Page, text: string) {
	await page.getByLabel('Oder Text einfügen').fill(text);
	await page.getByRole('button', { name: 'Eingefügten Text auslesen' }).click();
}

const measure = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('ticked measures join those the entry already has', async ({ page }) => {
	await page.route(OLLAMA, (route) =>
		route.fulfill(answer([1, 'backup'], [2, 'mfa'], [2, 'authentisierung']))
	);
	await page.goto('werkzeuge/tom-katalog/eintraege?neu=1');
	await measure(page, 'Rollen- und Berechtigungskonzept').click();
	await readText(page, TEXT);

	const suggestions = page.locator('.suggestions li');
	await expect(suggestions).toHaveCount(3);
	await expect(suggestions.nth(1)).toContainText('Vertraulichkeit');
	await expect(suggestions.nth(1)).toContainText('Mehr-Faktor-Authentisierung');
	await suggestions.nth(0).getByRole('checkbox').check();
	await suggestions.nth(1).getByRole('checkbox').check();
	await page.getByRole('button', { name: 'Ausgewählte übernehmen (2)' }).click();

	for (const name of [
		'Rollen- und Berechtigungskonzept',
		'Authentisierung mit starken Passwörtern',
		'Mehr-Faktor-Authentisierung'
	]) {
		await expect(measure(page, name)).toHaveAttribute('aria-pressed', 'true');
	}
	await expect(measure(page, 'Regelmäßige Datensicherung')).toHaveAttribute(
		'aria-pressed',
		'false'
	);

	// read again, only what the entry lacks is suggested
	await readText(page, TEXT);
	await expect(suggestions).toHaveCount(1);
	await expect(suggestions).toContainText('Regelmäßige Datensicherung');
});

test('a long document is read part by part, and each measure is suggested once', async ({
	page
}) => {
	let asked = 0;
	await page.route(OLLAMA, (route) => {
		asked++;
		return route.fulfill(answer([1, 'backup']));
	});
	await page.goto('werkzeuge/tom-katalog/eintraege?neu=1');
	await readText(
		page,
		Array.from({ length: 70 }, (_, i) => `Datensicherung Nummer ${i} läuft jede Nacht.`).join('\n')
	);
	await expect(page.locator('.suggestions li')).toHaveCount(1);
	expect(asked).toBe(3);
});

test('without Ollama a long document is tried only once', async ({ page }) => {
	let asked = 0;
	await page.route(OLLAMA, (route) => {
		asked++;
		return route.abort('connectionrefused');
	});
	await page.goto('werkzeuge/tom-katalog/eintraege?neu=1');
	await readText(
		page,
		Array.from({ length: 70 }, (_, i) => `Datensicherung Nummer ${i} läuft jede Nacht.`).join('\n')
	);
	await expect(page.locator('.assist').getByRole('alert')).toContainText('Ollama antwortet nicht.');
	expect(asked).toBe(1);
});
