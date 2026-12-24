<!--
	@component
	The SDM cube of a TOM catalogue entry: key figures, then the cube itself in 3D,
	operations (or phases) × levels × goals of SDM V3.1, D2.6, each block
	coloured by its status; a slice pulls out beside it. The x axis switches
	between the four phases and the nine groups of operations. Below, the
	cube unfolded into its views a, b and c, which also carries the values in
	print; a click on one of its cells opens the cell behind it in the cube.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { localized } from '#lib/i18n/links.js';
	import { m } from '#lib/paraglide/messages.js';
	import Icon from '#lib/ui/Icon.svelte';
	import { isSavable, saveFields, type ShownRecord } from '../../records/save-fields.js';
	import Figures from '../_shared/Figures.svelte';
	import { text } from '../i18n.js';
	import {
		buildCube,
		cells,
		defaultAxis,
		EBENEN,
		VORGAENGE,
		ZIELE,
		usesCube,
		worst,
		type Axis,
		type CellStatus,
		type Mode,
		type Pos
	} from './cube.js';
	import { cellTopic, cellTopicId } from './advice.js';
	import Cube3D from './Cube3D.svelte';
	import { priorities, progress } from './focus.js';

	let {
		record,
		ai = false
	}: {
		record: ShownRecord;
		/** the organisation switched AI on, for recommendations against a weak cell */
		ai?: boolean;
	} = $props();

	const uid = $props.id();
	let chosenAxis = $state<Axis | null>(null);
	const axis = $derived(chosenAxis ?? defaultAxis(record));
	const cube = $derived(buildCube(record, axis));

	const STATUS: Record<CellStatus, () => string> = {
		umgesetzt: m.sdm_cube_status_umgesetzt,
		teilweise: m.sdm_cube_status_teilweise,
		luecke: m.sdm_cube_status_luecke,
		offen: m.sdm_cube_status_offen,
		entfaellt: m.sdm_cube_status_entfaellt
	};
	const ORDER: CellStatus[] = ['umgesetzt', 'teilweise', 'luecke', 'offen', 'entfaellt'];

	/** the cube cell by cell, [goal][level][column], to find where a face cell comes from */
	const grid = $derived(cells(record, axis));
	const at = (p: Pos) => grid[p.z]![p.y]![p.x]!;
	/** of the cells behind a face cell, the one that gives it its status: the worst, the first of equals */
	const behind = (list: Pos[]) => {
		const status = worst(list.map(at));
		return list.find((p) => at(p) === status) ?? list[0]!;
	};
	const range = (n: number) => Array.from({ length: n }, (_, i) => i);

	let cube3d = $state<Cube3D>();
	/** a face cell opens in the cube: the cell behind it, in the slice that holds the face's row */
	const open = (p: Pos, as: Mode) => void cube3d?.show(p, as);
	const fromA = (z: number, x: number) =>
		open(behind(range(EBENEN.length).map((y) => ({ x, y, z }))), 'goal');
	const fromB = (z: number, y: number) =>
		open(behind(range(cube.columns.length).map((x) => ({ x, y, z }))), 'goal');
	const fromC = (y: number, x: number) =>
		open(behind(range(ZIELE.length).map((z) => ({ x, y, z }))), 'column');

	/** a goal's weak level opens in the cube, at an operation it matters for */
	function openWeak(goal: string, level: string) {
		const z = ZIELE.findIndex(({ id }) => id === goal);
		const y = EBENEN.findIndex(({ id }) => id === level);
		open(behind(range(cube.columns.length).map((x) => ({ x, y, z }))), 'goal');
	}

	/** nothing is left to recommend once every typical measure of the goal is in place */
	const hasAdvice = (goal: string, level: string) =>
		cellTopic(record.data, cellTopicId(goal, level), 'de') !== null;

	const total = VORGAENGE.length * EBENEN.length * ZIELE.length;
	const relevant = $derived(total - cube.counts.entfaellt);

	/**
	 * rates from the cube: the change goes into the stored entry at the version
	 * shown, then the page loads it again. A saved, live entry only.
	 */
	const rate = $derived.by(() => {
		if (!isSavable(record)) return undefined;

		return async (change: Record<string, unknown>): Promise<string | null> => {
			const outcome = await saveFields(record, change);
			if (outcome === 'saved') return null;

			return outcome === 'conflict' ? m.sdm3d_conflict() : m.sdm3d_failed();
		};
	});

	/** what to fix first, the five most pressing; the rest only counted */
	const SHOWN = 5;
	const focus = $derived(priorities(record));
	const rated = $derived(progress(record));
	const goalTitle = (id: string) => text(ZIELE.find((z) => z.id === id)!.title);
	const levelOf = (id: string) => EBENEN.find((e) => e.id === id)!;
	const editHref = (field: string) =>
		record.id
			? resolve(
					localized(`/werkzeuge/tom-katalog/eintraege?eintrag=${record.id}&bearbeiten=${field}`)
				)
			: null;
