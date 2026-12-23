import { expect, test } from '@playwright/test';
import { pdf } from './e2e-helpers.js';

/** the note a standard run puts above the outgoing text */
const NOTE =
	'Hinweis: Personenbezogene Daten in diesem Text sind durch Platzhalter in «…» ersetzt. Bitte übernimm die Platzhalter unverändert in deine Antwort.\n\n';

test('preview: the Pseudonymisierer replaces personal data and restores the reply', async ({
	page
}) => {
	await page.goto('werkzeuge/pseudonymisierer/', { waitUntil: 'networkidle' });
	await page
		.getByLabel('Text', { exact: true })
		.fill(
			'Patientin: Lena Müller, Müllerstraße 5\nE-Mail: lena.mueller@example.de\nDer Transport ist bezahlt.'
		);

	const output = page.getByRole('textbox', { name: 'Pseudonymisierter Text' });
	await expect(output).toHaveValue(
		NOTE + 'Patientin: «NAME_1», «ADDRESS_1»\nE-Mail: «EMAIL_1»\nDer Transport ist bezahlt.'
	);
	await expect(page.locator('.findings li')).toHaveCount(3);

	await page
		.getByLabel('Antwort der KI')
		.fill('Sehr geehrte «NAME_1», wir schreiben an [EMAIL 1] (siehe [Seite 3]). «NAME_7»');
	await expect(page.getByLabel('Antwort mit echten Werten')).toHaveValue(
		'Sehr geehrte Lena Müller, wir schreiben an lena.mueller@example.de (siehe [Seite 3]). «NAME_7»'
	);
	await expect(page.locator('.leftover')).toContainText('«NAME_7»');
	await expect(page.locator('.leftover')).not.toContainText('Seite');

	// switching a finding off sends it in the clear
	await page.locator('.marked .anon-mark', { hasText: 'Müllerstraße 5' }).click();
	await expect(output).toHaveValue(
		NOTE + 'Patientin: «NAME_1», Müllerstraße 5\nE-Mail: «EMAIL_1»\nDer Transport ist bezahlt.'
	);
});

test('preview: group buttons switch the rules, and a selection in the text is marked', async ({
	page
}) => {
	await page.goto('werkzeuge/pseudonymisierer/', { waitUntil: 'networkidle' });
	const source = page.getByLabel('Text', { exact: true });
	await source.fill(
		'Vertrag vom 03.04.2024 mit Svenja Hoffmann, Steuer-ID 86095742719. Projekt Nordlicht.'
	);
	const output = page.getByRole('textbox', { name: 'Pseudonymisierter Text' });
	await expect(output).toHaveValue(
		NOTE + 'Vertrag vom 03.04.2024 mit «NAME_1», Steuer-ID «NUMBER_1». Projekt Nordlicht.'
	);

	// the summary shows what is on; a group is switched together under "Einzelne Regeln"
	const summary = page.getByRole('list', { name: 'Was erkannt wird' });
	const numbers = summary.getByRole('listitem').filter({ hasText: 'Kenn- und Finanznummern' });
	await expect(numbers).toContainText('6 von 6 Regeln an');
	await expect(numbers).toContainText('1 Fund');
	await page.getByText('Einzelne Regeln').click();
	await page
		.getByRole('group', { name: 'Kenn- und Finanznummern' })
		.getByRole('button', { name: 'Alle aus' })
		.click();
	await expect(numbers).toContainText('0 von 6 Regeln an');
	// the number rules are off; the phone rule still catches eleven digits
	await expect(output).not.toHaveValue(/NUMBER_1/);

	// selecting a word in the highlighted text fills the marking row
	await page.locator('.marked').evaluate((marked) => {
		const node = [...marked.childNodes].find(
			(n) => n.nodeType === 3 && n.textContent?.includes('Nordlicht')
		)!;
		const start = node.textContent!.indexOf('Nordlicht');
		const range = document.createRange();
		range.setStart(node, start);
		range.setEnd(node, start + 'Nordlicht'.length);
		document.getSelection()!.removeAllRanges();
		document.getSelection()!.addRange(range);
	});
	await expect(page.getByLabel('Text, der ersetzt werden soll')).toHaveValue('Nordlicht');
	await page.getByRole('button', { name: 'Markieren' }).click();
	await expect(output).toHaveValue(/Projekt «NAME_2»\.$/);
});

test('preview: own terms hold across visits, and the note for the AI can be left off', async ({
	page
}) => {
	await page.goto('werkzeuge/pseudonymisierer/', { waitUntil: 'networkidle' });
	await page.getByText('Eigene Begriffe').click();
	await page.getByLabel('Immer ersetzen').fill('Projekt Nordlicht');
	await page.getByLabel('Nie ersetzen').fill('Svenja Hoffmann');
	await page.reload({ waitUntil: 'networkidle' });

	await page
		.getByLabel('Text', { exact: true })
		.fill('Projekt Nordlicht: Svenja Hoffmann und Tobias Reinhardt.');
	const output = page.getByRole('textbox', { name: 'Pseudonymisierter Text' });
	await expect(output).toHaveValue(NOTE + '«CUSTOM_1»: Svenja Hoffmann und «NAME_1».');
	await expect(page.locator('.findings li', { hasText: 'Projekt Nordlicht' })).toContainText(
		'Eigener Begriff'
	);

	await page.getByText('Hinweis für die KI voranstellen').click();
	await expect(output).toHaveValue('«CUSTOM_1»: Svenja Hoffmann und «NAME_1».');
});

