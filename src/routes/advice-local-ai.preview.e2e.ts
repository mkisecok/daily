import { expect, test, type Page } from '@playwright/test';

const OLLAMA = 'http://127.0.0.1:11434/api/chat';

type Step = [measure: string, first: string];

/** Ollama's streamed answer, cut into small pieces as a model writes it */
async function answerWith(page: Page, ...steps: Step[]) {
	const text = JSON.stringify({
		lage: 'Der Zugriff ist zu weit gefasst.',
		empfehlungen: steps.map(([massnahme, schritt]) => ({
			massnahme,
			warum: 'Das begrenzt den Zugriff.',
			schritt
		}))
	});
	const lines = (text.match(/.{1,12}/gsu) ?? []).map((content) =>
		JSON.stringify({ message: { content } })
	);
	await page.route(OLLAMA, (route) =>
		route.fulfill({ contentType: 'application/x-ndjson', body: `${lines.join('\n')}\n` })
	);
}

async function saveExample(page: Page, tool: string) {
	await page.goto(`werkzeuge/${tool}/eintraege?neu=1&beispiel=1`);
	await page.getByRole('button', { name: 'Speichern', exact: true }).click();
	await page.waitForURL(/eintrag=/);
}

const advice = (page: Page) => page.getByRole('region', { name: 'KI-Empfehlung' });
const ask = (page: Page, question = 'Maßnahmen vorschlagen') =>
	page.getByRole('button', { name: question }).click();
const GAPS = 'Was zuerst klären?';

test('a point of the risk matrix brings measures, and ticking them moves the risk', async ({
	page
}) => {
	await answerWith(
		page,
		['datenminimierung:pseudonymisierung', 'Legen Sie fest, wer die Zuordnung verwahrt.'],
		['nichtverkettung:zwecktrennung', 'Trennen Sie die Zwecke.']
	);
	await saveExample(page, 'dsfa');
	await page
		.getByRole('button', { name: /^Risiko 5/ })
		.first()
		.click();
	await ask(page);

	await expect(advice(page).getByRole('listitem')).toHaveCount(2);
	await expect(advice(page)).toContainText('Legen Sie fest, wer die Zuordnung verwahrt.');
	await expect(page.getByText('Ziel mit den Vorschlägen der KI')).toBeVisible();

	await advice(page).getByRole('button', { name: 'Alle ankreuzen' }).click();
	await expect(page.locator('.matrix .ghost')).toBeVisible();
	await page.getByRole('button', { name: 'In die DSFA übernehmen' }).click();
	await expect(page.getByRole('row', { name: /Zweckentfremdung/ })).toContainText(
		'Pseudonymisierung'
	);
});

test('a weak goal of the SDM cube takes a recommendation into the planned measures', async ({
	page
}) => {
	await answerWith(page, ['loeschkonzept', 'Legen Sie Löschfristen fest.']);
	await saveExample(page, 'tom-katalog');
	await page.getByRole('button', { name: 'KI-Maßnahmen' }).first().click();
	await ask(page);

	const take = page.getByRole('button', { name: 'In „Geplante Maßnahmen“ übernehmen' });
	await expect(take).toBeDisabled();
	await advice(page).getByRole('checkbox').check();
	await take.click();
	await expect(advice(page).getByRole('status')).toHaveText('In „Geplante Maßnahmen“ übernommen.');

	await page.getByRole('button', { name: 'Bearbeiten', exact: true }).click();
	await expect(page.getByLabel('Geplante Maßnahmen')).toHaveValue(
		/Löschkonzept: Legen Sie Löschfristen fest\.$/
	);
});

test('a section of the TOM review takes a recommendation over', async ({ page }) => {
	await answerWith(page, ['301.3', 'Pseudonymisieren Sie im Quellsystem.']);
	await saveExample(page, 'tom-pruefung');
	await ask(page, GAPS);

	await expect(advice(page)).toContainText('301.3 · nicht erfüllt');
	await advice(page).getByRole('checkbox').check();
	await page.getByRole('button', { name: 'In „Empfehlung“ übernehmen' }).click();
	await expect(
		page.locator('.detail').getByText('Zu 301.3: Pseudonymisieren Sie im Quellsystem.')
	).toBeVisible();
});

test('a contract with gaps takes the first step into the note of its clause', async ({ page }) => {
	await answerWith(page, ['lit_d', 'Verlangen Sie eine Liste.']);
	await saveExample(page, 'avv-pruefung');
	await ask(page, GAPS);
	await advice(page).getByRole('checkbox').check();
	await page.getByRole('button', { name: 'In „Notizen“ übernehmen' }).click();
	// the history shows what was added to the note
	await expect(page.getByRole('insertion')).toContainText(
		'· Nächster Schritt: Verlangen Sie eine Liste.'
	);
});

test('advice on one contract does not follow to the next', async ({ page }) => {
	await answerWith(page, ['lit_d', 'Verlangen Sie eine Liste.']);
	await saveExample(page, 'avv-pruefung');
	const first = page.url();
	await saveExample(page, 'avv-pruefung');
	await ask(page, GAPS);
	await advice(page).getByRole('checkbox').check();

	// a link within the page, so the app changes the entry without loading anew
	await page.evaluate((href) => {
		const link = Object.assign(document.createElement('a'), {
			href,
			textContent: 'Anderer Vertrag'
		});
		document.querySelector('main')!.prepend(link);
	}, first);
	await page.getByRole('link', { name: 'Anderer Vertrag' }).click();
	await page.waitForURL(first);
	// the same gaps bring the same answer, with nothing ticked yet
	await expect(advice(page).getByRole('checkbox')).not.toBeChecked();
});

test('a question about a risk shows how to set Ollama up', async ({ page }) => {
	await page.route(OLLAMA, (route) => route.abort('connectionrefused'));
	await saveExample(page, 'dsfa');
	await page
		.getByRole('button', { name: /^Risiko 5/ })
		.first()
		.click();
	await page.getByRole('button', { name: 'Warum ist es so eingestuft?' }).click();
	await expect(page.locator('.ai').getByRole('alert')).toContainText('Ollama antwortet nicht.');
	await expect(page.locator('.ai').getByText('ollama pull')).toBeVisible();
});

test('without Ollama the panel says how to set it up', async ({ page }) => {
	await page.route(OLLAMA, (route) => route.abort('connectionrefused'));
	await saveExample(page, 'tom-pruefung');
	await ask(page, GAPS);
	await expect(advice(page).getByRole('alert')).toContainText('Ollama antwortet nicht.');
	await expect(advice(page).getByRole('button', { name: 'Noch einmal versuchen' })).toBeVisible();
});
