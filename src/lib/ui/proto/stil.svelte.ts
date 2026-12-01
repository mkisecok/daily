/**
 * PROTOTYPE: the bolder look, switched on with `?stil=neu` once and kept
 * for the browser tab while comparing designs. Not for merging as it is.
 */
export const stil = $state({ neu: false });

export function initStil() {
	try {
		const asked = new URLSearchParams(location.search).get('stil');
		if (asked !== null) sessionStorage.setItem('daily.stil', asked);
		stil.neu = (asked ?? sessionStorage.getItem('daily.stil')) === 'neu';
	} catch {
		stil.neu = false;
	}
	document.documentElement.dataset.stil = stil.neu ? 'neu' : '';
}
