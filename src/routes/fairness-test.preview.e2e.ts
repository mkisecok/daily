import { expect, test } from '@playwright/test';

test('preview: the Fairness-Test flags the example rates and pairs', async ({ page }) => {
	await page.goto('werkzeuge/fairness-test/', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Beispiel laden' }).click();
	await page.getByRole('button', { name: 'Auswerten' }).click();
	await expect(page.locator('.verdict .headline')).toHaveText(
		'Gruppen werden nachweislich unterschiedlich behandelt.'
	);
	await expect(page.getByTestId('stats')).toContainText('Chi-Quadrat');
	await expect(page.locator('.outcomes tbody tr')).toHaveCount(3);

	await page.getByRole('radio', { name: 'Paarvergleich' }).check();
	await expect(page.locator('.verdict .headline')).toHaveText('Anna wird systematisch bevorzugt.');
	await expect(page.getByTestId('stats')).toContainText('12 Paare');
});
