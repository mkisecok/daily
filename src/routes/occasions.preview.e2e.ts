import { expect, test } from '@playwright/test';
import { answerAll } from './e2e-helpers.js';

test('preview: introducing software links the DPIA screening and attaches its result', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('werkzeuge/software-einfuehrung/eintraege/?neu=1', { waitUntil: 'networkidle' });
	await page.getByLabel('Software oder Dienst').fill('Bewerbermanagement');
	const scope = page.locator('#sec-vorhaben');
	await scope.getByRole('button', { name: 'Verarbeitet personenbezogene Daten' }).click();
	await scope.getByRole('button', { name: 'Läuft beim Anbieter (Cloud, SaaS)' }).click();

	// parts outside the scope fold, the cloud points appear
	await expect(page.locator('#sec-drittland')).toContainText('Entfällt für den gewählten Umfang.');
	await expect(page.locator('#sec-beschaeftigte')).toContainText(
		'Entfällt für den gewählten Umfang.'
	);
	await expect(page.locator('.check', { hasText: 'Ausstieg geregelt' })).toBeVisible();
	await page
		.locator('.check', { hasText: 'Zweck und Rechtsgrundlage' })
		.getByText('Ja', { exact: true })
		.click();
	await page.getByRole('button', { name: 'Speichern' }).click();
	await expect(page).toHaveURL(/eintrag=/);

	await expect(page.locator('.verdict .headline')).toHaveText('Prüfung läuft.');
	await expect(page.locator('.verdict')).toContainText(
		'Noch durchzuführen: DSFA-Schwellwertanalyse.'
	);

	// run the screening from the entry and take its result back
	await page
		.locator('.record-view .row', { hasText: 'DSFA-Schwellwertanalyse' })
		.getByRole('link', { name: /Prüfung durchführen/ })
		.click();
	await expect(page.getByText('Prüfung für den Eintrag „Bewerbermanagement“')).toBeVisible();
	await answerAll(page, () => 'no');
	await page.getByRole('button', { name: 'Auswerten' }).click();
	await page.getByRole('button', { name: 'In Neue Software einführen übernehmen' }).click();

	await expect(page).toHaveURL(/software-einfuehrung\/eintraege\/\?eintrag=/);
	await expect(
		page.locator('.record-view .row', { hasText: 'DSFA-Schwellwertanalyse' })
	).toContainText('Keine DSFA erforderlich.');
	await expect(page.locator('.verdict')).not.toContainText('Noch durchzuführen');
});

test('preview: introducing an AI tool adds the high-risk duties after a high-risk classification', async ({
	page
}) => {
	const at = '2026-11-12T09:00:00.000Z';
	const data = {
		bezeichnung: 'Bewerber-Ranking',
		umfang: ['entscheidungen'],
		einstufung: {
			tool: 'risikoklassifizierung',
			catalogVersion: 1,
			verdict: 'positive',
			outcome: 'hochrisiko',
			headline: { de: 'Hochrisiko-KI-System.', en: 'High-risk AI system.' },
			at
		}
	};
	await page.goto('', { waitUntil: 'networkidle' });
	await page.evaluate(
		(record) =>
			localStorage.setItem('daily.records.v1', JSON.stringify({ records: [record], events: [] })),
		{
			id: 'ki-1',
			toolSlug: 'ki-einfuehrung',
			definitionVersion: 1,
			state: 'pruefung',
			title: data.bezeichnung,
			data,
			version: 1,
			createdAt: at,
			updatedAt: at,
			archivedAt: null
		}
	);
	await page.goto('werkzeuge/ki-einfuehrung/eintraege/?eintrag=ki-1', { waitUntil: 'networkidle' });
	await expect(page.locator('.verdict')).toContainText('2. Dezember 2027');
	await expect(page.locator('.record-view')).toContainText(
		'Menschliche Aufsicht durch kompetente, befugte Personen benannt'
	);

	await page.getByRole('button', { name: 'Bearbeiten' }).click();
	// Art. 26: instructions, oversight, staff, FRIA, monitoring, logs
	await expect(page.locator('#sec-hochrisiko .check')).toHaveCount(7);
	await expect(page.locator('#sec-transparenz')).toContainText(
		'Entfällt für den gewählten Umfang.'
	);
});

