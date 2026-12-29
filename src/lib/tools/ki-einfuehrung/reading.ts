/** what the documents of an AI provider can settle in the checklist for a new AI tool */
import type { ClaimPoint } from '../_shared/claims.js';
import { vendorReading } from '../_shared/vendor-reading.js';

/** a place that needs a basis for the transfer, which the sentence about the place does not give */
const OUTSIDE_EEA_RE =
	/\bUSA?\b|\bU\.S\.|\bus-(?:east|west)|united states|vereinigte[nr]? staaten|ameri[ck]a|virginia|oregon|[ck]aliforni|ohio|colorado|texas|[ck]anada|indien|india|china|japan|toky?io|singap|austral|sydney|bra[sz]il|\bUK\b|united kingdom|großbritannien|london|israel|korea|seoul|hong ?kong|türkei|turkey|weltweit|global|worldwide|drittl[aä]nd|third countr/i;

const UNTESTED_RE =
	/\bnicht\b.{0,60}(?:geprüft|getestet|untersucht|bewertet)|\bkeine? (?:prüfung|test|untersuchung|bewertung)|\b(?:not|never|no)\b.{0,30}(?:test|evaluat|assess|audit|check)/i;

export const POINTS: ClaimPoint[] = [
	{
		id: 'v_training',
		met: [
			{
				says: 'Eingaben oder Inhalte der Kunden werden nicht zum Training der Modelle genutzt, oder nur mit deren Zustimmung',
				mentions:
					/(?=.*(?:train|lern|verbesser|weiterentwick|improve))(?=.*(?:nicht|kein|nie\b|niemals|ohne|nur|zustimm|einwillig|\bnot\b|never|\bno\b|without|only|consent|opt.?in|n't))/is
			}
		],
		unmet: {
			says: 'Eingaben oder Inhalte der Kunden werden zum Training oder zur Verbesserung der Modelle oder Dienste genutzt, auch wenn man widersprechen kann',
			mentions: /train|lern|verbesser|entwick|improve|develop/i,
			excludes:
				/\b(?:nicht|kein\p{L}*|nie|niemals|not|never)\b(?!.*\b(?:widersprech|widerspruch|deaktivier|opt.?out|es sei denn|unless))|zustimm|einwillig|consent|opt.?in/iu
		}
	},
	{
		id: 'v_standort',
		met: [
			{
				says: 'in welchem Land, welcher Stadt oder welcher Region die Daten gespeichert oder verarbeitet werden',
				excludes: OUTSIDE_EEA_RE
			}
		]
	},
	{
		id: 'v_anleitung',
		met: [
			{
				says: 'es gibt eine Betriebsanleitung, ein Handbuch oder eine Dokumentation für Nutzende oder Administratoren',
				mentions:
					/anleitung|handbuch|dokumentation|leitfaden|manual|documentation|guide|instructions/i
			}
		]
	},
	{
		id: 'd_zweck',
		met: [
			{
				says: 'wofür das System bestimmt ist'
			},
			{
				says: 'wofür das System nicht benutzt werden soll oder wo seine Grenzen liegen',
				mentions:
					/nicht|kein|grenze|nur\b|\bnot\b|\bno\b|limit|only|must|never|außerhalb|ausgeschlossen|out of scope/i
			}
		]
	},
	{
		id: 'd_trainingsdaten',
		met: [
			{
				says: 'woher die Daten stammen, mit denen das Modell trainiert wurde',
				mentions: /train|tuned|lern/i,
				excludes: /geschäftsgeheimnis|trade secret|\b(?:nicht|nie|niemals|not|never)\b/i
			}
		],
		unmet: {
			says: 'die Herkunft der Trainingsdaten wird nicht offengelegt',
			mentions:
				/geschäftsgeheimnis|nicht (?:offen|bekannt|veröffentlicht|genannt)|not disclose|trade secret|confidential|(?:do|can|will) not (?:share|publish)/i
		}
	},
	{
		id: 'd_tests',
		met: [
			{
				says: 'Ergebnisse von Tests oder Messungen, zum Beispiel eine Trefferquote oder Genauigkeit',
				mentions: /\d|benchmark|ergebnis|result/i
			}
		]
	},
	{
		id: 'd_fairness',
		met: [
			{
				says: 'das System wurde auf Verzerrungen, Benachteiligung oder Fairness geprüft',
				mentions: /fair|verzerr|bias|diskriminier|benachteilig|discriminat/i,
				excludes: UNTESTED_RE
			}
		],
		unmet: {
			says: 'das System wurde nicht auf Verzerrungen oder Fairness geprüft',
			mentions: UNTESTED_RE
		}
	},
	{
		id: 'd_robustheit',
		met: [
			{
				says: 'welche Fehler das System macht, zum Beispiel falsche oder erfundene Antworten'
			}
		]
	},
	{
		id: 'd_versionen',
		met: [
			{
				says: 'Änderungen am System oder neue Versionen werden vorher angekündigt',
				mentions:
					/kündig|voraus|vorher|teil(?:t|en) .*\bmit\b|advance|informier|mitgeteilt|mitteil|benachrichtig|announce|notif|notice|inform/i,
				excludes:
					/ohne (?:vorherige )?(?:ankündigung|mitteilung)|jederzeit|without (?:prior )?notice/i
			}
		],
		unmet: {
			says: 'das System oder das Modell kann ohne Ankündigung geändert werden',
			mentions:
				/ohne (?:vorherige |vorige )?(?:ankündigung|mitteilung|information|hinweis)|jederzeit|without (?:prior |any )?(?:notice|notification)|at any time/i
		}
	},
	{
		id: 'd_ueberwachung',
		met: [
			{
				says: 'was Kunden im laufenden Betrieb beobachten, kontrollieren oder melden sollen',
				mentions: /überwach|beobacht|kontroll|prüf|stichprob|meld|monitor|review|check|report/i
			}
		]
	}
];

export const reading = vendorReading('ai-vendor-documents', POINTS);
