/** what the documents of a software provider can settle in the checklist for new software */
import type { ClaimPoint } from '../_shared/claims.js';
import { vendorReading } from '../_shared/vendor-reading.js';

const ENCRYPTED_RE = /verschlüssel|encrypt|\bTLS\b|\bSSL\b|https|\bAES\b/i;

export const POINTS: ClaimPoint[] = [
	{
		id: 'd_rechte',
		met: [
			{
				says: 'Kunden können die Daten einer Person abrufen oder exportieren',
				mentions: /export|abruf|auskunft|herunterlad|download|access|portab/i
			},
			{
				says: 'Kunden können die Daten einer Person berichtigen oder löschen',
				mentions: /lösch|berichtig|korrig|änder|delet|eras|correct|rectif/i
			}
		],
		unmet: {
			says: 'einzelne Daten lassen sich nicht löschen, berichtigen oder exportieren',
			mentions:
				/(?=.*(?:lösch|berichtig|export|delet|eras|correct))(?=.*(?:nicht möglich|können nicht|kann nicht|keine? |cannot|not possible|unable))/is
		}
	},
	{
		id: 's_verschluesselung',
		met: [
			{
				says: 'die Daten werden bei der Übertragung verschlüsselt',
				mentions: ENCRYPTED_RE,
				excludes: /unverschlüsselt|unencrypted|not encrypted/i
			},
			{
				says: 'die gespeicherten Daten werden verschlüsselt',
				mentions:
					/(?=.*(?:verschlüssel|encrypt|\bAES\b))(?=.*(?:gespeichert|speicher|server|ruhe|datenbank|festplatte|datenträger|backup|sicherung|stored|storage|at rest|database|disk))/is,
				excludes: /unverschlüsselt|unencrypted|not encrypted/i
			}
		],
		unmet: {
			says: 'Daten werden unverschlüsselt gespeichert oder übertragen',
			mentions: /unverschlüsselt|nicht verschlüsselt|unencrypted|not encrypted/i
		}
	},
	{
		id: 's_protokoll',
		met: [
			{
				says: 'Zugriffe oder Änderungen werden protokolliert',
				mentions:
					/protokoll|\blog|audit.?(?:trail|log)|aufgezeichnet|festgehalten|zeitstempel|timestamp|nachvollzieh|record(?:ed|s)\b/i,
				excludes: /\b(?:nicht|kein\p{L}*|not|no)\b/iu
			}
		],
		unmet: {
			says: 'Zugriffe oder Änderungen werden nicht protokolliert',
			mentions: /(?=.*(?:protokoll|\blog))(?=.*\b(?:nicht|kein\p{L}*|not|no)\b)/isu
		}
	},
	{
		id: 's_sicherung',
		met: [
			{
				says: 'der Anbieter sichert die Daten regelmäßig',
				mentions: /back(?:ing)?[- ]?up|sicherung|gesichert|sichern|snapshot/i,
				excludes:
					/\b(?:kunde|nutzer|customer|user)\p{L}* (?:ist|sind|is|are) (?:selbst )?(?:verantwortlich|responsible)/iu
			}
		],
		unmet: {
			says: 'der Kunde muss seine Daten selbst sichern',
			mentions:
				/(?=.*(?:back(?:ing)?[- ]?up|sicher))(?=.*(?:selbst|kunde|nutzer|own|customer|user|responsib))/is
		}
	},
	{
		id: 's_ausstieg',
		met: [
			{
				says: 'nach Vertragsende können Kunden ihre Daten exportieren oder erhalten sie zurück',
				mentions: /export|herausg|rückgabe|zurück|herunterlad|download|return|retriev/i
			},
			{
				says: 'nach Vertragsende löscht der Anbieter die Daten',
				mentions: /lösch|gelöscht|vernichte|delet|eras|destr/i
			}
		]
	},
	{
		id: 't_grundlage',
		met: [
			{
				says: 'auf welcher Grundlage Daten in ein Land außerhalb der EU übermittelt werden: Standardvertragsklauseln, Angemessenheitsbeschluss oder Data Privacy Framework',
				mentions:
					/standardvertragsklausel|standarddatenschutzklausel|\bSCCs?\b|standard contractual clause|angemessenheitsbeschluss|adequacy|privacy framework|\bDPF\b|binding corporate|46/i
			}
		]
	},
	{
		id: 't_unterauftrag',
		met: [
			{
				says: 'welche Unterauftragnehmer eingesetzt werden, mit Namen und Land',
				mentions:
					/\b(?:gmbh|ag|inc|ltd|llc|limited|corp|s\.?a\.?r\.?l|b\.?v|se|oy|ab|web services|aws|azure|microsoft|google|cloudflare|hetzner|ionos|twilio|stripe|zendesk|salesforce)\b/i
			}
		]
	}
];

export const reading = vendorReading('software-vendor-documents', POINTS);
