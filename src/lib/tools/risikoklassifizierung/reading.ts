/**
 * which questions of the risk classification a description can answer with
 * yes. Not asked: whether the Regulation does not apply at all, and the
 * exceptions of Art. 6(3), since both take a system out of its duties.
 */
import { descriptionReading, type DescribedPoint } from '../_shared/description-reading.js';

const EMOTION_RE = /emotion|gefühl|stimmung|laune|stress|wut|ärger|freude|mood|feeling|sentiment/i;
const BIOMETRIC_RE =
	/biometr|gesicht|fingerabdr|iris|stimm(?:e|profil|erkenn)|gangart|face|facial|fingerprint|voice/i;

export const POINTS: DescribedPoint[] = [
	{
		id: 's_ai',
		says: 'das System ist KI: es nutzt maschinelles Lernen oder ein Sprachmodell, wurde mit Daten trainiert oder leitet Ergebnisse selbst ab',
		mentions:
			/\bKI\b|\bAI\b|künstliche|artificial|lern|learn|modell?|train|\bGPT|neuronal|vorhersag|predict|generier|chatbot|copilot/i,
		excludes: /\b(?:keine?|nicht|ohne|not?|without)\b.{0,30}(?:\bKI\b|\bAI\b|lern|learn)/i
	},
	{
		id: 'p_crimerisk',
		says: 'das System sagt voraus, ob eine Person eine Straftat begehen wird',
		mentions: /straf(?:tat|täter|fällig|rechtlich)|krimin|verbrech|crim|offen[cs]e/i
	},
	{
		id: 'p_scraping',
		says: 'das System sammelt massenhaft Gesichtsbilder aus dem Internet oder von Kameras für eine Datenbank zur Gesichtserkennung',
		mentions: /gesicht|face|facial/i
	},
	{
		id: 'p_emotionwork',
		says: 'das System erkennt Gefühle oder Stimmungen von Beschäftigten, Schülern oder Studierenden',
		mentions: EMOTION_RE
	},
	{
		id: 'p_biocategorisation',
		says: 'das System schließt aus Gesicht, Stimme oder Körper auf Herkunft, Religion, politische Meinung oder sexuelle Ausrichtung',
		mentions: BIOMETRIC_RE
	},
	{
		id: 'h_annex1',
		says: 'das System ist ein Medizinprodukt, oder es steuert oder sichert eine Maschine, einen Aufzug, ein Fahrzeug, ein Flugzeug oder Spielzeug',
		mentions:
			/medizinprodukt|medical device|selbstfahrend|self-driving|(?=.*(?:maschine(?!ll)|aufzug|fahrzeug|flugzeug|spielzeug|roboter|machine(?! learning)|\blift|elevator|vehicle|aircraft|\btoy|robot))(?=.*(?:steuer|sicherheit|sichert|brems|not-?aus|stoppt|schützt|control|safety|brake|stops))/is
	},
	{
		id: 'h_biometrics',
		says: 'das System erkennt oder unterscheidet Personen aus der Ferne an Gesicht, Stimme oder Körper, oder es erkennt ihre Gefühle',
		mentions: new RegExp(`${BIOMETRIC_RE.source}|${EMOTION_RE.source}`, 'i')
	},
	{
		id: 'h_infrastructure',
		says: 'das System steuert oder sichert den Straßenverkehr oder die Versorgung mit Strom, Gas, Wasser oder Wärme',
		mentions:
			/verkehr|ampel|strom|\bgas|wasser|wärme|stadtwerk|kraftwerk|netzbetr|traffic|electricity|power grid|water|heating/i
	},
	{
		id: 'h_education',
		says: 'das System entscheidet über die Aufnahme an Schulen oder Hochschulen, bewertet Prüfungen oder Lernleistungen oder überwacht Prüfungen',
		mentions:
			/schul|hochschul|universität|prüfung|klausur|note|schüler|studier|lernerfolg|school|universit|exam|grade|student|pupil/i
	},
	{
		id: 'h_employment',
		says: 'das System wählt Bewerbungen aus oder bewertet sie, bewertet oder überwacht die Leistung von Beschäftigten, verteilt nach ihrem Verhalten Aufgaben oder wirkt an Beförderung oder Kündigung mit',
		mentions:
			/bewerb|lebensl[aä]uf|kandidat|einstell|beschäftigt|mitarbeit|personal|leistung|beförder|kündig|schicht|applicant|candidate|\bCVs?\b|recruit|employee|staff|hiring|shift/i
	},
	{
		id: 'h_services',
		says: 'das System prüft die Kreditwürdigkeit von Personen, ihren Anspruch auf Sozialleistungen, berechnet Risiko oder Preis einer Lebens- oder Krankenversicherung oder ordnet Notrufe',
		mentions:
			/kredit|bonität|zahlungsfähig|sozialleist|bürgergeld|wohngeld|beihilfe|versicherung|notruf|rettung|credit|loan|benefit|insurance|emergency/i
	},
	{
		id: 'h_lawenforcement',
		says: 'Polizei, Staatsanwaltschaft oder Zoll setzen das System ein, um zu ermitteln',
		mentions: /polizei|staatsanwalt|zoll|ermittl|strafverfolg|police|prosecut|law enforcement/i
	},
	{
		id: 'h_migration',
		says: 'das System hilft bei Asyl-, Visa- oder Aufenthaltsanträgen oder bei Grenzkontrollen',
		mentions: /asyl|visa|visum|aufenthalt|grenz|migra|asylum|border|immigra/i
	},
	{
		id: 'h_justice',
		says: 'das System hilft Gerichten bei Entscheidungen oder soll Wahlen beeinflussen',
		mentions: /gericht|richter|urteil|wahl(?:en|kampf)|wähler|court|judge|election|voter/i
	},
	{
		id: 'x_profiling',
		says: 'das System bewertet einzelne Personen automatisch, etwa ihre Eignung, Leistung, Zuverlässigkeit, Interessen oder ihr Verhalten',
		mentions:
			/bewert|einstuf|punkt|score|rang|reihenfolge|eignung|leistung|profil|zuverlässig|vorhersag|voraus|wahrscheinlich|schätz|verhalten|interess|\brat(?:e|es|ing)\b|rank|predict|estimat|likely|assess|performance|behaviou?r/i
	},
	{
		id: 't_interaction',
		says: 'Menschen schreiben oder sprechen direkt mit dem System, zum Beispiel mit einem Chatbot oder Sprachassistenten',
		mentions:
			/chat|sprach(?:assist|bot)|telefon|\bbot\b|antwortet|beantwortet|assistent|fragen|gespräch|voice|phone|assistant|answers|talk/i
	},
	{
		id: 't_synthetic',
		says: 'das System erzeugt Texte, Zusammenfassungen, Übersetzungen, Bilder, Videos oder Tonaufnahmen',
		mentions:
			/erzeug|erstell|schreib|generier|verfass|formulier|entw[iu]rf|zeichne|zusammenfass|fasst|übersetz|beantwortet|antwort|generat|creat|writ|draft|summar|compos|answer/i
	},
	{
		id: 't_deepfake',
		says: 'das System erzeugt täuschend echte Bilder, Videos oder Stimmen von Menschen, Orten oder Ereignissen, oder Texte, die die Öffentlichkeit über wichtige Themen informieren',
		mentions:
			/deepfake|video|scheinbar|täuschend|echt wirk|realist|stimme|geklont|avatar|nachricht|öffentlich|presse|clon|news|public|lifelike/i
	}
];

export const reading = descriptionReading('risk-classification-description', POINTS, {
	t_deepfake: ['t_synthetic'],
	p_emotionwork: ['h_biometrics', 't_emotion'],
	p_biocategorisation: ['h_biometrics', 't_emotion']
});