test('preview: the Pseudonymisierer opens from the search and the home page', async ({ page }) => {
	await page.goto('', { waitUntil: 'networkidle' });
	await page.getByRole('link', { name: 'Text pseudonymisieren' }).click();
	await expect(page).toHaveURL(/\/werkzeuge\/pseudonymisierer\/$/);
	await page.getByRole('button', { name: 'Suche öffnen' }).click();
	await page.keyboard.type('schwärzen');
	await expect(page.getByRole('option', { name: /Text pseudonymisieren/ })).toBeVisible();
});

test('preview: every Art. 9 category has its switch, and an own standard holds across visits', async ({
	page
}) => {
	await page.goto('werkzeuge/pseudonymisierer/', { waitUntil: 'networkidle' });
	await page
		.getByLabel('Text', { exact: true })
		.fill('Sie ist Mitglied der IG Metall. Diagnose: Asthma.');
	const art9 = page
		.getByRole('list', { name: 'Was erkannt wird' })
		.getByRole('listitem')
		.filter({ hasText: 'Art. 9 DSGVO' });
	await expect(art9).toContainText('8 von 8 Regeln an');
	await expect(art9).toContainText('2 Funde');

	// switching one category off leaves the others on, and that set can be kept
	await page.getByText('Einzelne Regeln').click();
	await page.getByLabel('Gewerkschaftszugehörigkeit').click();
	await expect(art9).toContainText('7 von 8 Regeln an');
	const output = page.getByRole('textbox', { name: 'Pseudonymisierter Text' });
	await expect(output).toHaveValue(/Mitglied der IG Metall\. Diagnose: «HEALTH_DATA_1»/);
	await page.getByRole('button', { name: 'Als Standard speichern' }).click();
	await expect(page.getByRole('button', { name: 'Als Standard gespeichert' })).toBeDisabled();
	await page.reload({ waitUntil: 'networkidle' });
	await expect(page.getByRole('button', { name: 'Als Standard gespeichert' })).toBeDisabled();
	await page.getByText('Einzelne Regeln').click();
	await expect(page.locator('#rule-union')).toHaveAttribute('aria-checked', 'false');
	// a change after saving can be saved again
	await page.getByLabel('Gewerkschaftszugehörigkeit').click();
	await expect(page.getByRole('button', { name: 'Als Standard speichern' })).toBeEnabled();
});

test('preview: an imported PDF shows page by page, and findings can be checked one by one', async ({
	page
}) => {
	await page.goto('werkzeuge/pseudonymisierer/', { waitUntil: 'networkidle' });
	await page.locator('label.file input[type=file]').setInputFiles({
		name: 'akte.pdf',
		mimeType: 'application/pdf',
		buffer: pdf([
			'Herr Brandt meldete den Vorfall am Montag.',
			'Frau Weber hat die Unterlagen geprueft.',
			'Kontakt: info@example.com, Diagnose: Asthma'
		])
	});
	const pager = page.getByRole('navigation', { name: 'Seiten' });
	await expect(pager).toContainText('Seite 1 von 3');
	await expect(page.locator('.marked')).toContainText('Brandt');
	await expect(page.locator('.marked')).not.toContainText('Weber');

	await pager.getByRole('button', { name: /Weiter/ }).click();
	await expect(pager).toContainText('Seite 2 von 3');
	await expect(page.locator('.marked')).toContainText('Weber');
	// the last page holds Art. 9 data, so its box says so
	const last = page
		.getByRole('list', { name: 'Alle Seiten' })
		.getByRole('button', { name: /^Seite 3/ });
	await expect(last).toHaveAttribute('data-art9', 'true');
	await last.click();
	await expect(pager).toContainText('Seite 3 von 3');

	// the AI gets the pages as blank lines, never the page break itself
	const output = page.getByRole('textbox', { name: 'Pseudonymisierter Text' });
	await expect(output).not.toHaveValue(/\f/);

	// finding by finding, with J to go on and a button to keep one in the clear
	await page.getByRole('button', { name: /Fund für Fund/ }).click();
	await expect(page.locator('.finding-review')).toContainText('Fund 1 von 4 · Seite 1');
	await page.keyboard.press('j');
	await expect(page.locator('.finding-review')).toContainText('Fund 2 von 4 · Seite 2');
	await page.getByRole('button', { name: 'Im Klartext lassen' }).click();
	await expect(output).toHaveValue(/Frau Weber hat/);
	await page.getByRole('button', { name: 'Seitenweise' }).click();
	await expect(pager).toContainText('Seite 2 von 3');
});

