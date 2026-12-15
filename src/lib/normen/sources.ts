import type { LegalBasis, Law, Localized } from '../tools/types.js';

/**
 * Sources Daily cites but does not hold in the Normen: public statutes on
 * gesetze-im-internet.de and the papers of supervisory authorities, the EDPB,
 * the BSI and the courts. Daily links to the publisher instead of copying the
 * text. ISO and DIN standards are sold, so they stay without a link.
 * Every address was checked by hand on 2026-12-11.
 */

export type SourceGroup = 'statute' | 'authority' | 'bsi' | 'court' | 'eu';

export type Source = {
	law: Law;
	title: Localized;
	url: string;
	group: SourceGroup;
	/** which citations of the law this document answers; omitted, all of them */
	match?: RegExp;
};

const L = (de: string, en = de): Localized => ({ de, en });

const DSK = 'https://www.datenschutzkonferenz-online.de/media';
const EDPB = 'https://www.edpb.europa.eu';
const BSI = 'https://www.bsi.bund.de';

/** German statutes by their path on gesetze-im-internet.de */
const STATUTES: { law: Law; slug: string; title: Localized }[] = [
	{
		law: 'AGG',
		slug: 'agg',
		title: L('Allgemeines Gleichbehandlungsgesetz', 'General Act on Equal Treatment')
	},
	{ law: 'AO', slug: 'ao_1977', title: L('Abgabenordnung', 'Fiscal Code') },
	{ law: 'ArbGG', slug: 'arbgg', title: L('Arbeitsgerichtsgesetz', 'Labour Courts Act') },
	{ law: 'BGB', slug: 'bgb', title: L('Bürgerliches Gesetzbuch', 'Civil Code') },
	{
		law: 'DDG',
		slug: 'ddg',
		title: L('Digitale-Dienste-Gesetz', 'Digital Services Act (Germany)')
	},
	{ law: 'GmbHG', slug: 'gmbhg', title: L('GmbH-Gesetz', 'Limited Liability Companies Act') },
	{ law: 'HGB', slug: 'hgb', title: L('Handelsgesetzbuch', 'Commercial Code') },
	{
		law: 'HinSchG',
		slug: 'hinschg',
		title: L('Hinweisgeberschutzgesetz', 'Whistleblower Protection Act')
	},
	{ law: 'KUG', slug: 'kunsturhg', title: L('Kunsturhebergesetz', 'Art Copyright Act') },
	{
		law: 'OWiG',
		slug: 'owig_1968',
		title: L('Gesetz über Ordnungswidrigkeiten', 'Administrative Offences Act')
	},
	{ law: 'StGB', slug: 'stgb', title: L('Strafgesetzbuch', 'Criminal Code') },
	{
		law: 'UWG',
		slug: 'uwg_2004',
		title: L('Gesetz gegen den unlauteren Wettbewerb', 'Act against Unfair Competition')
	},
	{
		law: 'VwGO',
		slug: 'vwgo',
		title: L('Verwaltungsgerichtsordnung', 'Code of Administrative Court Procedure')
	}
];

