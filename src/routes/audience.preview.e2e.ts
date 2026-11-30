import { expect, test, type Page } from '@playwright/test';

/** saves the VVT example, renamed, for a group */
async function save(page: Page, title: string, group?: string) {
	await page.goto('werkzeuge/vvt/eintraege/?neu=1&beispiel=1', { waitUntil: 'networkidle' });
	await page.locator('#field-bezeichnung').fill(title);
	if (group) await page.getByRole('button', { name: group, exact: true }).first().click();
	await page.getByRole('button', { name: 'Speichern', exact: true }).first().click();
	await expect(page).toHaveURL(/eintrag=/);
}

test('preview: the VVT prints one privacy notice for all processing of a group', async ({
	page
}) => {
	await save(page, 'Lohnabrechnung');
	await save(page, 'Zeiterfassung');
	// applicants added to the second one too
	await save(page, 'Bewerbermanagement', 'Bewerber');

	await page.goto('werkzeuge/vvt/eintraege/', { waitUntil: 'networkidle' });
	await page.getByText('Datenschutzhinweise für …').click();
	const menu = page.locator('details.audience .menu');
	await expect(menu.getByRole('button')).toHaveText(['Beschäftigte', 'Bewerber']);

	await page.goto('werkzeuge/vvt/eintraege/?gruppe=beschaeftigte', { waitUntil: 'networkidle' });
	await page.emulateMedia({ media: 'print' });
	const paper = page.locator('.print-only').filter({ hasText: 'Datenschutzhinweise für' });
	await expect(paper.locator('h1')).toHaveText('Datenschutzhinweise für Beschäftigte');
	await expect(paper.locator('.print-parts h2')).toHaveText([
		'Verantwortlicher und Datenschutzbeauftragte',
		'1. Bewerbermanagement',
		'2. Lohnabrechnung',
		'3. Zeiterfassung',
		'Ihre Rechte'
	]);
	// the register itself is not printed alongside
	await expect(page.locator('.vvt-print')).toHaveCount(0);

	await page.goto('werkzeuge/vvt/eintraege/?gruppe=bewerber', { waitUntil: 'networkidle' });
	await expect(page.locator('.print-parts h2')).toHaveText([
		'Verantwortlicher und Datenschutzbeauftragte',
		'1. Bewerbermanagement',
		'Ihre Rechte'
	]);
});
