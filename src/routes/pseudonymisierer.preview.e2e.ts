import { expect, test, type Page } from '@playwright/test';
import { pdf } from './e2e-helpers.js';

/** the note a standard run puts above the outgoing text */
const NOTE =
	'Hinweis: Personenbezogene Daten in diesem Text sind durch Platzhalter in «…» ersetzt. Bitte übernimm die Platzhalter unverändert in deine Antwort.\n\n';
const OLLAMA = 'http://127.0.0.1:11434/api/chat';
const TOOL = 'werkzeuge/pseudonymisierer/';

const answer = (findings: { value: string; type: string }[]) => ({
	json: { message: { content: JSON.stringify({ findings }) } }
});

const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

/** copies the text for the AI and returns exactly what went out */
async function copied(page: Page): Promise<string> {
	await page.getByRole('button', { name: /^(?:Für die KI kopieren|Kopiert)$/ }).click();
	await expect(page.getByRole('button', { name: 'Kopiert', exact: true })).toBeVisible();
	return clipboard(page);
}

async function enter(page: Page, text: string) {
	await page.getByLabel('Text', { exact: true }).fill(text);
	await page.getByRole('button', { name: 'Text prüfen' }).click();
}

const pill = (page: Page, name: string) =>
	page.getByRole('group', { name: 'Was ersetzt wird' }).getByRole('button', { name });

test.beforeEach(async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	// an AI that answers and finds nothing; a test that needs more routes it anew
	await page.route(OLLAMA, (route) => route.fulfill(answer([])));
});

test('preview: the Pseudonymisierer replaces personal data and restores the reply', async ({
	page
}) => {
	await page.goto(TOOL, { waitUntil: 'networkidle' });
	await enter(
		page,
		'Patientin: Lena Müller, Müllerstraße 5\nE-Mail: lena.mueller@example.de\nDer Transport ist bezahlt.'
	);
	// what the page shows is what goes out
	await expect(page.locator('.marked')).toHaveText(
		'Patientin: «NAME_1», «ADDRESS_1»\nE-Mail: «EMAIL_1»\nDer Transport ist bezahlt.'
	);
	expect(await copied(page)).toBe(
		NOTE + 'Patientin: «NAME_1», «ADDRESS_1»\nE-Mail: «EMAIL_1»\nDer Transport ist bezahlt.'
	);

	await page
		.getByLabel('Antwort der KI')
		.fill('Sehr geehrte «NAME_1», wir schreiben an [EMAIL 1] (siehe [Seite 3]). «NAME_7»');
	await expect(page.getByLabel('Antwort mit echten Werten')).toHaveValue(
		'Sehr geehrte Lena Müller, wir schreiben an lena.mueller@example.de (siehe [Seite 3]). «NAME_7»'
	);
	await expect(page.locator('.leftover')).toContainText('«NAME_7»');
	await expect(page.locator('.leftover')).not.toContainText('Seite');

	// switching a finding off sends it in the clear, and the page says the copy is out of date
	await page.locator('.marked .anon-mark', { hasText: '«ADDRESS_1»' }).click();
	await expect(page.getByText('Der Text wurde nach dem Kopieren geändert.')).toBeVisible();
	expect(await copied(page)).toBe(
		NOTE + 'Patientin: «NAME_1», Müllerstraße 5\nE-Mail: «EMAIL_1»\nDer Transport ist bezahlt.'
	);
});

test('preview: a pasted text shows its findings at once, and a new text starts afresh', async ({
	page
}) => {
	await page.goto(TOOL, { waitUntil: 'networkidle' });
	await page.evaluate(() => navigator.clipboard.writeText('Frau Brandt, Tel. 0221 5550143'));
	await page.getByLabel('Text', { exact: true }).click();
	await page.keyboard.press('ControlOrMeta+v');
	await expect(page.locator('.marked')).toHaveText('Frau «NAME_1», Tel. «PHONE_1»');
	await expect(page.getByRole('heading', { name: 'Eingefügter Text' })).toBeFocused();

	await pill(page, 'Personen').click();
	await page.getByRole('button', { name: 'Neuer Text' }).click();
	await expect(page.getByLabel('Text', { exact: true })).toHaveValue('');
	await enter(page, 'Herr Krause kommt.');
	await expect(page.locator('.marked')).toHaveText('Herr «NAME_1» kommt.');
});