/** papers and rulings; the first whose `match` fits a citation wins */
export const DOCUMENTS: Source[] = [
	{
		law: 'DSK',
		match: /SDM|Standard-Datenschutzmodell/,
		title: L(
			'Das Standard-Datenschutzmodell (SDM), Version 3.1',
			'The Standard Data Protection Model (SDM), version 3.1'
		),
		url: `${DSK}/ah/SDM-Methode-V31.pdf`,
		group: 'authority'
	},
	{
		law: 'DSK',
		match: /Muss-Liste/,
		title: L(
			'Liste der Verarbeitungstätigkeiten, für die eine DSFA durchzuführen ist (Muss-Liste), Version 1.1',
			'List of processing operations that require a DPIA (must-list), version 1.1'
		),
		url: `${DSK}/ah/20181017_ah_DSK_DSFA_Muss-Liste_Version_1.1_Deutsch.pdf`,
		group: 'authority'
	},
	...[5, 13, 18, 19].map((n): Source => ({
		law: 'DSK',
		match: new RegExp(`Kurzpapier Nr\\. ${n}\\b`),
		title: L(`DSK-Kurzpapier Nr. ${n}`, `DSK short paper no. ${n}`),
		url: `${DSK}/kp/dsk_kpnr_${n}.pdf`,
		group: 'authority'
	})),
	{
		law: 'DSK',
		match: /Videoüberwachung/,
		title: L(
			'Orientierungshilfe Videoüberwachung durch nicht-öffentliche Stellen (2020)',
			'Guidance on video surveillance by private bodies (2020)'
		),
		url: `${DSK}/oh/20200903_oh_v%C3%BC_dsk.pdf`,
		group: 'authority'
	},
	{
		law: 'DSK',
		match: /E-Mail und Internet/,
		title: L(
			'Orientierungshilfe E-Mail und Internet am Arbeitsplatz',
			'Guidance on e-mail and internet at work'
		),
		url: `${DSK}/oh/201601_oh_email_und_internetdienste.pdf`,
		group: 'authority'
	},
	{
		law: 'DSK',
		match: /Digitale Dienste/,
		title: L('Orientierungshilfe Digitale Dienste', 'Guidance on digital services'),
		url: `${DSK}/oh/OH_Digitale_Dienste.pdf`,
		group: 'authority'
	},
	{
		law: 'DSK',
		match: /Verzeichnis von Verarbeitungstätigkeiten/,
		title: L(
			'Hinweise zum Verzeichnis von Verarbeitungstätigkeiten',
			'Notes on the record of processing activities'
		),
		url: `${DSK}/ah/201802_ah_verzeichnis_verarbeitungstaetigkeiten.pdf`,
		group: 'authority'
	},
	{
		law: 'DSK',
		match: /Online-Handel/,
		title: L(
			'Beschluss vom 24.03.2022 zur Datenminimierung im Online-Handel',
			'Decision of 24 March 2022 on data minimisation in online retail'
		),
		url: `${DSK}/dskb/20222604_beschluss_datenminimierung_onlinehandel.pdf`,
		group: 'authority'
	},
	{
		law: 'DSK',
		match: /Asset Deal/,
		title: L(
			'Beschluss vom 11.09.2024 zu Asset Deals',
			'Decision of 11 September 2024 on asset deals'
		),
		url: `${DSK}/dskb/2024-09-11_Beschluss%20DSK_%20Asset_Deals.pdf`,
		group: 'authority'
	},
	{
		law: 'EDPB',
		match: /\b0?7\/2020\b/,
		title: L(
			'Leitlinien 07/2020 zu Verantwortlichem und Auftragsverarbeiter',
			'Guidelines 07/2020 on controller and processor'
		),
		url: `${EDPB}/our-work-tools/our-documents/guidelines/guidelines-072020-concepts-controller-and-processor-gdpr_de`,
		group: 'authority'
	},
	{
		law: 'EDPB',
		match: /\b0?5\/2021\b/,
		title: L(
			'Leitlinien 05/2021 zu Art. 3 und Kapitel V (Drittlandübermittlung)',
			'Guidelines 05/2021 on Article 3 and Chapter V'
		),
		url: `${EDPB}/our-work-tools/our-documents/guidelines/guidelines-052021-interplay-between-application-article-3_en`,
		group: 'authority'
	},
	{
		law: 'EDPB',
		match: /\b0?1\/2022\b/,
		title: L('Leitlinien 01/2022 zum Auskunftsrecht', 'Guidelines 01/2022 on the right of access'),
		url: `${EDPB}/system/files/2023-04/edpb_guidelines_202201_data_subject_rights_access_v2_en.pdf`,
		group: 'authority'
	},
	{
		law: 'EDPB',
		match: /\b0?9\/2022\b/,
		title: L(
			'Leitlinien 9/2022 zur Meldung von Datenpannen',
			'Guidelines 9/2022 on personal data breach notification'
		),
		url: `${EDPB}/system/files/2024-10/edpb_guidelines_202209_personal_data_breach_notification_v2.0_de_0.pdf`,
		group: 'authority'
	},
	{
		law: 'EDPB',
		match: /\b0?3\/2019\b/,
		title: L('Leitlinien 3/2019 zur Videoüberwachung', 'Guidelines 3/2019 on video devices'),
		url: `${EDPB}/system/files/documents/files/file1/edpb_guidelines_201903_video_devices_en_0.pdf`,
		group: 'authority'
	},
	{
		law: 'EDPB',
		match: /\b0?1\/2024\b/,
		title: L(
			'Leitlinien 1/2024 zum berechtigten Interesse (Art. 6 Abs. 1 lit. f)',
			'Guidelines 1/2024 on legitimate interest (Art. 6(1)(f))'
		),
		url: `${EDPB}/documents/guideline/guidelines-12024-on-processing-of-personal-data-based-on-article-61f-gdpr_en`,
		group: 'authority'
	},
	{
		law: 'EDPB',
		match: /\b0?1\/2025\b/,
		title: L(
			'Leitlinien 01/2025 zur Pseudonymisierung (Entwurf)',
			'Guidelines 01/2025 on pseudonymisation (draft)'
		),
		url: `${EDPB}/our-work-tools/documents/public-consultations/2025/guidelines-012025-pseudonymisation_en`,
		group: 'authority'
	},
	{
		law: 'EDPB',
		match: /\b0?2\/2026\b/,
		title: L(
			'Leitlinien 02/2026 zur Anonymisierung (Entwurf)',
			'Guidelines 02/2026 on anonymisation (draft)'
		),
		url: `${EDPB}/public-consultations/guidelines-022026-on-anonymisation_en`,
		group: 'authority'
	},
	{
		law: 'EDPB',
		match: /22\/2024/,
		title: L(
			'Stellungnahme 22/2024 zu Auftragsverarbeitern und Unterauftragsverarbeitern',
			'Opinion 22/2024 on processors and sub-processors'
		),
		url: `${EDPB}/system/files/2024-10/edpb_opinion_202422_relianceonprocessors-sub-processors_en.pdf`,
		group: 'authority'
	},
	{
		law: 'EDPB',
		match: /28\/2024/,
		title: L('Stellungnahme 28/2024 zu KI-Modellen', 'Opinion 28/2024 on AI models'),
		url: `${EDPB}/system/files/2025-05/edpb_opinion_202428_ai-models_de.pdf`,
		group: 'authority'
	},
	{
		law: 'EDPB',
		match: /DSFA-Vorlage/,
		title: L(
			'Vorlage für die Datenschutz-Folgenabschätzung (2026)',
			'Template for the data protection impact assessment (2026)'
		),
		url: `${EDPB}/news/news/2026/enhancing-compliance-and-consistency-edpb-adopts-dpia-template_de`,
		group: 'authority'
	},
	{
		law: 'WP29',
		match: /WP 248/,
		title: L(
			'Leitlinien zur Datenschutz-Folgenabschätzung (WP 248 rev. 01)',
			'Guidelines on data protection impact assessment (WP 248 rev. 01)'
		),
		url: 'https://ec.europa.eu/newsroom/article29/items/611236',
		group: 'authority'
	},
	{
		law: 'BfDI',
		match: /Verzeichnis nach Art\. 30/,
		title: L(
			'Verzeichnis der Verarbeitungstätigkeiten nach Art. 30 DSGVO (2023)',
			'Record of processing activities under Art. 30 GDPR (2023)'
		),
		url: 'https://www.bfdi.bund.de/SharedDocs/Downloads/DE/DokumenteBfDI/AccessForAll/2023/2023_Verzeichnis-Verarbeitungst%C3%A4tigkeiten.html',
		group: 'authority'
	},
	{
		law: 'BSI',
		match: /IT-Notfallkarte/,
		title: L('IT-Notfallkarte „Verhalten bei IT-Notfällen“', 'IT emergency card'),
		url: `${BSI}/DE/Themen/Unternehmen-und-Organisationen/Informationen-und-Empfehlungen/Empfehlungen-nach-Angriffszielen/Unternehmen-allgemein/IT-Notfallkarte/IT-Notfallkarte/it-notfallkarte_node.html`,
		group: 'bsi'
	},
	{
		law: 'BSI',
		title: L(
			'IT-Grundschutz-Kompendium, Edition 2023, mit allen Bausteinen',
			'IT-Grundschutz Compendium, 2023 edition, with every module'
		),
		url: `${BSI}/SharedDocs/Downloads/DE/BSI/Grundschutz/IT-GS-Kompendium/IT_Grundschutz_Kompendium_Edition2023.html`,
		group: 'bsi'
	},
	{
		law: 'EU-Kommission',
		match: /KI-generierter Inhalte/,
		title: L(
			'Verhaltenskodex zur Transparenz KI-generierter Inhalte (2026)',
			'Code of practice on transparency of AI-generated content (2026)'
		),
		url: 'https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content',
		group: 'eu'
	},
	{
		law: 'GRCh',
		title: L(
			'Charta der Grundrechte der Europäischen Union',
			'Charter of Fundamental Rights of the European Union'
		),
		url: 'https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:12012P/TXT',
		group: 'eu'
	},
	{
		law: 'EuGH',
		match: /C-311\/18/,
		title: L('EuGH, Urteil C-311/18 (Schrems II)', 'CJEU, judgment C-311/18 (Schrems II)'),
		url: 'https://curia.europa.eu/juris/liste.jsf?num=C-311/18&language=de',
		group: 'court'
	},
	{
		law: 'EuGH',
		match: /C-34\/21/,
		title: L('EuGH, Urteil C-34/21 (Beschäftigtendaten)', 'CJEU, judgment C-34/21 (employee data)'),
		url: 'https://curia.europa.eu/juris/liste.jsf?num=C-34/21&language=de',
		group: 'court'
	},
	{
		law: 'BVerwG',
		match: /6 C 2\.18/,
		title: L(
			'BVerwG, Urteil vom 27.03.2019, 6 C 2.18',
			'Federal Administrative Court, 27 March 2019, 6 C 2.18'
		),
		url: 'https://www.bverwg.de/de/270319U6C2.18.0',
		group: 'court'
	},
	{
		law: 'BVerfG',
		match: /1 BvR 209\/83/,
		title: L(
			'BVerfG, Volkszählungsurteil vom 15.12.1983',
			'Federal Constitutional Court, census judgment of 15 December 1983'
		),
		url: 'https://www.bverfg.de/e/rs19831215_1bvr020983.html',
		group: 'court'
	}
];

const GII = 'https://www.gesetze-im-internet.de';

/** the statutes as sources, each pointing to its table of contents */
export const STATUTE_SOURCES: Source[] = STATUTES.map((s) => ({
	law: s.law,
	title: s.title,
	url: `${GII}/${s.slug}/`,
	group: 'statute'
}));

/** where a citation can be read at its publisher, or null (in the Normen, sold, or unknown) */
export function sourceUrl(basis: LegalBasis): string | null {
	const statute = STATUTES.find((s) => s.law === basis.law);
	if (statute) {
		const section = /§§?\s*(\d+[a-z]?)/.exec(basis.ref);
		return section ? `${GII}/${statute.slug}/__${section[1]}.html` : `${GII}/${statute.slug}/`;
	}
	const document = DOCUMENTS.find(
		(d) => d.law === basis.law && (!d.match || d.match.test(basis.ref))
	);
	return document?.url ?? null;
}
