import { expect, test } from '@playwright/test';
import { base32, keycloakSignIn, totp } from './e2e-helpers.js';

/**
 * requires the local stack from compose.yaml (Keycloak with the imported
 * "daily" realm and infra/keycloak/two-factor.sh applied). The seeded test
 * user in infra/keycloak/realm-daily.json has an authenticator already.
 */

test('protected page redirects to Keycloak, signs in with a code, and signs out again', async ({
	page
}) => {
	await page.goto('/notizen');
	await expect(page).toHaveURL(/\/realms\/daily\/protocol\/openid-connect\/auth/);

	await keycloakSignIn(page);

	await expect(page).toHaveURL(/\/notizen$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Notizen');
	await expect(page.getByRole('button', { name: 'Abmelden' })).toBeVisible();

	await page.getByRole('button', { name: 'Abmelden' }).click();
	await expect(page).toHaveURL(/\/$/);
	await expect(page.getByRole('link', { name: 'Anmelden' })).toBeVisible();

	await page.goto('/notizen');
	await expect(page).toHaveURL(/\/realms\/daily\/protocol\/openid-connect\/auth/);
});

// the seeded user without an authenticator can set one up only once per realm import
test('a user without an authenticator has to set one up before getting in', async ({ page }) => {
	test.skip(!process.env.E2E_FRESH_REALM, 'needs a freshly imported realm');

	await page.goto('/notizen');
	await page.locator('#username').fill('ohne-faktor@dai-ly.de');
	await page.locator('#password').fill('test-dev-password');
	await page.locator('#kc-login').click();

	// Keycloak's set-up page: the key typed into an app instead of scanning the code
	await page.locator('#mode-manual').click();
	const key = await page.locator('#kc-totp-secret-key').innerText();
	await page.locator('#totp').fill(totp(base32(key)));
	await page.locator('#userLabel').fill('E2E');
	await page.locator('#saveTOTPBtn').click();

	await expect(page).toHaveURL(/\/notizen$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Notizen');
});