test('preview: a group is switched with one click, a single value apart from it', async ({
	page
}) => {
	await page.goto(TOOL, { waitUntil: 'networkidle' });
	await enter(page, 'Am 12.11.2026 kamen Frau Brandt und Herr Krause. Diagnose: Asthma.');
	const text = page.locator('.marked');
	await expect(text).toHaveText(
		'Am 12.11.2026 kamen Frau «NAME_1» und Herr «NAME_2». Diagnose: «HEALTH_DATA_1».'
	);
	await expect(pill(page, 'Datum')).toHaveAttribute('aria-pressed', 'false');

	await pill(page, 'Datum').click();
	await pill(page, 'Personen').click();
	await expect(text).toHaveText(
		'Am «DATE_1» kamen Frau Brandt und Herr Krause. Diagnose: «HEALTH_DATA_1».'
	);
	await text.locator('.anon-mark', { hasText: 'Krause' }).click();
	await expect(text).toContainText('Frau Brandt und Herr «NAME_1»');
	await expect(pill(page, 'Personen')).toContainText('1 von 2');

	// sensitive details left readable are named beside the copy button
	const bar = page.getByRole('group', { name: 'Pseudonymisierter Text' });
	await expect(bar).toContainText('3 Werte ersetzt, 1 davon heikel');
	await pill(page, 'Heikle Angaben').click();
	await expect(bar).toContainText('Heikle Angaben, die lesbar bleiben: 1');
});

test('preview: a word selected in the text is replaced, and a category corrected', async ({
	page
}) => {
	await page.goto(TOOL, { waitUntil: 'networkidle' });
	await enter(page, 'Vertrag mit Svenja Hoffmann. Projekt Nordlicht.');
	await page.locator('.marked').evaluate((marked) => {
		const node = [...marked.childNodes].find(
			(n) => n.nodeType === 3 && n.textContent?.includes('Nordlicht')
		)!;
		const start = node.textContent!.indexOf('Nordlicht');
		document.getSelection()!.setBaseAndExtent(node, start, node, start + 'Nordlicht'.length);
	});
	await expect(page.getByLabel('Text, der ersetzt werden soll')).toHaveValue('Nordlicht');
	await page.getByRole('button', { name: 'Markieren' }).click();
	await expect(page.locator('.marked')).toHaveText('Vertrag mit «NAME_1». Projekt «NAME_2».');

	await page.getByText('Alle Funde (2)').click();
	const row = page.locator('.findings li', { hasText: 'Nordlicht' });
	await expect(row).toContainText('von Hand');
	await row.getByLabel('Kategorie für Nordlicht').click();
	await page.getByRole('option', { name: 'Sonstiges' }).click();
	await expect(page.locator('.marked')).toHaveText('Vertrag mit «NAME_1». Projekt «CUSTOM_1».');
});

test('preview: own terms hold across visits, and the note for the AI can be left off', async ({
	page
}) => {
	await page.goto(TOOL, { waitUntil: 'networkidle' });
	await page.getByText('Einstellungen').click();
	await page.getByText('Eigene Begriffe').click();
	await page.getByLabel('Immer ersetzen').fill('Projekt Nordlicht');
	await page.getByLabel('Nie ersetzen').fill('Svenja Hoffmann');
	await page.reload({ waitUntil: 'networkidle' });

	await enter(page, 'Projekt Nordlicht: Svenja Hoffmann und Tobias Reinhardt.');
	expect(await copied(page)).toBe(NOTE + '«CUSTOM_1»: Svenja Hoffmann und «NAME_1».');
	await page.getByText('Alle Funde (2)').click();
	await expect(page.locator('.findings li', { hasText: 'Projekt Nordlicht' })).toContainText(
		'Eigener Begriff'
	);

	await page.getByText('Einstellungen').click();
	await page.getByText('Hinweis für die KI voranstellen').click();
	expect(await copied(page)).toBe('«CUSTOM_1»: Svenja Hoffmann und «NAME_1».');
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
	await page.goto(TOOL, { waitUntil: 'networkidle' });
	await enter(page, 'Sie ist Mitglied der IG Metall. Diagnose: Asthma.');
	await expect(pill(page, 'Heikle Angaben')).toContainText('2');

	await page.getByText('Einstellungen').click();
	await page.getByText('Einzelne Regeln').click();
	await page.getByLabel('Gewerkschaftszugehörigkeit').click();
	await expect(page.locator('.marked')).toHaveText(
		'Sie ist Mitglied der IG Metall. Diagnose: «HEALTH_DATA_1».'
	);
	await page.getByRole('button', { name: 'Als Standard speichern' }).click();
	await expect(page.getByRole('button', { name: 'Als Standard gespeichert' })).toBeDisabled();
	await page.reload({ waitUntil: 'networkidle' });
	await page.getByText('Einstellungen').click();
	await page.getByText('Einzelne Regeln').click();
	await expect(page.getByRole('button', { name: 'Als Standard gespeichert' })).toBeDisabled();
	await expect(page.locator('#rule-union')).toHaveAttribute('aria-checked', 'false');
	// a change after saving can be saved again
	await page.getByLabel('Gewerkschaftszugehörigkeit').click();
	await expect(page.getByRole('button', { name: 'Als Standard speichern' })).toBeEnabled();
});

