import { expect, test } from '@playwright/test';
import { choose, pickDate } from './e2e-helpers.js';

test('preview: a matter gets a running number, its advice, a next step and linked entries', async ({
	page
}) => {
	await page.clock.setFixedTime(new Date('2026-11-13T09:00:00Z'));
	await page.goto('werkzeuge/vorgang/eintraege/?neu=1', { waitUntil: 'networkidle' });
	await expect(page.locator('#field-nummer')).toHaveValue('2026-11-001');
	await page.locator('#field-bezeichnung').fill('Videoüberwachung Lager');
	await page.locator('#field-frage').fill('30 Tage speichern?');
	await page.locator('#field-empfehlung').fill('72 Stunden; vor 30 Tagen gewarnt.');
	await choose(page.locator('#field-umsetzung'), 'nicht_gefolgt');
	await page.locator('#field-naechster_schritt').fill('Lageplan anfordern');
	await pickDate(page, 'Bis wann', '2026-11-16');
	await page.getByRole('button', { name: 'Speichern', exact: true }).click();
	await expect(page).toHaveURL(/eintrag=/);
	const matter = page.url();

	// the next matter continues the count, also when started from the example
	await page.goto('werkzeuge/vorgang/eintraege/?neu=1&beispiel=1', { waitUntil: 'networkidle' });
	await expect(page.locator('#field-nummer')).toHaveValue('2026-11-002');

	// another entry filed under the matter shows on it
	await page.goto('werkzeuge/bestandsaufnahme/eintraege/?neu=1', { waitUntil: 'networkidle' });
	await page.locator('#field-organisation').fill('Lager Nord');
	await choose(page.locator('#field-vorgang'), { label: 'Videoüberwachung Lager' });
	await page.getByRole('button', { name: 'Speichern', exact: true }).click();
	await expect(page).toHaveURL(/eintrag=/);

	await page.goto(matter, { waitUntil: 'networkidle' });
	const advice = page.getByRole('definition');
	await expect(advice.filter({ hasText: '72 Stunden; vor 30 Tagen gewarnt.' })).toBeVisible();
	await expect(advice.filter({ hasText: 'Nicht gefolgt' })).toBeVisible();
	await expect(page.locator('section.links')).toContainText('Lager Nord');

	await page.goto('', { waitUntil: 'networkidle' });
	const today = page.getByRole('region', { name: 'Heute' });
	await expect(
		today.getByRole('region', { name: 'Überfällig und diese Woche fällig' })
	).toContainText('Lageplan anfordern');
	await expect(today.getByRole('region', { name: 'Offene Vorgänge' })).toContainText(
		'Videoüberwachung Lager'
	);
});
