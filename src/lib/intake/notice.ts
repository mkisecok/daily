import { TOOL, type IntakeKind } from './report.js';

const T = {
	de: {
		kind: {
			panne: 'Datenpanne',
			anfrage: 'Anfrage einer betroffenen Person',
			frage: 'Frage an den Datenschutz'
		},
		subject: (kind: string, org: string) => `Daily: neue Meldung – ${kind} (${org})`,
		body: (kind: string, org: string, label: string) =>
			`Über den Meldelink „${label}“ ist für ${org} eine neue Meldung eingegangen: ${kind}.`,
		breach:
			'Die Frist von 72 Stunden für die Meldung an die Aufsichtsbehörde (Art. 33 DSGVO) läuft ab dem Zeitpunkt, zu dem der Verantwortliche Kenntnis hat. Prüfen Sie die Meldung bitte bald.',
		request:
			'Die Frist von einem Monat für die Antwort (Art. 12 Abs. 3 DSGVO) läuft ab Eingang der Anfrage.',
		open: 'Öffnen',
		privacy: 'Die E-Mail nennt bewusst keine Inhalte der Meldung.'
	},
	en: {
		kind: {
			panne: 'data breach',
			anfrage: 'request of a data subject',
			frage: 'question for data protection'
		},
		subject: (kind: string, org: string) => `Daily: new report – ${kind} (${org})`,
		body: (kind: string, org: string, label: string) =>
			`A new report came in for ${org} through the link “${label}”: ${kind}.`,
		breach:
			'The 72 hours for notifying the supervisory authority (Art. 33 GDPR) run from the moment the controller became aware. Please look at the report soon.',
		request: 'The one month for the answer (Art. 12(3) GDPR) runs from receipt of the request.',
		open: 'Open',
		privacy: 'This email deliberately names nothing of the report itself.'
	}
};

/**
 * the email to the officer that a report came in: which client, which
 * kind, the deadline it starts, and a link that switches to the client and
 * opens the entry. Nothing of the report's content goes into the email.
 */
export function reportNotice({
	kind,
	organisationId,
	organisationName,
	label,
	recordId,
	origin,
	locale
}: {
	kind: IntakeKind;
	organisationId: string;
	organisationName: string;
	label: string;
	recordId: string;
	origin: string;
	locale: string;
}): { subject: string; text: string } {
	const t = locale === 'en' ? T.en : T.de;
	const prefix = locale === 'en' ? '/en' : '';
	const entry = `/werkzeuge/${TOOL[kind]}/eintraege?eintrag=${recordId}`;
	const link = `${origin.replace(/\/$/, '')}${prefix}/mandanten?zu=${organisationId}&ziel=${encodeURIComponent(prefix + entry)}`;
	const deadline = kind === 'panne' ? t.breach : kind === 'anfrage' ? t.request : null;
	return {
		subject: t.subject(t.kind[kind], organisationName),
		text: [
			t.body(t.kind[kind], organisationName, label),
			...(deadline ? ['', deadline] : []),
			'',
			`${t.open}: ${link}`,
			'',
			'-- ',
			t.privacy
		].join('\n')
	};
}
