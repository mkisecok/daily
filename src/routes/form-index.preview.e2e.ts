import { expect, test } from '@playwright/test';

test('preview: a long form has a section index and a save bar that stays in view', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('werkzeuge/dsfa/eintraege/?neu=1', { waitUntil: 'networkidle' });

	const index = page.getByRole('navigation', { name: 'Abschnitte' });
	const items = index.getByRole('button');
	await expect(items).toHaveCount(10);
	await expect(items.first()).toContainText('0/25');
	await expect(page.locator('.save-bar .required')).toHaveText('Pflichtangaben offen: 1');

	await page.locator('form.record-form input[type=text]').first().fill('Bewerbervorauswahl');
	await expect(items.first()).toContainText('1/25');
	await expect(items.first().locator('.mark')).toHaveAttribute('data-state', 'partial');
	await expect(page.locator('.save-bar .required')).toBeHidden();

	// the save bar is reachable without scrolling to the end of a form with over 90 fields
	await expect(page.getByRole('button', { name: 'Speichern', exact: true })).toBeInViewport();

	await items.nth(4).click();
	await expect(items.nth(4)).toHaveAttribute('aria-current', 'location');
	await expect(
		page.getByRole('heading', { level: 2, name: 'Verlust oder Nichtverfügbarkeit' })
	).toBeInViewport();
	await expect(index).toBeInViewport();
});

test('preview: on a phone the sections open from the save bar', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 812 });
	await page.goto('werkzeuge/dsfa/eintraege/?neu=1', { waitUntil: 'networkidle' });
	await expect(page.getByRole('navigation', { name: 'Abschnitte' })).toBeHidden();

	const menu = page.locator('.sections-menu');
	await menu.locator('summary').click();
	await menu.getByRole('button', { name: /Ergebnis/ }).click();
	await expect(menu).not.toHaveAttribute('open');
	await expect(menu.locator('summary')).toHaveAccessibleName('Abschnitte 10/10');
	await expect(page.locator(':focus')).toBeInViewport();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test('preview: a form of two sections has its index too', async ({ page }) => {
	await page.goto('werkzeuge/auditbericht/eintraege/?neu=1', { waitUntil: 'networkidle' });
	const index = page.getByRole('navigation', { name: 'Abschnitte' });
	await expect(index.getByRole('button')).toHaveText([/Bericht/, /Verteilung und Freigabe/]);
	await expect(page.getByRole('button', { name: 'Speichern', exact: true })).toBeInViewport();
});

test('preview: a questionnaire has an index of its sections with the answers counted', async ({
	page
}) => {
	await page.goto('werkzeuge/dsfa-schwellwert/pruefen/', { waitUntil: 'networkidle' });
	const index = page.getByRole('navigation', { name: 'Abschnitte' });
	const first = index.getByRole('button').first();
	await expect(first).toContainText('Gesetzliche Regelbeispiele');
	await expect(first).toContainText('0/3');
	await page.locator('form fieldset.row').first().locator('input').first().check();
	await expect(first).toContainText('1/3');

	// a jump scrolls the section into view and focuses its first answer
	await index.getByRole('button', { name: /Neun Kriterien/ }).click();
	await expect(page.locator(':focus')).toBeInViewport();
	await expect(index.getByRole('button', { name: /Neun Kriterien/ })).toHaveAttribute(
		'aria-current',
		'location'
	);
});

test('preview: on a phone the questionnaire index opens from the action bar', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 800 });
	await page.goto('werkzeuge/risikoklassifizierung/pruefen/', { waitUntil: 'networkidle' });
	await expect(page.getByRole('navigation', { name: 'Abschnitte' })).toBeHidden();
	const menu = page.locator('.form-bar .sections-menu');
	await menu.locator('summary').click();
	await expect(menu.getByRole('button')).toHaveCount(5);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});