test('preview: the old Anonymisierer address forwards to the Pseudonymisierer', async ({
	page
}) => {
	await page.goto('werkzeuge/anonymisierer/');
	await expect(page).toHaveURL(/\/daily\/werkzeuge\/pseudonymisierer\/$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pseudonymisierer');
});

const OLLAMA = 'http://127.0.0.1:11434/api/chat';

test('preview: the local AI marks what no rule knows, and nothing is sent before the click', async ({
	page
}) => {
	const asked: string[] = [];
	await page.route(OLLAMA, async (route) => {
		const body = route.request().postDataJSON() as { messages: { content: string }[] };
		asked.push(body.messages[1]!.content);
		const findings =
			asked.length === 1
				? [
						{ value: 'Yıldız Karaca', type: 'NAME' },
						{ value: 'Nicht im Text', type: 'NAME' }
					]
				: [{ value: 'Bandscheibenvorfall', type: 'SEXUALITY' }];
		await route.fulfill({ json: { message: { content: JSON.stringify({ findings }) } } });
	});
	await page.goto('werkzeuge/pseudonymisierer/', { waitUntil: 'networkidle' });
	const text = 'Yıldız Karaca fehlt wegen eines Bandscheibenvorfall. Karaca meldet sich.';
	await page.getByLabel('Text', { exact: true }).fill(text);
	const output = page.getByRole('textbox', { name: 'Pseudonymisierter Text' });
	await expect(output).toHaveValue(NOTE + text);
	expect(asked).toEqual([]);

	await page.getByRole('button', { name: 'Mit lokaler KI suchen' }).click();
	await expect(output).toHaveValue(
		NOTE + '«NAME_1» fehlt wegen eines «SENSITIVE_1». «NAME_2» meldet sich.'
	);
	await expect(page.locator('.local-ai .status')).toHaveText(
		'Fertig, Fundstellen der KI: 2. Bitte prüfen.'
	);
	expect(asked).toEqual([text, text]);
	await expect(page.locator('.findings li', { hasText: 'Yıldız Karaca' })).toContainText(
		'lokale KI'
	);

	// a finding of the AI is switched off like any other
	await page.locator('.marked .anon-mark', { hasText: 'Bandscheibenvorfall' }).click();
	await expect(output).toHaveValue(/eines Bandscheibenvorfall\./);

	await page.getByLabel('Text', { exact: true }).fill(`${text} Auch Lohse.`);
	await expect(page.locator('.local-ai .status')).toContainText('seit der Suche geändert');
});

test('preview: a new search keeps the earlier finds masked until it has read the text', async ({
	page
}) => {
	let findings = [{ value: 'Lohse', type: 'NAME' }];
	let isOffline = false;
	let release = () => {};
	let gate: Promise<void> = Promise.resolve();
	await page.route(OLLAMA, async (route) => {
		await gate;
		if (isOffline) return route.abort('connectionrefused');

		return route.fulfill({ json: { message: { content: JSON.stringify({ findings }) } } });
	});
	await page.goto('werkzeuge/pseudonymisierer/', { waitUntil: 'networkidle' });
	await page.getByLabel('Text', { exact: true }).fill('Lohse und Harms kommen.');
	const output = page.getByRole('textbox', { name: 'Pseudonymisierter Text' });
	const status = page.locator('.local-ai .status');
	const search = page.getByRole('button', { name: 'Mit lokaler KI suchen' });
	await search.click();
	await expect(output).toHaveValue(NOTE + '«NAME_1» und Harms kommen.');

	gate = new Promise((resolve) => (release = resolve));
	isOffline = true;
	await search.click();
	await expect(status).toContainText('wird gelesen');
	await expect(output).toHaveValue(NOTE + '«NAME_1» und Harms kommen.');
	release();
	await expect(status).toHaveText(
		'Ollama antwortet nicht. Die Schritte zum Einrichten stehen unten.'
	);
	await expect(output).toHaveValue(NOTE + '«NAME_1» und Harms kommen.');

	isOffline = false;
	findings = [{ value: 'Harms', type: 'NAME' }];
	await search.click();
	await expect(output).toHaveValue(NOTE + 'Lohse und «NAME_1» kommen.');
});

test('preview: without Ollama the rules still apply and the set-up opens', async ({ page }) => {
	await page.route(OLLAMA, (route) => route.abort('connectionrefused'));
	await page.goto('werkzeuge/pseudonymisierer/', { waitUntil: 'networkidle' });
	await page.getByLabel('Text', { exact: true }).fill('Frau Brandt und Lohse.');
	await page.getByRole('button', { name: 'Mit lokaler KI suchen' }).click();
	await expect(page.locator('.local-ai .status')).toHaveText(
		'Ollama antwortet nicht. Es gelten nur die Regeln.'
	);
	await expect(page.getByText('ollama pull ministral-3:8b')).toBeVisible();
	await expect(page.getByRole('textbox', { name: 'Pseudonymisierter Text' })).toHaveValue(
		NOTE + 'Frau «NAME_1» und Lohse.'
	);
});
