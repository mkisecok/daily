/**
 * PROTOTYPE: the looks to compare, switched on once with `?stil=neu` (the
 * coloured header cards, `?karte=1|2|3` for their style) or `?stil=offen`
 * (no boxes) and kept for the browser tab. Not for merging as it is.
 */
export const stil = $state({ neu: false, offen: false, karte: '' });

export function initStil() {
	let mode = '';
	try {
		const query = new URLSearchParams(location.search);
		const asked = query.get('stil');
		if (asked !== null) sessionStorage.setItem('daily.stil', asked);
		mode = asked ?? sessionStorage.getItem('daily.stil') ?? '';
		const card = query.get('karte');
		if (card !== null) sessionStorage.setItem('daily.karte', card);
		stil.karte = card ?? sessionStorage.getItem('daily.karte') ?? '';
	} catch {
		mode = '';
	}
	stil.offen = mode === 'offen';
	// every prototype page head shows in both modes; the open one restyles it
	stil.neu = mode === 'neu' || stil.offen;
	document.documentElement.dataset.stil = mode === 'neu' || stil.offen ? mode : '';
}
