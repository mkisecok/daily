import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

/**
 * Native Excel charts for a workbook written by write-excel-file, which
 * writes cells and images but no charts. The charts are DrawingML parts added
 * to the finished .xlsx (a zip): they read their numbers from cells of the
 * sheet, so they stay live when a value is changed in Excel, and carry the
 * values as a cache for viewers that do not recalculate.
 */

/** a cell range and the values it holds when the file is written */
export type Range<T> = { ref: string; values: T[] };

export type Series = {
	name: Range<string>;
	values: Range<number | null>;
	/** hex colour without `#` */
	color: string;
	dash?: 'dash' | 'sysDot';
	markers?: boolean;
};

/** where a chart sits: the top-left and bottom-right cell, counted from 0 */
export type Anchor = { from: [col: number, row: number]; to: [col: number, row: number] };

export type Chart =
	| { kind: 'radar'; title: string; categories: Range<string>; series: Series[]; anchor: Anchor }
	| {
			kind: 'doughnut';
			title: string;
			categories: Range<string>;
			values: Range<number>;
			name: Range<string>;
			/** one hex colour per category */
			colors: string[];
			anchor: Anchor;
	  };

const C = 'http://schemas.openxmlformats.org/drawingml/2006/chart';
const A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const INK = '3D3A35';
const RULE = 'EAE4D8';

const esc = (value: string) =>
	value.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const solid = (color: string) => `<a:solidFill><a:srgbClr val="${color}"/></a:solidFill>`;

function strRef({ ref, values }: Range<string>) {
	const points = values.map((v, i) => `<c:pt idx="${i}"><c:v>${esc(v)}</c:v></c:pt>`).join('');
	return `<c:strRef><c:f>${esc(ref)}</c:f><c:strCache><c:ptCount val="${values.length}"/>${points}</c:strCache></c:strRef>`;
}

function numRef({ ref, values }: Range<number | null>, format: string) {
	const points = values
		.map((v, i) => (v === null ? '' : `<c:pt idx="${i}"><c:v>${v}</c:v></c:pt>`))
		.join('');
	return `<c:numRef><c:f>${esc(ref)}</c:f><c:numCache><c:formatCode>${format}</c:formatCode><c:ptCount val="${values.length}"/>${points}</c:numCache></c:numRef>`;
}

const title = (text: string) =>
	`<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1200" b="1"/></a:pPr><a:r><a:rPr lang="de-DE" sz="1200" b="1">${solid(INK)}</a:rPr><a:t>${esc(text)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/>`;

const frame = (chart: string) =>
	`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><c:chartSpace xmlns:c="${C}" xmlns:a="${A}" xmlns:r="${R}"><c:roundedCorners val="0"/><c:chart>${chart}<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="900">${solid(INK)}<a:latin typeface="Calibri"/></a:defRPr></a:pPr><a:endParaRPr lang="de-DE"/></a:p></c:txPr></c:chartSpace>`;

const legend = '<c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>';

function radar(chart: Extract<Chart, { kind: 'radar' }>) {
	const series = chart.series
		.map((s, i) => {
			const line = `<a:ln w="${s.markers ? 28575 : 19050}" cap="rnd">${solid(s.color)}${s.dash ? `<a:prstDash val="${s.dash}"/>` : ''}<a:round/></a:ln>`;
			const marker = s.markers
				? `<c:marker><c:symbol val="circle"/><c:size val="6"/><c:spPr>${solid(s.color)}<a:ln w="9525">${solid('FFFFFF')}</a:ln></c:spPr></c:marker>`
				: '<c:marker><c:symbol val="none"/></c:marker>';
			return `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx>${strRef(s.name)}</c:tx><c:spPr>${line}</c:spPr>${marker}<c:cat>${strRef(chart.categories)}</c:cat><c:val>${numRef(s.values, '0%')}</c:val></c:ser>`;
		})
		.join('');
	const grid = `<c:majorGridlines><c:spPr><a:ln w="9525">${solid(RULE)}</a:ln></c:spPr></c:majorGridlines>`;
	return frame(
		`${title(chart.title)}<c:plotArea><c:layout/><c:radarChart><c:radarStyle val="marker"/><c:varyColors val="0"/>${series}<c:axId val="5101"/><c:axId val="5102"/></c:radarChart>` +
			`<c:catAx><c:axId val="5101"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/>${grid}<c:numFmt formatCode="General" sourceLinked="1"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln w="9525">${solid(RULE)}</a:ln></c:spPr><c:crossAx val="5102"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/></c:catAx>` +
			`<c:valAx><c:axId val="5102"/><c:scaling><c:orientation val="minMax"/><c:max val="1"/><c:min val="0"/></c:scaling><c:delete val="0"/><c:axPos val="l"/>${grid}<c:numFmt formatCode="0%" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr><c:crossAx val="5101"/><c:crosses val="autoZero"/><c:crossBetween val="between"/><c:majorUnit val="0.25"/></c:valAx>` +
			`</c:plotArea>${legend}`
	);
}

