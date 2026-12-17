import { expect, test } from '@playwright/test';

test('preview: the target slider moves the target in every view at once', async ({ page }) => {
	await page.goto('werkzeuge/tom-pruefung/eintraege/?neu=1&beispiel=1', {
		waitUntil: 'networkidle'
	});
	await page.getByRole('button', { name: 'Speichern', exact: true }).click();
	const board = page.locator('section.dashboard');
	const summary = board.locator('.summary');
	await expect(summary).toContainText('Ziel 80 %');
	await expect(summary).toContainText('12 von 26 Unterbereichen unter 80 %');

	await board.getByLabel('Ziel').fill('60');
	await expect(summary).toContainText('Ziel 60 %');
	await expect(summary).toContainText('3 von 26 Unterbereichen unter 60 %');
	// the radar's legend and the panel beside it read the same target
	await expect(board.locator('.frame .legend')).toContainText('Ziel 60 %');
	await expect(board.locator('.frame .legend')).toContainText('Lücke unter 60 %');
	await expect(board.locator('.frame').getByText('erfüllt · Ziel 60 %').last()).toBeVisible();

	// a sub-area above the moved target no longer counts as weak
	await board.getByRole('button', { name: 'Gesamt', exact: true }).click();
	const weak = board.locator('.frame .rows .area').filter({ hasText: '801' });
	await expect(weak.locator('.pct')).not.toHaveClass(/under/);
	await board.getByLabel('Ziel').fill('70');
	await expect(weak.locator('.pct')).toHaveClass(/under/);
});