test('preview: video surveillance adds the storage part with recording and asks for the balancing test', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('werkzeuge/videoueberwachung/eintraege/?neu=1', { waitUntil: 'networkidle' });
	await page.getByLabel('Anlage oder Standort').fill('Lager Nord');
	await expect(page.locator('#sec-speicherung')).toContainText(
		'Entfällt für den gewählten Umfang.'
	);
	await expect(page.locator('.check', { hasText: 'Tonaufnahme abgeschaltet' })).toHaveCount(0);

	const scope = page.locator('#sec-anlage');
	await scope
		.getByRole('button', { name: 'Bilder werden gespeichert, nicht nur live gezeigt' })
		.click();
	await scope
		.getByRole('button', { name: 'Kameras können schwenken, zoomen oder Ton aufnehmen' })
		.click();
	await expect(page.locator('.check', { hasText: 'Speicherdauer festgelegt' })).toBeVisible();
	await expect(page.locator('.check', { hasText: 'Tonaufnahme abgeschaltet' })).toBeVisible();
	await page
		.locator('.check', { hasText: 'Speicherdauer festgelegt' })
		.getByText('Nein', { exact: true })
		.click();
	await page.getByRole('button', { name: 'Speichern' }).click();
	await expect(page).toHaveURL(/eintrag=/);

	await expect(page.locator('.verdict .headline')).toHaveText('Noch nicht freigabefähig.');
	await expect(page.locator('.verdict')).toContainText(
		'Noch durchzuführen: Interessenabwägung, DSFA-Schwellwertanalyse.'
	);
	await expect(
		page.locator('.record-view .row', { hasText: 'Interessenabwägung' }).getByRole('link', {
			name: /Prüfung durchführen/
		})
	).toBeVisible();
});

test('preview: a website with tracking gets the consent part and asks for the consent check', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('werkzeuge/website-start/eintraege/?neu=1', { waitUntil: 'networkidle' });
	await page.getByLabel('Website oder Shop').fill('beispiel.de');
	await expect(page.locator('#sec-einwilligung')).toContainText(
		'Entfällt für den gewählten Umfang.'
	);

	await page
		.locator('#sec-vorhaben')
		.getByRole('button', { name: 'Analyse- oder Marketing-Werkzeuge, nicht nötige Cookies' })
		.click();
	await expect(
		page.locator('.check', { hasText: 'Ablehnen schon auf der ersten Ebene' })
	).toBeVisible();
	await expect(page.locator('.check', { hasText: 'Videos, Karten' })).toHaveCount(0);
	await page
		.locator('.check', { hasText: 'Ablehnen schon auf der ersten Ebene' })
		.getByText('Nein', { exact: true })
		.click();
	await page.getByRole('button', { name: 'Speichern' }).click();
	await expect(page).toHaveURL(/eintrag=/);

	await expect(page.locator('.verdict .headline')).toHaveText('Noch nicht startklar.');
	await expect(page.locator('.verdict')).toContainText(
		'Noch durchzuführen: Einwilligungs-Check für das Banner.'
	);
});

test('preview: a complaint to the authority starts from the example and shows the open request as a gap', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('werkzeuge/aufsichtsanfrage/eintraege/?neu=1', { waitUntil: 'networkidle' });
	await page.getByRole('link', { name: 'Beispiel laden' }).click();
	await expect(page.getByLabel('Betreff')).toHaveValue('Beschwerde wegen Auskunft (Beispiel)');
	await expect(page.locator('#sec-vor_ort')).toContainText('Entfällt für den gewählten Umfang.');
	await page.getByRole('button', { name: 'Speichern' }).click();
	await expect(page).toHaveURL(/eintrag=/);

	await expect(page.locator('.verdict .headline')).toHaveText('Noch nicht antwortbereit.');
	await expect(page.locator('.verdict')).toContainText('Beschwerde: Das ursprüngliche Anliegen');
	await expect(page.locator('.verdict')).toContainText(
		'Die zugrunde liegende Betroffenenanfrage verknüpfen.'
	);
	await expect(page.locator('section.deadlines')).toContainText('Antwort an die Aufsichtsbehörde');
});