test('preview: an imported PDF shows page by page, and findings can be checked one by one', async ({
	page
}) => {
	await page.goto(TOOL, { waitUntil: 'networkidle' });
	await page.locator('label.file input[type=file]').setInputFiles({
		name: 'akte.pdf',
		mimeType: 'application/pdf',
		buffer: pdf([
			'Herr Brandt meldete den Vorfall am Montag.',
			'Frau Weber hat die Unterlagen geprueft.',
			'Kontakt: info@example.com, Diagnose: Asthma'
		])
	});
	await expect(page.getByRole('heading', { name: 'akte.pdf' })).toBeVisible();
	await page.getByRole('button', { name: 'Echte Werte' }).click();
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

	// finding by finding, with J to go on and a button to keep one in the clear
	await page.getByRole('button', { name: 'Fund für Fund' }).click();
	await expect(page.locator('.finding-review')).toContainText('Fund 1 von 4 · Seite 1');
	await page.keyboard.press('j');
	await expect(page.locator('.finding-review')).toContainText('Fund 2 von 4 · Seite 2');
	await page.getByRole('button', { name: 'Im Klartext lassen' }).click();
	const output = await copied(page);
	expect(output).toMatch(/Frau Weber hat/);
	// the AI gets the pages as blank lines, never the page break itself
	expect(output).not.toMatch(/\f/);
	await page.getByRole('button', { name: 'So sieht es die KI' }).click();
	await expect(pager).toContainText('Seite 2 von 3');
});

test('preview: a dropped file opens like an imported one', async ({ page }) => {
	await page.goto(TOOL, { waitUntil: 'networkidle' });
	const files = await page.evaluateHandle(() => {
		const transfer = new DataTransfer();
		transfer.items.add(new File(['Frau Brandt kommt.'], 'notiz.txt', { type: 'text/plain' }));
		return transfer;
	});
	await page.locator('section.entry').dispatchEvent('drop', { dataTransfer: files });
	await expect(page.getByRole('heading', { name: 'notiz.txt' })).toBeVisible();
	await expect(page.locator('.marked')).toHaveText('Frau «NAME_1» kommt.');
});