function doughnut(chart: Extract<Chart, { kind: 'doughnut' }>) {
	const points = chart.colors
		.map(
			(color, i) =>
				`<c:dPt><c:idx val="${i}"/><c:bubble3D val="0"/><c:spPr>${solid(color)}<a:ln w="19050">${solid('FFFFFF')}</a:ln></c:spPr></c:dPt>`
		)
		.join('');
	const labels =
		'<c:dLbls><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="900" b="1"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:defRPr></a:pPr><a:endParaRPr lang="de-DE"/></a:p></c:txPr><c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/><c:showLeaderLines val="0"/></c:dLbls>';
	return frame(
		`${title(chart.title)}<c:plotArea><c:layout/><c:doughnutChart><c:varyColors val="1"/><c:ser><c:idx val="0"/><c:order val="0"/><c:tx>${strRef(chart.name)}</c:tx>${points}${labels}<c:cat>${strRef(chart.categories)}</c:cat><c:val>${numRef(chart.values, 'General')}</c:val></c:ser><c:firstSliceAng val="0"/><c:holeSize val="58"/></c:doughnutChart></c:plotArea>${legend}`
	);
}

function anchor({ from, to }: Anchor, index: number) {
	const cell = (tag: string, [col, row]: [number, number]) =>
		`<xdr:${tag}><xdr:col>${col}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:${tag}>`;
	return `<xdr:twoCellAnchor editAs="oneCell">${cell('from', from)}${cell('to', to)}<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${index + 2}" name="Chart ${index + 1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${C}"><c:chart xmlns:c="${C}" xmlns:r="${R}" r:id="rIdChart${index + 1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`;
}

const RELS = 'http://schemas.openxmlformats.org/package/2006/relationships';
const rel = (id: string, type: string, target: string) =>
	`<Relationship Id="${id}" Type="${R}/${type}" Target="${target}"/>`;

/** adds the charts to the sheet at `sheet` (1-based, in the order written) of an .xlsx */
export function addCharts(xlsx: Uint8Array, sheet: number, charts: Chart[]): Uint8Array {
	if (charts.length === 0) return xlsx;
	const files = unzipSync(xlsx);
	const sheetPath = `xl/worksheets/sheet${sheet}.xml`;
	const relsPath = `xl/worksheets/_rels/sheet${sheet}.xml.rels`;
	const drawing = `drawing${sheet}`;
	const sheetXml = files[sheetPath];
	if (!sheetXml) throw new Error(`no ${sheetPath} in the workbook`);

	charts.forEach((chart, index) => {
		const xml = chart.kind === 'radar' ? radar(chart) : doughnut(chart);
		files[`xl/charts/chart${sheet}_${index + 1}.xml`] = strToU8(xml);
	});
	files[`xl/drawings/${drawing}.xml`] = strToU8(
		`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="${A}">${charts.map((chart, i) => anchor(chart.anchor, i)).join('')}</xdr:wsDr>`
	);
	files[`xl/drawings/_rels/${drawing}.xml.rels`] = strToU8(
		`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${RELS}">${charts
			.map((_, i) => rel(`rIdChart${i + 1}`, 'chart', `../charts/chart${sheet}_${i + 1}.xml`))
			.join('')}</Relationships>`
	);

	// the sheet points at its drawing; the element goes before any extension list
	const link = rel('rIdDrawing', 'drawing', `../drawings/${drawing}.xml`);
	const rels = files[relsPath]
		? strFromU8(files[relsPath])
		: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${RELS}"></Relationships>`;
	files[relsPath] = strToU8(rels.replace('</Relationships>', `${link}</Relationships>`));
	let worksheet = strFromU8(sheetXml);
	const before = ['<legacyDrawing', '<tableParts', '<extLst', '</worksheet>']
		.map((tag) => worksheet.indexOf(tag))
		.filter((at) => at >= 0);
	const at = Math.min(...before);
	worksheet = `${worksheet.slice(0, at)}<drawing r:id="rIdDrawing"/>${worksheet.slice(at)}`;
	if (!worksheet.includes(`xmlns:r="${R}"`))
		worksheet = worksheet.replace('<worksheet ', `<worksheet xmlns:r="${R}" `);
	files[sheetPath] = strToU8(worksheet);

	const types = strFromU8(files['[Content_Types].xml']!);
	const overrides =
		`<Override PartName="/xl/drawings/${drawing}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>` +
		charts
			.map(
				(_, i) =>
					`<Override PartName="/xl/charts/chart${sheet}_${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`
			)
			.join('');
	files['[Content_Types].xml'] = strToU8(types.replace('</Types>', `${overrides}</Types>`));

	return zipSync(files, { level: 6 });
}
