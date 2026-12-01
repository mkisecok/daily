import { expect, test } from '@playwright/test';

const PDF = Buffer.from('%PDF-1.7\n1 0 obj << >> endobj\n%%EOF');

test('preview: evidence is filed on an entry, downloaded and removed', async ({ page }) => {
	await page.goto('werkzeuge/avv-pruefung/eintraege/?neu=1&beispiel=1', {
		waitUntil: 'networkidle'
	});
	await page.getByRole('button', { name: 'Speichern', exact: true }).first().click();
	await expect(page).toHaveURL(/eintrag=/);

	const files = page.getByRole('region', { name: 'Nachweise' });
	await expect(files).toContainText('Noch kein Nachweis abgelegt.');
	await expect(files).toContainText('In der Vorschau bleiben Nachweise in diesem Browser.');

	await files.getByLabel('Datei ablegen').setInputFiles([
		{ name: 'AVV signiert.pdf', mimeType: 'application/pdf', buffer: PDF },
		{ name: 'setup.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('MZ') },
		{ name: 'rechnung.pdf', mimeType: 'application/pdf', buffer: Buffer.from('PK\u0003\u0004') }
	]);
	await expect(files.getByRole('status')).toContainText('Abgelegt: AVV signiert.pdf');
	await expect(files.getByRole('alert').first()).toContainText('setup.exe');
	await expect(files.getByRole('alert').last()).toContainText('Der Inhalt passt nicht');
	await expect(files.locator('li')).toHaveCount(1);

	// it survives a reload: the browser keeps it
	await page.reload({ waitUntil: 'networkidle' });
	const download = page.waitForEvent('download');
	await files.getByRole('button', { name: 'Herunterladen: AVV signiert.pdf' }).click();
	expect((await download).suggestedFilename()).toBe('AVV signiert.pdf');

	await files.getByRole('button', { name: 'Entfernen: AVV signiert.pdf' }).click();
	await page
		.getByRole('dialog')
		.getByRole('button', { name: 'Entfernen: AVV signiert.pdf' })
		.click();
	await expect(files).toContainText('Noch kein Nachweis abgelegt.');
});
