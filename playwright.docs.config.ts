import { defineConfig } from '@playwright/test';

/**
 * screenshots for docs/features from the static preview: three per tool and
 * area, written to docs/features/img. `pnpm docs:shots`; one tool with
 * `-g <slug>`.
 */
export default defineConfig({
	webServer: {
		command: 'pnpm run build:static && pnpm run preview:static',
		url: 'http://localhost:4175/daily/',
		timeout: 300_000,
		reuseExistingServer: true,
		env: { PUBLIC_BASE_PATH: '/daily' }
	},
	use: {
		baseURL: 'http://localhost:4175/daily/',
		viewport: { width: 1280, height: 820 },
		locale: 'de-DE'
	},
	testDir: 'scripts',
	testMatch: 'feature-shots.ts',
	workers: 4,
	timeout: 90_000
});