test('preview: the old Anonymisierer address forwards to the Pseudonymisierer', async ({
	page
}) => {
	await page.goto('werkzeuge/anonymisierer/');
	await expect(page).toHaveURL(/\/daily\/werkzeuge\/pseudonymisierer\/$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pseudonymisierer');
});

test('preview: the local AI reads along by itself, and copying waits for it', async ({ page }) => {
	const asked: string[] = [];
	let release = () => {};
	const gate = new Promise<void>((resolve) => (release = resolve));
	await page.route(OLLAMA, async (route) => {
		const body = route.request().postDataJSON() as { messages: { content: string }[] };
		asked.push(body.messages[1]!.content);
		const isFirst = asked.length % 2 === 1;
		await gate;
		await route.fulfill(
			answer(
				isFirst
					? [
							{ value: 'Yıldız Karaca', type: 'NAME' },
							{ value: 'Nicht im Text', type: 'NAME' }
						]
					: [{ value: 'Bandscheibenvorfall', type: 'SEXUALITY' }]
			)
		);
	});
	await page.goto(TOOL, { waitUntil: 'networkidle' });
	const text = 'Yıldız Karaca fehlt wegen eines Bandscheibenvorfalls. Karaca meldet sich.';
	await enter(page, text);
	await expect(page.getByRole('button', { name: 'KI liest noch …' })).toBeDisabled();
	await expect(page.locator('.ai-state')).toHaveText('KI liest, Abschnitt 1 von 1');
	await page.getByRole('button', { name: 'Ohne KI kopieren' }).click();
	expect(await clipboard(page)).toBe(NOTE + text);

	release();
	await expect(page.locator('.marked')).toHaveText(
		'«NAME_1» fehlt wegen eines «SENSITIVE_1». «NAME_2» meldet sich.'
	);
	await expect(page.locator('.ai-state')).toHaveText('KI hat mitgelesen, eigene Funde: 2');
	// the copy without the AI is out of date now
	await expect(page.getByRole('button', { name: 'Für die KI kopieren' })).toBeEnabled();
	expect(asked).toEqual([text, text]);

	// opening and closing the text field without a change asks nothing again
	await page.getByRole('button', { name: 'Text bearbeiten' }).click();
	await page.getByRole('button', { name: 'Text prüfen' }).click();
	await expect(page.locator('.marked')).toContainText('«SENSITIVE_1»');
	expect(asked).toHaveLength(2);
});

test('preview: the AI does not read along when it is switched off', async ({ page }) => {
	let asked = 0;
	await page.route(OLLAMA, (route) => {
		asked++;
		return route.fulfill(answer([{ value: 'Lohse', type: 'NAME' }]));
	});
	await page.goto(TOOL, { waitUntil: 'networkidle' });
	await page.getByText('Einstellungen').click();
	const reads = page.getByLabel('KI auf diesem Computer liest immer mit');
	await reads.click();
	await page.reload({ waitUntil: 'networkidle' });
	await enter(page, 'Lohse kommt.');
	await expect(page.locator('.ai-state')).toHaveText('KI liest nicht mit');
	expect(await copied(page)).toBe(NOTE + 'Lohse kommt.');
	expect(asked).toBe(0);

	await page.getByText('Einstellungen').click();
	await reads.click();
	await expect(page.locator('.marked')).toHaveText('«NAME_1» kommt.');
});

test('preview: without Ollama the rules still apply, the page says so and tries again', async ({
	page
}) => {
	let isOffline = true;
	await page.route(OLLAMA, (route) =>
		isOffline
			? route.abort('connectionrefused')
			: route.fulfill(answer([{ value: 'Lohse', type: 'NAME' }]))
	);
	await page.goto(TOOL, { waitUntil: 'networkidle' });
	await enter(page, 'Frau Brandt und Lohse.');
	const problem = page.getByRole('alert');
	await expect(problem).toContainText('Ollama antwortet nicht. Es gelten nur die Regeln.');
	await expect(page.locator('.ai-state')).toHaveText('KI nicht erreichbar');
	await problem.getByText('Lokale KI einrichten').click();
	await expect(problem.getByText('ollama pull ministral-3:8b')).toBeVisible();
	expect(await copied(page)).toBe(NOTE + 'Frau «NAME_1» und Lohse.');

	isOffline = false;
	await problem.getByRole('button', { name: 'Noch einmal versuchen' }).click();
	await expect(page.locator('.marked')).toHaveText('Frau «NAME_1» und «NAME_2».');
	await expect(problem).toHaveCount(0);
});

test('preview: a text the browser may not copy can be copied by hand', async ({ page }) => {
	await page.addInitScript(() => {
		navigator.clipboard.writeText = () => Promise.reject(new Error('blocked'));
	});
	await page.goto(TOOL, { waitUntil: 'networkidle' });
	await enter(page, 'Frau Brandt kommt.');
	await page.getByRole('button', { name: 'Für die KI kopieren' }).click();
	await expect(page.getByRole('textbox', { name: 'Pseudonymisierter Text' })).toHaveValue(
		NOTE + 'Frau «NAME_1» kommt.'
	);
});
