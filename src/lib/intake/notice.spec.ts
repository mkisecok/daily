import { describe, expect, it } from 'vitest';
import { reportNotice } from './notice.js';

const base = {
	organisationId: 'org-1',
	organisationName: 'Bäckerei Krume GmbH',
	label: 'Intranet',
	recordId: 'rec-1',
	origin: 'https://dai-ly.de/',
	locale: 'de'
};

describe('the email that a report came in', () => {
	it('names client, kind and the 72 hours of a breach, and opens the entry in that client', () => {
		const notice = reportNotice({ ...base, kind: 'panne' });
		expect(notice.subject).toBe('Daily: neue Meldung – Datenpanne (Bäckerei Krume GmbH)');
		expect(notice.text).toContain('72 Stunden');
		expect(notice.text).toContain(
			'Öffnen: https://dai-ly.de/mandanten?zu=org-1&ziel=%2Fwerkzeuge%2Fdatenpanne%2Feintraege%3Feintrag%3Drec-1'
		);
	});

	it('names the month of a request, and no deadline for a question', () => {
		expect(reportNotice({ ...base, kind: 'anfrage' }).text).toContain('einem Monat');
		const question = reportNotice({ ...base, kind: 'frage', locale: 'en' });
		expect(question.subject).toBe(
			'Daily: new report – question for data protection (Bäckerei Krume GmbH)'
		);
		expect(question.text).not.toContain('GDPR');
		expect(question.text).toContain(
			'https://dai-ly.de/en/mandanten?zu=org-1&ziel=%2Fen%2Fwerkzeuge%2Fvorgang'
		);
	});
});
