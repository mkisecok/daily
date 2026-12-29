import { m } from '#lib/paraglide/messages.js';
import type { FindingGroup } from '../groups.js';
import { TOKEN_TYPES } from '../rules.js';
import type { RuleKey, TokenType } from '../types.js';

export const GROUP_LABEL: Record<FindingGroup, () => string> = {
	person: m.anon_group_person,
	contact: m.anon_group_contact,
	firm: m.anon_group_firm,
	number: m.anon_group_number,
	sensitive: m.anon_group_sensitive,
	date: m.anon_group_date,
	own: m.anon_group_own
};

export const RULE_LABEL: Record<RuleKey, () => string> = {
	name: m.anon_rule_name,
	email: m.anon_rule_email,
	phone: m.anon_rule_phone,
	address: m.anon_rule_address,
	date: m.anon_rule_date,
	anydate: m.anon_rule_anydate,
	postcode: m.anon_rule_postcode,
	plate: m.anon_rule_plate,
	pension: m.anon_rule_pension,
	kvnr: m.anon_rule_kvnr,
	passport: m.anon_rule_passport,
	ip: m.anon_rule_ip,
	iban: m.anon_rule_iban,
	creditcard: m.anon_rule_creditcard,
	taxid: m.anon_rule_taxid,
	insurance: m.anon_rule_insurance,
	health: m.anon_rule_health,
	religion: m.anon_rule_religion,
	political: m.anon_rule_political,
	sexual: m.anon_rule_sexual,
	ethnic: m.anon_rule_ethnic,
	union: m.anon_rule_union,
	genetic: m.anon_rule_genetic,
	biometric: m.anon_rule_biometric
};

export const TYPE_LABEL: Record<TokenType, () => string> = {
	NAME: m.anon_type_name,
	EMAIL: m.anon_type_email,
	PHONE: m.anon_type_phone,
	ADDRESS: m.anon_type_address,
	DATE: m.anon_type_date,
	NUMBER: m.anon_type_number,
	HEALTH_DATA: m.anon_type_health,
	RELIGION: m.anon_type_religion,
	POLITICAL: m.anon_type_political,
	SEXUAL_ORIENT: m.anon_type_sexual,
	ETHNIC_ORIGIN: m.anon_type_ethnic,
	TRADE_UNION: m.anon_type_union,
	GENETIC_DATA: m.anon_type_genetic,
	BIOMETRIC_DATA: m.anon_type_biometric,
	ORGANISATION: m.anon_type_organisation,
	SENSITIVE: m.anon_type_sensitive,
	CUSTOM: m.anon_type_custom
};

/** every placeholder type as an item of a dropdown */
export const typeItems = () =>
	TOKEN_TYPES.map((type) => ({ value: type, label: TYPE_LABEL[type]() }));
