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

test('ticking a recommendation moves the TOM evaluation, unticking moves it back', async ({
	page
}) => {
	await answerWith(
		page,
		['301.3', 'Pseudonymisieren Sie im Quellsystem.'],
		['302.12', 'Nutzen Sie ein Salt.']
	);
	await saveExample(page, 'tom-pruefung');
	const board = page.locator('section.dashboard');
	const summary = board.locator('> .summary');
	const rate = board.locator('.detail .rate');
	const saved = { summary: await summary.innerText(), rate: await rate.innerText() };
	await board.getByLabel('Ziel').fill('70');
	const lowered = { summary: await summary.innerText(), rate: await rate.innerText() };
	const printed = board.locator('.paper .line').first();
	const onPaper = await printed.textContent();
	await ask(page, GAPS);

	const [first, second] = [0, 1].map((index) => advice(page).getByRole('checkbox').nth(index));
	await first!.check();
	await expect(rate).toContainText('statt');
	// the slider keeps its place
	await expect(summary).toContainText('Ziel 70 %');
	await expect(summary).not.toHaveText(lowered.summary, { useInnerText: true });
	await expect(board.locator('.preview')).toContainText('Abschnitt 03');
	await expect(board.locator('.frame polygon.before')).toHaveCount(1);
	const one = await rate.innerText();
	await second!.check();
	await expect(rate).not.toHaveText(one, { useInnerText: true });

	// paper keeps to the saved answers
	await expect(printed).toHaveText(onPaper!);

	// the heatmap marks both, the letter still asks for them
	await board.getByRole('button', { name: 'Heatmap', exact: true }).click();
	await expect(board.locator('.frame .cell.planned')).toHaveCount(2);
	await board.getByRole('button', { name: 'Rückfragen', exact: true }).click();
	await expect(board.locator('.frame .letter')).toContainText('301.3');

	// a click on its number in the preview line unticks one as well
	await board.getByRole('button', { name: 'Netz', exact: true }).click();
	await board.getByRole('button', { name: '302.12 aus der Vorschau nehmen' }).click();
	await expect(second!).not.toBeChecked();
	await expect(rate).toHaveText(one, { useInnerText: true });
	await first!.uncheck();
	await expect(board.locator('.preview')).toHaveCount(0);
	await expect(rate).toHaveText(lowered.rate, { useInnerText: true });
	await expect(summary).toHaveText(lowered.summary, { useInnerText: true });
	await board.getByLabel('Ziel').fill('80');
	await expect(summary).toHaveText(saved.summary, { useInnerText: true });
	await expect(rate).toHaveText(saved.rate, { useInnerText: true });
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

test('a stocktake and an audit preparation say what to settle first', async ({ page }) => {
	for (const [tool, answer] of [
		['bestandsaufnahme', 'd_vvt'],
		['auditvorbereitung', 'a_vorbefunde']
	] as const) {
		await page.unroute(OLLAMA);
		await answerWith(page, [answer, 'Beginnen Sie mit der Personalabteilung.']);
		await saveExample(page, tool);
		await ask(page, GAPS);
		await expect(advice(page).getByRole('listitem')).toHaveCount(1);
		await advice(page).getByRole('checkbox').check();
		await page.getByRole('button', { name: 'In „Notizen“ übernehmen' }).click();
		await expect(page.getByRole('insertion')).toContainText('· Nächster Schritt: Beginnen Sie');
	}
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

test('an answer about a risk is plain text without made-up periods', async ({ page }) => {
	const content =
		'Die Schwere bleibt **substanziell** (Art. 9 Abs. 1 lit. a GDPR). Löschen Sie nach 30 Tagen. Nach 72 Stunden wird gelöscht.';
	await page.route(OLLAMA, (route) =>
		route.fulfill({
			contentType: 'application/x-ndjson',
			body: `${JSON.stringify({ message: { content } })}\n`
		})
	);
	await saveExample(page, 'dsfa');
	await page
		.getByRole('button', { name: /^Risiko 5/ })
		.first()
		.click();
	await page.getByRole('button', { name: 'Warum ist es so eingestuft?' }).click();
	await expect(page.locator('.ai .reply')).toHaveText(
		'Die Schwere bleibt substanziell. Nach 72 Stunden wird gelöscht.'
	);
});

test('without Ollama the panel says how to set it up', async ({ page }) => {
	await page.route(OLLAMA, (route) => route.abort('connectionrefused'));
	await saveExample(page, 'tom-pruefung');
	await ask(page, GAPS);
	await expect(advice(page).getByRole('alert')).toContainText('Ollama antwortet nicht.');
	await expect(advice(page).getByRole('button', { name: 'Noch einmal versuchen' })).toBeVisible();
});
