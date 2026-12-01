import { describe, expect, it } from 'vitest';
import { secondFactorUsed, TWO_FACTOR_ACR } from './factor.js';

describe('two-factor sign-in', () => {
	it('accepts only the level with the one-time code', () => {
		expect(secondFactorUsed({ acr: TWO_FACTOR_ACR })).toBe(true);
		expect(secondFactorUsed({ acr: 'pwd' })).toBe(false);
		// Keycloak's own values for a fresh sign-in and a reused session
		expect(secondFactorUsed({ acr: '1' })).toBe(false);
		expect(secondFactorUsed({ acr: '0' })).toBe(false);
		expect(secondFactorUsed({})).toBe(false);
		expect(secondFactorUsed(undefined)).toBe(false);
	});
});