test('preview: remote work adds the private-device part when own devices are allowed', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('werkzeuge/mobiles-arbeiten/eintraege/?neu=1', { waitUntil: 'networkidle' });
	await page.getByLabel('Bezeichnung', { exact: true }).fill('Mobiles Arbeiten Vertrieb');
	await expect(page.locator('#sec-privat')).toContainText('Entfällt für den gewählten Umfang.');
	await page
		.locator('#sec-vorhaben')
		.getByRole('button', { name: 'Private Geräte dürfen genutzt werden' })
		.click();
	await page
		.locator('.check', { hasText: 'Dienstliche Daten getrennt' })
		.getByText('Nein', { exact: true })
		.click();
	await page.getByRole('button', { name: 'Speichern' }).click();
	await expect(page).toHaveURL(/eintrag=/);

	await expect(page.locator('.verdict .headline')).toHaveText('Noch nicht freigabefähig.');
	await expect(page.locator('.verdict')).toContainText(
		'Private Geräte: Dienstliche Daten getrennt'
	);
	await expect(page.locator('.verdict')).toContainText('Den TOM-Katalog verknüpfen.');
});

test('preview: replacing a cloud provider adds the Data Act switching points', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('werkzeuge/software-einfuehrung/eintraege/?neu=1', { waitUntil: 'networkidle' });
	await page.getByLabel('Software oder Dienst', { exact: true }).fill('Ticketsystem');
	await expect(page.locator('#sec-dataact')).toContainText('Entfällt für den gewählten Umfang.');
	const scope = page.locator('#sec-vorhaben');
	await scope.getByRole('button', { name: 'Ablösung eines Dienstleisters', exact: true }).click();
	await scope
		.getByRole('button', {
			name: 'Ablösung: bisher ein Cloud- oder anderer Datenverarbeitungsdienst (Data Act)'
		})
		.click();
	await expect(page.getByLabel('Bisheriger Dienstleister', { exact: true })).toBeVisible();
	await expect(page.locator('.check', { hasText: 'höchstens zwei Monate' })).toBeVisible();
	await page
		.locator('.check', { hasText: 'Schriftliche Bestätigung der Löschung' })
		.getByText('Nein', { exact: true })
		.click();
	await page.getByRole('button', { name: 'Speichern' }).click();
	await expect(page).toHaveURL(/eintrag=/);

	await expect(page.locator('.verdict .headline')).toHaveText('Noch nicht freigabefähig.');
	await expect(page.locator('.verdict')).toContainText('Art. 25, 29 Data Act');
});

test('preview: a phone campaign asks for documented consent under § 7a UWG', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('werkzeuge/werbekampagne/eintraege/?neu=1', { waitUntil: 'networkidle' });
	await page.getByLabel('Bezeichnung', { exact: true }).fill('Rückruf-Aktion');
	await page
		.locator('#sec-vorhaben')
		.getByRole('button', { name: 'Anrufe bei Verbrauchern' })
		.click();
	await expect(page.locator('#sec-email')).toContainText('Entfällt für den gewählten Umfang.');
	await page
		.locator('.check', { hasText: 'fünf Jahre ab Erteilung' })
		.getByText('Nein', { exact: true })
		.click();
	await page.getByRole('button', { name: 'Speichern' }).click();
	await expect(page).toHaveURL(/eintrag=/);

	await expect(page.locator('.verdict .headline')).toHaveText('Noch nicht versandbereit.');
	await expect(page.locator('.verdict')).toContainText(
		'Telefon: Einwilligung bei Erteilung dokumentiert'
	);
	await expect(page.locator('.verdict')).toContainText('§ 7a UWG');
});

test('preview: an asset deal shows the DSK case groups and flags a personal data room', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('werkzeuge/unternehmenskauf/eintraege/?neu=1&beispiel=1', {
		waitUntil: 'networkidle'
	});
	await expect(page.locator('.check', { hasText: 'Offene Forderungen' })).toBeVisible();
	await expect(page.locator('#sec-gesellschaft')).toContainText(
		'Entfällt für den gewählten Umfang.'
	);
	await page.getByRole('button', { name: 'Speichern' }).click();
	await expect(page).toHaveURL(/eintrag=/);

	await expect(page.locator('.verdict .headline')).toHaveText(
		'Handlungsbedarf in der Transaktion.'
	);
	await expect(page.locator('.verdict')).toContainText('Due Diligence: Angaben zu Kunden');
	await expect(page.locator('.verdict')).toContainText('Datum der Unterrichtung');
});

