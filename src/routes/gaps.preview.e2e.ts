import { expect, test, type Page } from '@playwright/test';

/** saves a tool's example entry and returns its address */
async function saveExample(page: Page, slug: string) {
	await page.goto(`werkzeuge/${slug}/eintraege/?neu=1&beispiel=1`, { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Speichern', exact: true }).first().click();
	await expect(page).toHaveURL(/eintrag=/);
	return page.url();
}

test('preview: the start page names gaps between registers and starts the entry that closes one', async ({
	page
}) => {
	await saveExample(page, 'vvt');
	await saveExample(page, 'ki-register');

	await page.goto('', { waitUntil: 'networkidle' });
	const gaps = page.getByRole('region', { name: 'Lücken zwischen Registern' });
	// the payroll example names a processor; its measures are described, no DPIA is needed
	await expect(gaps.locator('li')).toHaveCount(2);
	const payroll = gaps.locator('li').filter({ hasText: 'Lohn- und Gehaltsabrechnung' });
	await expect(payroll).toContainText('keine AVV-Prüfung verknüpft');
	await expect(payroll).toContainText('Art. 28 Abs. 3 DSGVO');
	await expect(gaps.locator('li').filter({ hasText: 'Ganze Organisation' })).toContainText(
		'keine Schulung zum Umgang mit KI'
	);

	// the new processor check already points to the payroll entry
	await payroll.getByRole('link', { name: 'AVV-Prüfung anlegen' }).click();
	await expect(page).toHaveURL(/avv-pruefung\/eintraege\/?\?neu=1&bezug=vvt:/);
	await expect(page.locator('#field-vvt')).toHaveValue('Lohn- und Gehaltsabrechnung');

	// the example, linked the same way, closes the gap once saved
	await page.goto(`${page.url()}&beispiel=1`, { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Speichern', exact: true }).first().click();
	await expect(page).toHaveURL(/eintrag=/);
	await page.goto('', { waitUntil: 'networkidle' });
	await expect(gaps.locator('li')).toHaveCount(1);

	// the report names the gap left; the data protection report does not
	await page.goto('berichte/', { waitUntil: 'networkidle' });
	const report = page.locator('section').filter({
		has: page.getByRole('heading', { name: 'Lücken zwischen Registern' })
	});
	await expect(report).toContainText('keine Schulung zum Umgang mit KI');
	await page.goto('berichte/?art=datenschutz', { waitUntil: 'networkidle' });
	await expect(page.getByRole('heading', { name: 'Lücken zwischen Registern' })).toHaveCount(0);
});

test('preview: a reference that does not fit is not taken over', async ({ page }) => {
	await page.goto('werkzeuge/avv-pruefung/eintraege/?neu=1&bezug=vvt:missing', {
		waitUntil: 'networkidle'
	});
	await expect(page.locator('#field-vvt')).toHaveValue('');
	await expect(page.getByRole('button', { name: 'Speichern', exact: true })).toBeVisible();
});
