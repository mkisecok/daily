/**
 * which questions of the DPIA screening a description can answer with yes:
 * the topics that open the must-list and the criteria of WP 248. The cases of
 * Art. 35(3) and of the list itself hang on how large and how serious a
 * processing is, which stays with the user.
 */
import { descriptionReading, type DescribedPoint } from '../_shared/description-reading.js';

const RATING_RE =
	/bewert|auswert|einstuf|punkt|score|scoring|rang|bonität|profil|prognos|vorhersag|sagt .*voraus|wahrscheinlich|zuverlässig|kategori|segment|\brat(?:e|es|ing)\b|rank|predict|estimat|likely|assess/i;

export const POINTS: DescribedPoint[] = [
	{
		id: 'dsk_sensibel',
		says: 'es werden Daten über Gesundheit, Religion, Herkunft, politische Meinung, Gewerkschaft, Sexualleben, Straftaten, biometrische oder genetische Daten verarbeitet, oder Daten unter einem Berufsgeheimnis',
		signs:
			/fingerabdr|gesichtserkennung|biometrisch|krankmeldung|diagnosen|schwerbehind|face recognition|facial recognition|fingerprint|biometric/i,
		mentions:
			/gesund|krank|diagnos|puls|blut|vital|medikament|behinder|medizin|patient|relig|konfession|gewerkschaft|politisch|ethni|herkunft|sexu|straf|biometr|fingerabdr|gesicht|genet|\bDNA\b|schweigepflicht|berufsgeheim|mandant|health|heart|pulse|sick|medical|disab|union|criminal|fingerprint|face|genetic/i
	},
	{
		id: 'dsk_ort',
		says: 'es wird erfasst, wo sich Menschen oder ihre Fahrzeuge befinden oder wie sie sich bewegen',
		mentions:
			/\bGPS\b|ort(?:ung|et)|standort|aufenthalt|position|beweg|laufweg|kamera|video|route|wlan|bluetooth|track|location|camera|movement/i
	},
	{
		id: 'dsk_bewertung',
		says: 'Menschen werden bewertet, es entstehen Profile über sie, oder Daten über sie aus mehreren Quellen werden zusammengeführt',
		mentions: new RegExp(
			`${RATING_RE.source}|zusammenf|zusammeng|führ(?:t|en) .*\\bzusammen|gleich(?:t|en) .*\\bab\\b|abgleich|abgeglichen|verknüpf|kombin|combin|merge|match`,
			'i'
		)
	},
	{
		id: 'c1',
		says: 'einzelne Personen werden bewertet, eingestuft oder ihr Verhalten wird vorhergesagt',
		mentions: RATING_RE
	},
	{
		id: 'c2',
		says: 'das System entscheidet selbst, ohne dass ein Mensch die Entscheidung trifft',
		mentions:
			/automati|ohne (?:dass|zutun|mensch)|selbst(?:st|ä)|von allein|without (?:a |any )?human/i,
		excludes: /\bnicht (?:automati|selbst)|not automat/i
	},
	{
		id: 'c3',
		says: 'Menschen werden laufend beobachtet, überwacht oder kontrolliert',
		signs:
			/videoüberwachung|(?:sieht|sehen|zeigt|sees|shows)\b.*(?:ganzen tag|jederzeit|rund um die uhr|live\b|all day|at any time)/i,
		mentions:
			/überwach|beobacht|kontroll|aufzeichn|aufgezeichnet|aufnehm|kamera|video|ortung|protokoll|laufend|ständig|jederzeit|ganzen tag|puls|sensor|\bhört|monitor|listen|surveil|track|record|camera/i
	},
	{
		id: 'c4',
		says: 'es werden sensible oder sehr persönliche Daten verarbeitet: Gesundheit, Religion, Straftaten, Gehalt, Schulden, Standort, Nachrichten oder private Dokumente',
		mentions:
			/gesund|krank|diagnos|puls|blut|vital|medikament|behinder|medizin|patient|relig|konfession|gewerkschaft|straf|biometr|fingerabdr|gesicht|genet|gehalt|lohn|einkommen|konto|kredit|schulden|bonität|finan|standort|\bGPS\b|ortung|position|e-mails?|nachricht|chat|tagebuch|health|heart|pulse|sick|medical|salary|income|bank|credit|location|message/i
	},
	{
		id: 'c5',
		says: 'es sind sehr viele Personen betroffen oder sehr große Datenmengen',
		mentions:
			/\d{4,}|\d[.,\s]\d{3}|tausend|million|bundesweit|europaweit|flächendeckend|thousand|nationwide|large.scale/i
	},
	{
		id: 'c6',
		says: 'Daten aus verschiedenen Quellen oder Zwecken werden abgeglichen oder zusammengeführt',
		mentions:
			/zusammenf|zusammeng|führ(?:t|en) .*\bzusammen|gleich(?:t|en) .*\bab\b|abgleich|abgeglichen|verknüpf|kombin|angereichert|combin|merge|match|enrich|link/i
	},
	{
		id: 'c7',
		says: 'betroffen sind Beschäftigte, Bewerber, Kinder, Schüler, Patienten, ältere, pflegebedürftige oder geflüchtete Menschen',
		signs:
			/\b(?:unsere?r?n?|der|die|the|our) (?:\d+ )?(?:beschäftigten|mitarbeitenden|mitarbeiter(?:innen)?|angestellten|außendienstler|fahrer|bewerber(?:innen)?|auszubildenden|kinder|schüler(?:innen)?|patient(?:en|innen)|bewohner(?:innen)?|employees|staff|applicants|drivers|children|pupils|patients)\b/i,
		mentions:
			/beschäftigt|mitarbeit|angestellt|bewerb|kind|schüler|jugend|patient|senior|pflege|bewohner|geflüchtet|auszubild|fahrer|employee|staff|applicant|child|pupil|patient|elderly|refugee|driver/i
	},
	{
		id: 'c8',
		says: 'es wird neue Technik eingesetzt, zum Beispiel künstliche Intelligenz, Gesichtserkennung, Fingerabdruck oder vernetzte Sensoren',
		mentions:
			/\bKI\b|\bAI\b|künstlich|maschinell|lernend|sprachmodell|gesichtserk|fingerabdr|sensor|drohne|vernetzt|neuartig|wearable|artificial|machine learning|fac(?:e|ial) recogn|fingerprint|drone|\bIoT\b/i
	},
	{
		id: 'c9',
		says: 'vom Ergebnis hängt ab, ob eine Person einen Vertrag, eine Leistung oder Zugang bekommt',
		mentions:
			/ablehn|abgelehnt|verweiger|gewähr|vergabe|vergeben|vertrag|kredit|sperr|ausgeschlossen|(?:erhält|bekommt|bekommen|erhalten)\b.*(?:kein|nur|nicht)|nur wenn|reject|denied|refus|grant|contract|loan|only if/i
	}
];

export const reading = descriptionReading('dpia-screening-description', POINTS, {
	dsk_sensibel: ['c4'],
	dsk_ort: ['c4'],
	c1: ['dsk_bewertung'],
	c6: ['dsk_bewertung']
});
