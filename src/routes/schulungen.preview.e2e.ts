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
