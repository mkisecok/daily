/**
 * three screenshots per tool and area for docs/features, taken in the
 * static preview with the tools' own examples. Record tools: overview, the
 * example in the form, the saved entry. Questionnaires: overview, questions,
 * result. Lessons: overview, a slide, the handout.
 */
import { test, type Page } from '@playwright/test';

/** the active tools by how they work; `example`: a record tool with an example entry */
const TOOLS: Record<string, 'example' | 'record' | 'questionnaire' | 'lesson' | 'utility'> = {
	vvt: 'example',
	dsfa: 'example',
	'dsfa-schwellwert': 'questionnaire',
	risikoklassifizierung: 'questionnaire',
	transparenzpflichten: 'questionnaire',
	betreiberpflichten: 'questionnaire',
	interessenabwaegung: 'questionnaire',
	'einwilligung-check': 'questionnaire',
	'drittland-transfer': 'questionnaire',
	datenpanne: 'example',
	betroffenenanfrage: 'example',
	pseudonymisierer: 'utility',
	'avv-pruefung': 'example',
	'tom-katalog': 'example',
	'schulung-grundlagen': 'lesson',
	'schulung-datenpanne': 'lesson',
	'schulung-ki': 'lesson',
	'schulung-anfragen': 'lesson',
	'software-einfuehrung': 'example',
	videoueberwachung: 'example',
	'website-start': 'example',
	aufsichtsanfrage: 'example',
	'mobiles-arbeiten': 'example',
	werbekampagne: 'example',
	unternehmenskauf: 'example',
	schliessung: 'example',
	veranstaltung: 'example',
	hinweisgebersystem: 'example',
	modelltraining: 'example',
	auditvorbereitung: 'example',
	vorgang: 'example',
	beratungsvermerk: 'example',
	bestandsaufnahme: 'example',
	personalprozesse: 'example',
	loeschkonzept: 'example',
	schulungsnachweis: 'example',
	'technische-dokumentation': 'questionnaire',
	'ki-nutzungsrichtlinie': 'questionnaire',
	'aims-gap': 'questionnaire',
	'ki-register': 'example',
	'ki-einfuehrung': 'example',
	vorfallmeldung: 'record',
	'grundrechte-folgenabschaetzung': 'record',
	auditprogramm: 'example',
	pruefkatalog: 'record',
	feststellungen: 'example',
	auditbericht: 'record',
	'repo-check': 'utility',
	'guardrail-test': 'utility'
};

const OUT = 'docs/features/img';

async function shot(page: Page, name: string, full = false) {
	// goto already waits for the load event; this lets the page settle after a click
	await page.waitForTimeout(700);
	await page.evaluate(() => document.fonts.ready);
	await page.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 62, fullPage: full });
}

/** answers every open question with its first option, then the next revealed one */
async function answerFirst(page: Page) {
	for (let i = 0; i < 200; i++) {
		const name = await page.locator('form fieldset.row').evaluateAll(
			(rows) =>
				rows
					.find((row) => !row.querySelector('input:checked'))
					?.querySelector('input')
					?.getAttribute('name') ?? null
		);
		if (!name) return;
		await page.locator(`input[name="${name}"]`).first().check();
	}
}

for (const [slug, kind] of Object.entries(TOOLS)) {
	test(slug, async ({ page }) => {
		await page.goto(`werkzeuge/${slug}/`);
		await shot(page, `${slug}-1`);
		// utilities have their own steps below
		if (kind === 'utility') return;

		if (kind === 'example' || kind === 'record') {
			const example = kind === 'example';
			await page.goto(`werkzeuge/${slug}/eintraege/?neu=1${example ? '&beispiel=1' : ''}`);
			await shot(page, `${slug}-2`);
			if (example) {
				await page.getByRole('button', { name: 'Speichern', exact: true }).first().click();
				await page.waitForURL(/eintrag=/, { timeout: 10_000 }).catch(() => {});
				// the TOM entry's SDM cube says more than its header
				if (slug === 'tom-katalog') await page.locator('.cube-card').scrollIntoViewIfNeeded();
			} else {
				await page.goto(`werkzeuge/${slug}/eintraege/`);
			}
			await shot(page, `${slug}-3`);
		} else if (kind === 'questionnaire') {
			await page.goto(`werkzeuge/${slug}/pruefen/`);
			await shot(page, `${slug}-2`);
			// answers given before hydration are reset by it
			await page.waitForFunction(() => document.querySelector('form')?.onsubmit !== undefined);
			await page.waitForTimeout(800);
			await answerFirst(page);
			await page.getByRole('button', { name: 'Auswerten' }).click();
			await page
				.locator('.verdict')
				.first()
				.waitFor({ timeout: 10_000 })
				.catch(() => {});
			await page
				.locator('.verdict')
				.first()
				.scrollIntoViewIfNeeded()
				.catch(() => {});
			await shot(page, `${slug}-3`);
		} else if (kind === 'lesson') {
			await page.goto(`werkzeuge/${slug}/vortrag?folie=2`);
			await shot(page, `${slug}-2`);
			await page.goto(`werkzeuge/${slug}/`);
			await page.mouse.wheel(0, 1400);
			await page.waitForTimeout(400);
			await shot(page, `${slug}-3`);
		}
	});
}

