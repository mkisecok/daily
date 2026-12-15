import { expect, test, type Page } from '@playwright/test';

/** saves the tool's example entry, with one field changed */
async function saveExample(page: Page, tool: string, field: string, value: string) {
	await page.goto(`werkzeuge/${tool}/eintraege/?neu=1&beispiel=1`, { waitUntil: 'networkidle' });
	await page.locator(`#field-${field}`).fill(value);
	await page.getByRole('button', { name: 'Speichern', exact: true }).click();
	await expect(page).toHaveURL(/eintrag=/);
}

test('preview: Schulungen lists the modules, held sessions and what is due', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('schulungen/', { waitUntil: 'networkidle' });
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Schulungen');
	await expect(
		page
			.getByRole('navigation', { name: 'Hauptnavigation' })
			.getByRole('link', { name: 'Schulungen' })
	).toHaveAttribute('aria-current', 'page');
	await expect(page.locator('.modules li')).toHaveCount(4);
	await expect(page.getByText('Noch keine Schulung erfasst.')).toBeVisible();

	// a department with an AI system but no AI literacy session is named
	await saveExample(page, 'ki-register', 'abteilung', 'Vertrieb');
	await page.goto('schulungen/', { waitUntil: 'networkidle' });
	await expect(page.locator('.due')).toContainText(
		'Vertrieb nutzt ein KI-System, hatte aber in den letzten 24 Monaten keine Schulung zur KI-Kompetenz'
	);

	// a held session shows under Gehalten and links to its entry
	await saveExample(page, 'schulungsnachweis', 'titel', 'Unterweisung Empfang');
	await page.goto('schulungen/', { waitUntil: 'networkidle' });
	await expect(page.locator('section', { hasText: 'Gehalten' }).locator('.rows li')).toHaveCount(1);
	await page.getByRole('link', { name: 'Unterweisung Empfang' }).click();
	await expect(page).toHaveURL(/schulungsnachweis\/eintraege\/\?eintrag=/);
});

test('preview: a module has its own page in the Schulungen area', async ({ page }) => {
	await page.goto('schulungen/', { waitUntil: 'networkidle' });
	await page.getByRole('link', { name: 'KI im Arbeitsalltag' }).click();
	await expect(page).toHaveURL(/schulungen\/modul\/schulung-ki\/$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('KI im Arbeitsalltag');
	await expect(page.getByRole('link', { name: 'Schulungen' }).first()).toBeVisible();
	await expect(page.getByRole('link', { name: 'Vortragen' })).toHaveAttribute(
		'href',
		/werkzeuge\/schulung-ki\/vortrag/
	);
});

test('preview: a session is planned for a department, presented with its slides and recorded as held', async ({
	page
}) => {
	test.setTimeout(90_000);
	await page.setViewportSize({ width: 1280, height: 900 });
	await saveExample(page, 'vvt', 'fachbereich', 'Personal');
	await saveExample(page, 'ki-register', 'abteilung', 'Personal');

	await page.goto('schulungen/', { waitUntil: 'networkidle' });
	await page.getByRole('link', { name: 'Schulung planen' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Schulung planen');
	await page.getByLabel('Datum').fill('2027-01-15');
	await page.locator('label.chip', { hasText: 'Personal' }).click();
	await expect(page.getByRole('radio', { name: /Personal/ })).toBeChecked();
	await page.getByRole('checkbox', { name: 'KI im Arbeitsalltag' }).check();
	const outline = page.locator('.outline li');
	await expect(outline).toHaveText([
		/Datenschutz-Grundlagen/,
		/Was der Bereich verarbeitet/,
		/KI im Arbeitsalltag/,
		/KI-Systeme des Bereichs/
	]);
	await page.getByRole('button', { name: 'Speichern' }).click();

	await expect(page).toHaveURL(/schulungen\/$/);
	const planned = page.locator('section', { hasText: 'Geplant' }).locator('.rows li');
	await expect(planned).toHaveCount(1);
	await expect(planned).toContainText('Datenschutz-Grundlagen, KI im Arbeitsalltag für Personal');

	// the attendance list names the department and leaves rows to sign
	await planned.getByRole('link', { name: 'Teilnahmeliste' }).click();
	await expect(page.locator('tbody tr')).toHaveCount(20);
	await expect(page.locator('.facts')).toContainText('Personal');
	await page.goBack({ waitUntil: 'networkidle' });

	await planned.getByRole('link', { name: 'Vortragen' }).click();
	const presenter = page.locator('.presenter');
	await expect(presenter.locator('h1')).toHaveText(
		'Datenschutz-Grundlagen, KI im Arbeitsalltag für Personal'
	);
	const seen: string[] = [];
	for (let i = 0; i < 80; i += 1) {
		const heading = (await presenter.locator('h1').textContent()) ?? '';
		seen.push(heading);
		if (heading === 'Vielen Dank') break;
		await page.keyboard.press('ArrowRight');
		await expect(presenter.locator('h1')).not.toHaveText(heading);
	}
	const at = (title: string) => seen.indexOf(title);
	expect(at('Was wir hier verarbeiten')).toBe(at('Nur im Rahmen Ihrer Aufgaben') + 1);
	expect(at('KI-Systeme in diesem Bereich')).toBe(at('Nur freigegebene Werkzeuge') + 1);

	await presenter.getByRole('button', { name: /Als gehalten erfassen/ }).click();
	await expect(page).toHaveURL(/schulungsnachweis\/eintraege\/\?eintrag=.*bearbeiten=teilnehmende/);
	await page.goto('schulungen/', { waitUntil: 'networkidle' });
	await expect(page.locator('section', { hasText: 'Geplant' })).toHaveCount(0);
	await expect(page.locator('section', { hasText: 'Gehalten' }).locator('.rows li')).toHaveCount(1);
});