</script>

{#if usesCube(record)}
	<section class="cube-dash" aria-label={m.sdm_cube_title()}>
		<div class="head">
			<h2><Icon name="box" size={18} />{m.sdm_cube_title()}</h2>
			<span class="source">{m.sdm_cube_source()}</span>
		</div>

		<Figures
			figures={[
				{
					icon: 'box',
					caption: m.sdm_cube_fig_relevant(),
					value: relevant,
					hint: m.sdm_cube_fig_relevant_of({ total })
				},
				{
					icon: 'alert-triangle',
					caption: m.sdm_cube_fig_gaps(),
					value: cube.counts.luecke,
					hint: m.sdm_cube_fig_cells(),
					tone: cube.counts.luecke > 0 ? 'bad' : 'good'
				},
				{
					icon: 'gauge',
					caption: m.sdm_cube_fig_partly(),
					value: cube.counts.teilweise,
					hint: m.sdm_cube_fig_cells(),
					tone: cube.counts.teilweise > 0 ? 'mid' : 'good'
				},
				{
					icon: 'list-details',
					caption: m.sdm_cube_fig_open(),
					value: cube.counts.offen,
					hint: m.sdm_cube_fig_cells()
				}
			]}
		/>

		<p class="progress">
			<span class="label">{m.sdm_progress_label()}</span>
			<span class="meter" aria-hidden="true"
				><span style:width="{(rated.rated / rated.total) * 100}%"></span></span
			>
			<span>{m.sdm_progress({ rated: rated.rated, total: rated.total })}</span>
		</p>

		<section class="card focus" aria-labelledby="{uid}-focus">
			<h3 id="{uid}-focus">{m.sdm_focus_title()}</h3>
			{#if focus.length === 0}
				<p class="none">{m.sdm_focus_none()}</p>
			{:else}
				<ol>
					{#each focus.slice(0, SHOWN) as item (item.goal)}
						{@const href = editHref(`${item.goal}_${item.levels[0]!.level}`)}
						<li>
							<div class="line">
								<strong>{goalTitle(item.goal)}</strong>
								{#each item.levels as weak (weak.level)}
									<span class="pill s-{weak.status}"
										>{m.sdm_cube_level({ n: levelOf(weak.level).n })} · {STATUS[
											weak.status
										]()}</span
									>
								{/each}
								<span class="links no-print">
									{#if hasAdvice(item.goal, item.levels[0]!.level)}
										<button
											type="button"
											class="link"
											onclick={() => openWeak(item.goal, item.levels[0]!.level)}
											><Icon name="sparkles" size={14} />{m.sdm_focus_advice()}</button
										>
									{/if}
									{#if href}<a class="edit" {href}>{m.sdm3d_edit()}</a>{/if}
								</span>
							</div>
							{#each item.why as why (why.de)}<p class="why">{text(why)}</p>{/each}
						</li>
					{/each}
				</ol>
				{#if focus.length > SHOWN}
					<p class="more">{m.sdm_focus_more({ count: focus.length - SHOWN })}</p>
				{/if}
			{/if}
		</section>

		<!-- on paper the unfolded cube carries it; one angle of it would say less -->
		<section class="card cube-card no-print">
			<div class="group no-print" role="group" aria-label={m.sdm_cube_axis()}>
				{#each [['phasen', m.sdm_cube_axis_phasen()], ['vorgaenge', m.sdm_cube_axis_vorgaenge()]] as const as [value, name] (value)}
					<button
						type="button"
						class="toggle"
						aria-pressed={axis === value}
						onclick={() => (chosenAxis = value)}>{name}</button
					>
				{/each}
			</div>
			<Cube3D bind:this={cube3d} {record} {axis} status={STATUS} onrate={rate} {ai} />
			<p class="legend">
				{#each ORDER as status (status)}
					<span class="s-{status}">{STATUS[status]()}</span>
				{/each}
			</p>
		</section>

		<!-- the three faces of the cube unfolded: a on top, c below it on the same columns, b beside a -->
		<section class="card unfold" aria-labelledby="{uid}-unfold">
			<div class="unfold-head">
				<h3 id="{uid}-unfold">{m.sdm_cube_unfold()}</h3>
				<span class="hint no-print">{m.sdm_cube_views_hint()}</span>
			</div>
			<div class="scroll">
				<!-- on paper the cells are what it prints, so its buttons stay -->
				<div
					class="faces"
					data-print-keep
					style:--cols={cube.columns.length}
					style:--col={axis === 'vorgaenge' ? '2.1rem' : '6rem'}
				>
					<span></span>
					<span class="face" style:grid-column="span {cube.columns.length}"
						><b>{m.sdm_cube_view_a()}</b> {m.sdm_cube_view_a_what()}</span
					>
					<span></span>
					<span class="face" style:grid-column="span 3"
						><b>{m.sdm_cube_view_b()}</b> {m.sdm_cube_view_b_what()}</span
					>

					<span></span>
					{#each cube.columns as column (column.id)}
						<span class="head" title={text(column.title)}>{column.code ?? text(column.title)}</span>
					{/each}
					<span></span>
					{#each EBENEN as ebene (ebene.id)}
						<span class="head" title={text(ebene.title)}>E{ebene.n}</span>
					{/each}

					{#each ZIELE as ziel, k (ziel.id)}
						<span class="row">{text(ziel.title)}</span>
						{#each cube.top[k] as status, i (i)}
							<button
								type="button"
								class="sq s-{status}"
								title="{text(ziel.title)} · {text(cube.columns[i]!.title)}: {STATUS[status]()}"
								aria-label="{m.sdm_cube_view_a()}, {text(ziel.title)}, {text(
									cube.columns[i]!.title
								)}: {STATUS[status]()}"
								onclick={() => fromA(k, i)}
							></button>
						{/each}
						<span></span>
						{#each cube.side[k] as status, j (j)}
							<button
								type="button"
								class="sq s-{status}"
								title="{text(ziel.title)} · {m.sdm_cube_level({ n: j + 1 })}: {STATUS[status]()}"
								aria-label="{m.sdm_cube_view_b()}, {text(ziel.title)}, {m.sdm_cube_level({
									n: j + 1
								})}: {STATUS[status]()}"
								onclick={() => fromB(k, j)}
							></button>
						{/each}
					{/each}

					<span></span>
					<span class="face" style:grid-column="span {cube.columns.length}"
						><b>{m.sdm_cube_view_c()}</b> {m.sdm_cube_view_c_what()}</span
					>
					<span style:grid-column="span 4"></span>
					{#each EBENEN as ebene, j (ebene.id)}
						<span class="row"
							>{m.sdm_cube_level({ n: ebene.n })} <small>{text(ebene.title)}</small></span
						>
						{#each cube.front[j] as status, i (i)}
							<button
								type="button"
								class="sq s-{status}"
								title="{text(cube.columns[i]!.title)} · {m.sdm_cube_level({
									n: ebene.n
								})}: {STATUS[status]()}"
								aria-label="{m.sdm_cube_view_c()}, {text(
									cube.columns[i]!.title
								)}, {m.sdm_cube_level({ n: ebene.n })}: {STATUS[status]()}"
								onclick={() => fromC(j, i)}
							></button>
						{/each}
						<span style:grid-column="span 4"></span>
					{/each}
				</div>
			</div>
		</section>
	</section>
{:else}
	<p class="cube-empty card no-print"><Icon name="box" size={16} />{m.sdm_cube_empty()}</p>
{/if}

<style>
	.cube-dash {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		margin-top: 1.5rem;
		print-color-adjust: exact;

		& h2 {
			display: flex;
			align-items: center;
			gap: 0.5rem;
			margin: 0;
			font-size: 17px;

			& :global(svg) {
				color: var(--primary);
			}
		}

		& h3 {
			margin: 0 0 0.6rem;
			font-size: 15px;
		}
	}

	.cube-empty {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		margin: 0;
		padding: 0.75rem 1rem;
		font-size: 14px;
		color: var(--ink2);
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.5rem;

		& .source {
			font-size: 12.5px;
			color: var(--ink3);
		}
	}

	/* status colours: the DSK bands for in place, partly and gap */
	.s-umgesetzt {
		--fill: var(--risk-low);
		--soft: var(--risk-low-soft);
		--ink-s: var(--risk-low-ink);
	}

	.s-teilweise {
		--fill: var(--risk-mid);
		--soft: var(--risk-mid-soft);
		--ink-s: var(--risk-mid-ink);
	}

	.s-luecke {
		--fill: var(--risk-high);
		--soft: var(--risk-high-soft);
		--ink-s: var(--risk-high-ink);
	}

	.s-offen {
		--fill: var(--sheet);
		--soft: var(--neutral-soft);
		--ink-s: var(--ink2);
	}

	.s-entfaellt {
		--fill: var(--paper);
		--soft: transparent;
		--ink-s: var(--ink3);
	}

	.progress {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 0.75rem;
		margin: 0;
		font-size: 13px;
		color: var(--ink2);

		& .label {
			font-weight: 600;
		}

		& .meter {
			width: min(100%, 14rem);
			height: 6px;
			overflow: hidden;
			background: var(--rule2);
			border-radius: 3px;

			& span {
				display: block;
				height: 100%;
				background: var(--primary);
			}
		}
	}

	/* the gaps to close first, each with why it ranks high */
	.focus {
		padding: var(--card-pad-compact);

		& ol {
			display: grid;
			gap: 0.75rem;
			margin: 0;
			padding-left: 1.25rem;
		}

		& .line {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 0.3rem 0.6rem;

			& strong {
				font-weight: 500;
			}

			& .links {
				display: inline-flex;
				gap: 0.9rem;
				align-items: center;
				margin-left: auto;
				font-size: 13px;
			}

			& .link {
				display: inline-flex;
				gap: 0.3rem;
				align-items: center;
				min-height: 0;
				padding: 0.15rem 0.6rem;
				font: inherit;
				color: var(--area-ki);
				background: var(--area-ki-soft);
				border: 0;
				border-radius: 999px;
			}
		}

		& .why {
			margin: 0.2rem 0 0;
			font-size: 13px;
			color: var(--ink2);
		}

		& .none,
		& .more {
			margin: 0;
			font-size: 13px;
			color: var(--ink3);
		}

		& .more {
			margin-top: 0.6rem;
		}
	}

	.cube-card {
		display: grid;
		gap: 0.75rem;
		padding: var(--card-pad-compact);

		& > .group {
			display: inline-flex;
			flex-wrap: wrap;
			justify-self: start;
			padding: 3px;
			background: var(--paper);
			border: 1px solid var(--rule);
			border-radius: 20px;
		}
	}

	.toggle {
		padding: 0.25rem 0.8rem;
		font-size: 13px;
		color: var(--ink2);
		background: none;
		border: 0;
		border-radius: 999px;

		&[aria-pressed='true'] {
			font-weight: 600;
			color: var(--ink);
			background: var(--rule2);
		}
	}

	/* not relevant reads as hatched everywhere, so it never looks like open */
	.legend .s-entfaellt::before,
	.sq.s-entfaellt {
		background: repeating-linear-gradient(
			45deg,
			var(--paper) 0 3px,
			color-mix(in srgb, var(--ink3) 35%, var(--paper)) 3px 4px
		);
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.4rem 1rem;
		margin: 0.5rem 0 0;
		font-size: 12.5px;
		color: var(--ink2);

		& span {
			display: inline-flex;
			align-items: center;
			gap: 0.4rem;

			&::before {
				width: 0.85rem;
				height: 0.85rem;
				content: '';
				background: var(--fill);
				border: 1px solid var(--rule);
				border-radius: 4px;
			}
		}
	}

	/* the unfolded cube: one grid, the faces share their columns and rows */
	.unfold {
		padding: var(--card-pad-compact);

		& .unfold-head {
			display: flex;
			flex-wrap: wrap;
			align-items: baseline;
			justify-content: space-between;
			gap: 0.25rem 1rem;

			& h3 {
				margin: 0;
			}

			& .hint {
				font-size: 12.5px;
				color: var(--ink3);
			}
		}

		& .scroll {
			overflow-x: auto;
		}
	}

	.faces {
		display: grid;
		grid-template-columns: auto repeat(var(--cols), var(--col)) 1.25rem repeat(3, 2.1rem);
		gap: 3px;
		align-items: center;
		width: fit-content;
		margin-top: 0.5rem;

		& .face {
			padding: 0.6rem 0 0.2rem;
			font-size: 12.5px;
			white-space: nowrap;
			color: var(--ink3);

			& b {
				font-weight: 600;
				color: var(--ink);
			}
		}

		& .head {
			overflow: hidden;
			font-family: var(--mono);
			font-size: 11.5px;
			text-align: center;
			text-overflow: ellipsis;
			white-space: nowrap;
			color: var(--ink2);
		}

		& .row {
			padding-right: 0.75rem;
			font-size: 13px;
			white-space: nowrap;

			& small {
				margin-left: 0.3rem;
				font-size: 12px;
				color: var(--ink3);
			}
		}
	}

	/* a cell of a face; a click opens it in the cube */
	.sq {
		height: 1.5rem;
		padding: 0;
		background: var(--fill);
		border: 1px solid var(--rule);
		border-radius: 4px;
		cursor: pointer;

		&:hover,
		&:focus-visible {
			outline: 2px solid var(--ink);
			outline-offset: 1px;
		}
	}

	.pill {
		display: inline-block;
		padding: 0.05rem 0.45rem;
		font-size: 12px;
		font-weight: 500;
		white-space: nowrap;
		color: var(--ink-s);
		background: var(--soft);
		border-radius: var(--radius-badge);
	}

	@media print {
		/* narrower cells, so the unfolded cube fits the A4 text width */
		.faces {
			grid-template-columns:
				auto repeat(var(--cols), calc(var(--col) * 0.8)) 0.75rem
				repeat(3, 1.7rem);

			& .row small {
				display: none;
			}
		}

		.sq {
			height: 1.2rem;
		}

		.cube-dash {
			gap: 4mm;
			break-after: page;

			& :global(.card) {
				box-shadow: none;
				border: 0.3mm solid #ccc;
				break-inside: avoid;
			}
		}
	}
</style>