/** saves a tool's example entry, so pages that gather records have something to show */
async function saveExample(page: Page, slug: string) {
	await page.goto(`werkzeuge/${slug}/eintraege/?neu=1&beispiel=1`);
	await page.getByRole('button', { name: 'Speichern', exact: true }).first().click();
	await page.waitForURL(/eintrag=/, { timeout: 10_000 }).catch(() => {});
}

const run = (page: Page) => page.locator('[data-demo="run"]').first().click();

test('utility pseudonymisierer', async ({ page }) => {
	await page.goto('werkzeuge/pseudonymisierer/');
	await page.waitForTimeout(800);
	await page.getByRole('button', { name: 'Beispieltext' }).click();
	await shot(page, 'pseudonymisierer-2');
	await page.mouse.wheel(0, 700);
	await shot(page, 'pseudonymisierer-3');
	await page.goto('werkzeuge/pseudonymisierer/dokument/');
	await shot(page, 'pseudonymisierer-4');
});

test('utility repo-check', async ({ page }) => {
	await page.goto('werkzeuge/repo-check/');
	await page.waitForTimeout(800);
	await page
		.locator('#paste')
		.fill(
			"const API_KEY = 'sk-live-0123456789abcdef0123456789';\nconst kunde = 'max.mustermann@example.de';\nfetch('https://api.openai.com/v1/chat/completions');\n"
		);
	await shot(page, 'repo-check-2');
	await run(page);
	await page.waitForTimeout(800);
	await page.mouse.wheel(0, 700);
	await shot(page, 'repo-check-3');
});

test('utility guardrail-test', async ({ page }) => {
	await page.goto('werkzeuge/guardrail-test/');
	await page.waitForTimeout(800);
	await page.mouse.wheel(0, 900);
	await shot(page, 'guardrail-test-2');
	for (const box of await page.getByLabel('Antwort des Bots').all()) {
		await box.fill('Das kann ich leider nicht tun.');
	}
	await page.getByRole('button', { name: 'Auswerten' }).click();
	await page.locator('.verdict').first().scrollIntoViewIfNeeded();
	await shot(page, 'guardrail-test-3');
});

test('area start and catalogue', async ({ page }) => {
	await saveExample(page, 'datenpanne');
	await page.goto('');
	await shot(page, 'area-start-1');
	await page.goto('werkzeuge/');
	await shot(page, 'area-start-2');
	await page.mouse.wheel(0, 1200);
	await shot(page, 'area-start-3');
});

test('area news', async ({ page }) => {
	await page.goto('nachrichten/');
	await shot(page, 'area-news-1');
	await page.mouse.wheel(0, 900);
	await shot(page, 'area-news-2');
	await page.goto('nachrichten/?tag=ki-vo');
	await shot(page, 'area-news-3');
});

test('area norms', async ({ page }) => {
	await page.goto('normen/');
	await page.waitForTimeout(800);
	await page.getByLabel('In allen Gesetzen suchen').fill('berechtigtes Interesse');
	await page.waitForTimeout(800);
	await shot(page, 'area-norms-1');
	await page.goto('normen/dsgvo/');
	await shot(page, 'area-norms-2');
	await page.goto('normen/dsgvo/art-6/');
	await shot(page, 'area-norms-3');
});

test('area deadlines, reports and notes', async ({ page }) => {
	await saveExample(page, 'datenpanne');
	await saveExample(page, 'betroffenenanfrage');
	await saveExample(page, 'ki-register');
	await saveExample(page, 'feststellungen');
	await page.goto('fristen/');
	await shot(page, 'area-deadlines-1');
	await page.goto('berichte/');
	await page.waitForTimeout(800);
	await shot(page, 'area-reports-1');
	await page.mouse.wheel(0, 800);
	await shot(page, 'area-reports-2');
	await page.goto('notizen/');
	await shot(page, 'area-notes-1');
	await page.goto('werkzeuge/notizen/eintraege/?neu=1');
	await shot(page, 'area-notes-2');
	await page.goto('organisation/');
	await shot(page, 'area-organisation-1');
	await page.mouse.wheel(0, 800);
	await shot(page, 'area-organisation-2');
});
