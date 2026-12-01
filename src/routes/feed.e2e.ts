import { expect, test } from '@playwright/test';
import { keycloakSignIn } from './e2e-helpers.js';

test('news page filters by Art and Regelwerk through the query string', async ({ page }) => {
	await page.goto('/nachrichten?art=bussgeld');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nachrichten');

	const filters = page.getByRole('navigation', { name: 'Filter' });
	await expect(filters.getByRole('link', { name: /^Bußgeld/ })).toHaveAttribute(
		'aria-current',
		'true'
	);
	await expect(filters.getByRole('link', { name: 'Filter Bußgeld entfernen' })).toBeVisible();

	await filters.getByRole('link', { name: 'Filter Bußgeld entfernen' }).click();
	await expect(page).toHaveURL(/\/nachrichten$/);
	await expect(filters.getByRole('link', { name: 'Alle', exact: true })).toHaveAttribute(
		'aria-current',
		'true'
	);
	await expect(filters.getByText(/^\d+ Meldungen$/)).toBeVisible();
});

test('news page is available in English', async ({ page }) => {
	await page.goto('/en/nachrichten');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('News');
	await expect(page.getByRole('navigation', { name: 'Filters' })).toBeVisible();
});

test('signed-in users can bookmark and unbookmark an item', async ({ page }) => {
	await page.goto('/auth/login?next=%2Fnachrichten');
	await keycloakSignIn(page);
	await expect(page).toHaveURL(/\/nachrichten$/);

	const first = page.locator('li.item').first();
	const button = first.getByRole('button', { name: /^(Merken|Gemerkt)$/ });
	const before = await button.getAttribute('aria-pressed');

	await button.click();
	await expect(button).toHaveAttribute('aria-pressed', before === 'true' ? 'false' : 'true');
	await button.click();
	await expect(button).toHaveAttribute('aria-pressed', before ?? 'false');
});