test('preview: winding up a business adds custody after liquidation', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('werkzeuge/schliessung/eintraege/?neu=1&beispiel=1', {
		waitUntil: 'networkidle'
	});
	await expect(page.locator('#sec-liquidation')).toContainText(
		'Entfällt für den gewählten Umfang.'
	);
	await page.getByLabel('Was steht an?', { exact: true }).click();
	await page
		.getByRole('option', { name: 'Das Unternehmen wird aufgegeben oder liquidiert' })
		.click();
	await expect(
		page.locator('.check', { hasText: 'zehn Jahre einem Gesellschafter' })
	).toBeVisible();
	await page.getByRole('button', { name: 'Speichern' }).click();
	await expect(page).toHaveURL(/eintrag=/);

	await expect(page.locator('.verdict .headline')).toHaveText('Noch nicht abschließbar.');
	await expect(page.locator('.verdict')).toContainText('§ 74 Abs. 2 GmbHG');
});

test('preview: an event with photos and children shows the consent gaps', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('werkzeuge/veranstaltung/eintraege/?neu=1&beispiel=1', {
		waitUntil: 'networkidle'
	});
	await expect(page.locator('#sec-stream')).toContainText('Entfällt für den gewählten Umfang.');
	await page.getByRole('button', { name: 'Speichern' }).click();
	await expect(page).toHaveURL(/eintrag=/);

	await expect(page.locator('.verdict .headline')).toHaveText('Handlungsbedarf vor dem Termin.');
	await expect(page.locator('.verdict')).toContainText('Kinder: Fotos von Kindern');
	await expect(page.locator('.verdict')).toContainText('Interessenabwägung für die Fotos');
});

test('preview: a whistleblowing office shows the deadline and anonymity gaps', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('werkzeuge/hinweisgebersystem/eintraege/?neu=1&beispiel=1', {
		waitUntil: 'networkidle'
	});
	await expect(page.locator('#sec-dritte')).not.toContainText('Entfällt für den gewählten Umfang.');
	await page.getByRole('button', { name: 'Speichern' }).click();
	await expect(page).toHaveURL(/eintrag=/);

	await expect(page.locator('.verdict .headline')).toHaveText(
		'Handlungsbedarf bei der Meldestelle.'
	);
	await expect(page.locator('.verdict')).toContainText('Eingang spätestens nach sieben Tagen');
	await expect(page.locator('.verdict')).toContainText('DSFA-Schwellwertanalyse');
});

test('preview: training a model on tickets shows the purpose and memorising gaps', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('werkzeuge/modelltraining/eintraege/?neu=1&beispiel=1', {
		waitUntil: 'networkidle'
	});
	await expect(page.locator('#sec-gpai')).toContainText('Entfällt für den gewählten Umfang.');
	await page.getByRole('button', { name: 'Speichern' }).click();
	await expect(page).toHaveURL(/eintrag=/);

	await expect(page.locator('.verdict .headline')).toHaveText('Handlungsbedarf vor der Freigabe.');
	await expect(page.locator('.verdict')).toContainText('Trainingsdaten: Zweckänderung geprüft');
	await expect(page.locator('.verdict')).toContainText('Interessenabwägung');
});

test('preview: a surveillance audit shows the open findings and the missing review', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('werkzeuge/auditvorbereitung/eintraege/?neu=1&beispiel=1', {
		waitUntil: 'networkidle'
	});
	await expect(page.locator('#sec-kunde')).toContainText('Entfällt für den gewählten Umfang.');
	await page.getByRole('button', { name: 'Speichern' }).click();
	await expect(page).toHaveURL(/eintrag=/);

	await expect(page.locator('.verdict .headline')).toHaveText('Handlungsbedarf vor dem Audit.');
	await expect(page.locator('.verdict')).toContainText('Rahmen und Nachweise: Feststellungen');
	await expect(page.locator('.verdict')).toContainText('Managementsystem: Managementbewertung');
});
