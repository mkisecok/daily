/**
 * mandatory two-factor sign-in. Keycloak's browser flow has two levels of
 * authentication: password ("pwd") and password plus a one-time code
 * ("2fa"), set up by infra/keycloak/two-factor.sh. Daily asks for "2fa" and
 * accepts a sign-in only when the ID token says that level was reached, so a
 * realm without the flow cannot let anyone in on a password alone.
 */
export const TWO_FACTOR_ACR = '2fa';

/** whether the ID token says the second factor was used */
export function secondFactorUsed(
	claims: { readonly [claim: string]: unknown } | undefined
): boolean {
	return claims?.acr === TWO_FACTOR_ACR;
}
