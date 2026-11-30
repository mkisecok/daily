import { expect, test } from '@playwright/test';
import { choose } from './e2e-helpers.js';

/** a client's processing list as Excel saves it as CSV in Germany */
const LIST = [
	'Verarbeitungstätigkeit;Rolle;Zweck;Betroffene;Datenarten;Status',
	'Lohnabrechnung;Verantwortlicher;Gehälter zahlen;Beschäftigte;Kontaktdaten, Bank- und Zahlungsdaten;Aktiv',
	'Bewerbermanagement;Verantwortlicher;Stellen besetzen;Bewerber;"Kontaktdaten, Lebenslauf";Entwurf',
	'Videoüberwachung;;Schutz vor Diebstahl;Besucher und Websitenutzer;Bild- und Tonaufnahmen;Aktiv'
].join('\r\n');

test('preview: a register is filled from a spreadsheet after checking each row', async ({
	page
}) => {
	await page.goto('werkzeuge/vvt/eintraege/', { waitUntil: 'networkidle' });
	await page.getByRole('link', { name: 'Importieren' }).click();
	await expect(page).toHaveURL(/vvt\/importieren/);

	await page
		.getByLabel('Datei wählen')
		.setInputFiles({ name: 'vvt.csv', mimeType: 'text/csv', buffer: Buffer.from(LIST) });

	// columns named like a field are matched; the rest is the person's call
	const columns = page.getByRole('region', { name: 'Spalten zuordnen' });
	await expect(columns.locator('#import-map-2')).toContainText('Zwecke der Verarbeitung');
	await expect(columns.locator('#import-map-0')).toContainText('Nicht übernehmen');
	await expect(columns).toContainText(
		'Pflichtfelder ohne Spalte: Bezeichnung, Kategorien personenbezogener Daten.'
	);
	await choose(columns.locator('#import-map-0'), 'bezeichnung');
	await choose(columns.locator('#import-map-4'), 'datenkategorien');

	const preview = page.getByRole('region', { name: 'Vorschau' });
	await expect(preview).toContainText('Zeilen: 3 · werden angelegt: 2 · nicht: 1');
	const applicants = preview.locator('li').filter({ hasText: 'Bewerbermanagement' }).first();
	await expect(applicants).toContainText('„Lebenslauf“ passt zu keiner Auswahl');
	await expect(preview.locator('li').filter({ hasText: 'Videoüberwachung' })).toContainText(
		'fehlt: Rolle'
	);

	await preview.getByRole('button', { name: 'Einträge anlegen (2)' }).click();
	await expect(page.getByRole('status')).toContainText('Importiert: 2.');

	await page.goto('werkzeuge/vvt/eintraege/', { waitUntil: 'networkidle' });
	await expect(page.getByRole('link', { name: 'Lohnabrechnung' })).toBeVisible();
	await page.getByRole('link', { name: 'Bewerbermanagement' }).click();
	await expect(page.getByRole('main')).toContainText('Kontaktdaten');
	await expect(page.getByRole('main')).toContainText('Bewerber');

	// a second import of the same file creates nothing twice
	await page.goto('werkzeuge/vvt/importieren/', { waitUntil: 'networkidle' });
	await page
		.getByLabel('Datei wählen')
		.setInputFiles({ name: 'vvt.csv', mimeType: 'text/csv', buffer: Buffer.from(LIST) });
	await choose(page.locator('#import-map-0'), 'bezeichnung');
	await expect(page.getByRole('region', { name: 'Vorschau' })).toContainText('werden angelegt: 0');
	await expect(page.getByText('gibt es schon')).toHaveCount(2);
});
