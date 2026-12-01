import { expect, test } from '@playwright/test';

test('preview: time is recorded on a matter and summed per month for the invoice', async ({
	page
}) => {
	await page.clock.setFixedTime(new Date('2026-11-13T09:00:00Z'));
	await page.goto('werkzeuge/vorgang/eintraege/?neu=1&beispiel=1', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Speichern', exact: true }).first().click();
	await expect(page).toHaveURL(/eintrag=/);

	const time = page.getByRole('region', { name: 'Zeit' });
	await expect(time).toContainText('Noch keine Zeit erfasst.');

	// a duration that is not one is named before anything is saved
	await time.getByLabel('Dauer').fill('bald');
	await time.getByLabel('Tätigkeit').fill('Vor-Ort-Termin Laderampe');
	await time.getByRole('button', { name: 'Zeit erfassen' }).click();
	await expect(time.getByRole('alert')).toContainText('Die Dauer als 1:30');

	await time.getByLabel('Dauer').fill('1:30');
	await time.getByRole('button', { name: 'Zeit erfassen' }).click();
	await expect(time.locator('li')).toHaveCount(1);

	await time.getByLabel('Dauer').fill('0,5 h');
	await time.getByLabel('Tätigkeit').fill('Interne Abstimmung');
	await time.getByLabel('Abrechenbar').uncheck();
	await time.getByRole('button', { name: 'Zeit erfassen' }).click();
	await expect(time.locator('li')).toHaveCount(2);
	await expect(time).toContainText('nicht abrechenbar');
	await expect(time).toContainText('Gesamt 2,00 Std. · abrechenbar 1,50 Std.');

	// the month adds up per matter and lists each entry
	await time.getByRole('link', { name: 'Monatsübersicht' }).click();
	await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible();
	await expect(page.getByRole('main')).toContainText(
		'November 2026: 2,00 Std., davon abrechenbar 1,50 Std.'
	);
	await expect(
		page.getByRole('link', { name: /^2026-11-\d{3} · Videoüberwachung Lager \(Beispiel\)$/ })
	).toBeVisible();
	await expect(page.getByRole('main')).toContainText('Vor-Ort-Termin Laderampe');
	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'CSV für die Rechnung' }).click();
	expect((await download).suggestedFilename()).toBe('zeiten-2026-11.csv');

	// the activity report for November names the time per matter
	await page.goto('berichte/?art=datenschutz&von=2026-11-01&bis=2026-11-30', {
		waitUntil: 'networkidle'
	});
	const spent = page.locator('section', {
		has: page.getByRole('heading', { name: 'Aufgewendete Zeit' })
	});
	await expect(spent.getByRole('row', { name: /Videoüberwachung Lager/ })).toContainText('2,00');
	await expect(spent.getByRole('row', { name: /Gesamt/ })).toContainText('1,50');
	await page.goto('zeiten/?monat=2026-11', { waitUntil: 'networkidle' });

	await page.getByRole('link', { name: /Vormonat/ }).click();
	await expect(page.getByRole('main')).toContainText('In diesem Monat ist keine Zeit erfasst.');

	// a removed entry no longer counts
	await page.goto('zeiten/?monat=2026-11', { waitUntil: 'networkidle' });
	await page.getByRole('link', { name: /Videoüberwachung Lager/ }).click();
	await time.getByRole('button', { name: 'Entfernen: Interne Abstimmung' }).click();
	await expect(time).toContainText('Gesamt 1,50 Std. · abrechenbar 1,50 Std.');
});
