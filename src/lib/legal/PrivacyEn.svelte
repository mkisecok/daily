<!--
	@component
	Privacy notice (Art. 13 GDPR) in English. `preview` switches the hosting,
	sign-in and storage sections between the static preview on GitHub Pages
	and the production site on Hetzner. The German version is authoritative.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { localized } from '#lib/i18n/links.js';
	import type { Operator } from './operator.js';

	let { operator, preview, version }: { operator: Operator; preview: boolean; version: string } =
		$props();

	const missing = '[missing]';
	const date = $derived(new Date(version).toLocaleDateString('en-GB', { dateStyle: 'long' }));
	/** the processors named under recipients, joined as a sentence */
	const processorList = $derived(
		new Intl.ListFormat('en', { type: 'conjunction' }).format([
			'Hetzner as host',
			...(operator.mailProvider ? [`${operator.mailProvider.name} for sending emails`] : []),
			...(operator.aiProvider
				? [
						`${operator.aiProvider.name} (${operator.aiProvider.seat}) for AI drafts and recommendations`
					]
				: [])
		])
	);
</script>

<p class="lead">
	Daily is a workplace for data protection officers, AI officers and auditors. We process as little
	personal data as we can: no tracking, no analytics or advertising services, no social media
	plugins, no fonts or scripts from other servers. The German version of this notice is
	authoritative.
</p>

<h2>1. Controller</h2>
<p>The controller within the meaning of Art. 4(7) GDPR is:</p>
<address>
	{operator.name || missing}<br />
	{operator.street || missing}<br />
	{operator.city || missing}<br />
	{operator.country === 'Deutschland' ? 'Germany' : operator.country}<br />
	Email:
	{#if operator.email}<a href="mailto:{operator.email}">{operator.email}</a>{:else}{missing}{/if}
	{#if operator.phone}<br />Phone: {operator.phone}{/if}
</address>

<h2>2. Data protection officer</h2>
{#if operator.dpo}
	<p>
		{operator.dpo.name}, email:
		<a href="mailto:{operator.dpo.email}">{operator.dpo.email}</a>
	</p>
{:else}
	<p>No data protection officer is designated. Please send questions to the address under 1.</p>
{/if}

<h2>3. Visiting the website</h2>
{#if preview}
	<p>
		This public preview is a static website on GitHub Pages, a service of GitHub, Inc., 88 Colin P.
		Kelly Jr. Street, San Francisco, CA 94107, USA. When you visit it, GitHub processes your IP
		address, date and time, the address requested, the referrer and the browser identification to
		deliver the pages and keep the service secure. We do not receive these data ourselves.
	</p>
	<p>
		The legal basis is Art. 6(1)(f) GDPR; our legitimate interest is providing the preview reliably
		and securely. The transfer to the USA relies on the European Commission's adequacy decision for
		the EU-US Data Privacy Framework (Art. 45 GDPR), under which GitHub is certified. See
		<a
			href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement"
			>GitHub's privacy statement</a
		>.
	</p>
{:else}
	<p>
		Daily runs on our own servers at Hetzner Online GmbH, Industriestr. 25, 91710 Gunzenhausen,
		Germany, in data centres in Germany. Hetzner processes the data on our behalf (Art. 28 GDPR); a
		data processing agreement is in place. Nightly backups are encrypted before they leave the
		server and kept for 30 days in a Hetzner Storage Box in Germany.
	</p>
	<p>
		For each request our web server logs: date and time, the shortened IP address (for IPv4 only the
		first two blocks, for IPv6 only the first 32 bits), the request method, the path without
		parameters, the status code and the response time. Browser identification, referrer and cookies
		are not logged. The logs serve troubleshooting and defence against attacks and are deleted
		automatically after 7 days. The legal basis is Art. 6(1)(f) GDPR; our legitimate interest is
		secure operation.
	</p>
	<p>
		All connections are encrypted with TLS. A Content Security Policy prevents content from being
		loaded from other servers.
	</p>
{/if}

<h2>4. Cookies and browser storage</h2>
<p>
	We only use cookies that are strictly necessary for the service you request (§ 25(2) no. 2 TDDDG).
	They need no consent, so there is no cookie banner. The processing that follows relies on Art.
	6(1)(b) GDPR, for language and colour scheme on Art. 6(1)(f) GDPR.
</p>
<div class="table">
	<table class="daily-table flush">
		<thead>
			<tr><th>Name</th><th>Purpose</th><th>Duration</th></tr>
		</thead>
		<tbody>
			{#if !preview}
				<tr>
					<td><code>daily_session</code></td>
					<td>keeps you signed in; holds only a random identifier</td>
					<td>30 days or until you sign out</td>
				</tr>
				<tr>
					<td><code>daily_login</code></td>
					<td>protects the sign-in (state and PKCE key) and remembers the page to return to</td>
					<td>10 minutes</td>
				</tr>
				<tr>
					<td><code>daily_org</code></td>
					<td>remembers the selected organisation or client</td>
					<td>1 year</td>
				</tr>
			{/if}
			<tr>
				<td><code>PARAGLIDE_LOCALE</code></td>
				<td>remembers the selected language</td>
				<td>400 days</td>
			</tr>
			<tr>
				<td><code>theme</code></td>
				<td>remembers a colour scheme you chose (light/dark)</td>
				<td>1 year</td>
			</tr>
			<tr>
				<td
					><code>daily.tools.recent.v1</code>, <code>daily.tools.pinned.v1</code> (localStorage)</td
				>
				<td>the tools you opened last and the ones you pinned, only in your browser</td>
				<td>until you delete them</td>
			</tr>
			<tr>
				<td><code>daily.draft.v1:…</code> (sessionStorage)</td>
				<td
					>keeps input not yet saved in forms and questionnaires as a draft, only in this browser
					tab</td
				>
				<td>until you save, discard, log out or close the tab</td>
			</tr>
			{#if preview}
				<tr>
					<td><code>daily.records.v1</code> (localStorage)</td>
					<td>keeps the register entries you create in the preview, only in your browser</td>
					<td>until you delete them</td>
				</tr>
				<tr>
					<td><code>daily.anon.terms.v1</code> (localStorage)</td>
					<td
						>the Pseudonymiser's own terms (always or never replace) and whether the note for the AI
						is added</td
					>
					<td>until you delete it</td>
				</tr>
				<tr>
					<td><code>daily.backup.last.v1</code> (localStorage)</td>
					<td>remembers the day of the last backup from this browser</td>
					<td>until you delete it</td>
				</tr>
			{/if}
		</tbody>
	</table>
</div>
{#if preview}
	<p>
		What you enter in registers in the preview never leaves your device. Delete it with “Delete
		local data” or through your browser's site data.
	</p>
{/if}

{#if !preview}
	<h2>5. Account and sign-in</h2>
	<p>
		For sign-in we run our own identity service (Keycloak) at <code>auth.dai-ly.de</code> on the same
		servers. Accounts are created by invitation only. We process your email address, your name and your
		password (stored only as a hash) and the key of your authenticator app for the second factor, which
		every sign-in requires. Daily itself stores your email address, display name, language, and when you
		registered and last signed in.
	</p>
	<p>
		While you are signed in we store the sign-in tokens for each session to identify you to the
		identity service. A session ends after 30 days, in the identity service after 14 days without
		use. Expired sessions are deleted every night.
	</p>
	<p>
		To confirm your email address and reset your password, the identity service sends emails{#if operator.mailProvider}
			through {operator.mailProvider.name}, {operator.mailProvider.seat}, as processor{/if}.
	</p>
	<p>
		If you switch it on under Account, we send you an email on Mondays, the same way, with what is
		overdue or due that week in your organisations. It names deadlines, tools and organisations, but
		no entry titles. For this we store whether the email is on and when it was last sent. You can
		switch it off under Account at any time.
	</p>
	<p>
		The legal basis is Art. 6(1)(b) GDPR (terms of use). We cannot set up an account without an
		email address and password; you are not obliged to provide anything else.
	</p>

	<h2>6. Your content</h2>
	<p>
		What you create in Daily – registers, assessments, audits, deadlines, notes, bookmarks and files
		filed as evidence – is stored in our database so you can work with it (Art. 6(1)(b) GDPR).
		Content belongs to an organisation; only its members can see it. The history of an entry records
		who changed it and when, and who filed or removed which file; a removed file itself is deleted.
	</p>
	<p>
		If you enter personal data of third parties, such as employees or customers of your clients, we
		process them on your behalf. You or your client remain the controller; we conclude a data
		processing agreement with you under Art. 28 GDPR. The same applies to reports your clients'
		staff send through a report link: name, contact and content go only into the organisation the
		link belongs to. Their IP address is held briefly in memory to slow down mass submissions and is
		not stored.
	</p>
	{#if operator.aiProvider}
		<p>
			AI drafts and recommendations are switched off until an owner of an organisation switches them
			on under “Client organisations”. Our server then sends the text you request a draft for, or
			the details of the entry you request measures, next steps or an answer for, to the AI model of
			{operator.aiProvider.name} ({operator.aiProvider.region}). Before that we replace names,
			addresses, identifiers and special categories under Art. 9 GDPR with placeholders. We log only
			the time, purpose, model and text length, not the text. The provider may not use the data for
			its own purposes or for training.
		</p>
	{/if}
{/if}

<h2>{preview ? 5 : 7}. Tools that work only in the browser</h2>
<p>
	The Pseudonymiser, the repository check and the guardrail test run entirely in your browser.
	Texts, files and results are not sent to us. The guardrail test sends requests only to the
	endpoint you enter yourself, directly from your browser; that connection is subject to the
	provider's terms. When you start the search with local AI in the Pseudonymiser, or have the local
	AI read a text in the record of processing activities or the catalogue of measures, your browser
	sends the text to the program Ollama on your own computer (127.0.0.1); we do not receive it. What
	you take over into the form is stored with the entry. When you have the local AI recommend
	measures or next steps in the data protection impact assessment, the catalogue of measures, the
	TOM review, the processing agreement check or the audit checklist, or ask it why a risk is rated
	as it is, your browser likewise sends what the entry says about that weak spot only to Ollama on
	your computer. Once the AI has answered there, your browser remembers this (localStorage,
	“daily:ai-advice”) and asks about the next risk you open without another click.
</p>

<h2>{preview ? 6 : 8}. News and legal texts</h2>
<p>
	Our server fetches news and legal texts from public sources (EDPB, CJEU, supervisory authorities,
	the legal press, the EU Publications Office, gesetze-im-internet.de). Your browser does not
	connect to these sources. Only when you follow a link do you leave Daily; the privacy notice of
	that site then applies.
</p>

<h2>{preview ? 7 : 9}. Recipients and third countries</h2>
{#if preview}
	<p>The recipient is GitHub as host (see 3). We do not pass on data beyond that.</p>
{:else}
	<p>
		The only recipients are our processors: {processorList}. We do not transfer data to third
		countries, sell data or pass it on for advertising. We disclose data to authorities only where
		the law requires it.
	</p>
{/if}
<p>There is no automated decision-making or profiling within the meaning of Art. 22 GDPR.</p>

{#if !preview}
	<h2>10. Retention</h2>
	<ul>
		<li>Server logs: 7 days.</li>
		<li>Sessions: until they expire, at most 30 days; deleted the following night.</li>
		{#if operator.aiProvider}
			<li>Log of AI calls (without text): 90 days.</li>
		{/if}
		<li>
			Account and content: until you delete the account. Organisations that belong only to you are
			deleted with all their content.
		</li>
		<li>Backups: deleted data disappears from backups after 30 days at the latest.</li>
	</ul>
{/if}

<h2>{preview ? 8 : 11}. Your rights</h2>
<p>You have the right to</p>
<ul>
	<li>access to your data (Art. 15 GDPR),</li>
	<li>rectification (Art. 16 GDPR),</li>
	<li>erasure (Art. 17 GDPR),</li>
	<li>restriction of processing (Art. 18 GDPR),</li>
	<li>data portability (Art. 20 GDPR).</li>
</ul>
{#if !preview}
	<p>
		You handle access, a copy of your data and erasure yourself under
		<a href={resolve(localized('/konto'))}>Account</a>: it shows what we store about you, downloads
		a copy as JSON and deletes your account.
	</p>
{/if}
<p class="notice">
	<strong>Right to object (Art. 21 GDPR):</strong> Where we process data on the basis of Art. 6(1)(f)
	GDPR, you may object at any time on grounds relating to your particular situation. We will then stop
	processing the data unless we demonstrate compelling legitimate grounds that override your interests,
	or the processing serves the establishment, exercise or defence of legal claims.
</p>
<p>
	You may lodge a complaint with a data protection supervisory authority (Art. 77 GDPR), in
	particular in the Member State of your habitual residence, place of work or the alleged
	infringement.
	{#if operator.authority}
		The authority responsible for us is
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- external site of the authority -->
		<a href={operator.authority.url} rel="external noopener noreferrer">{operator.authority.name}</a
		>.
	{/if}
</p>

<p class="version">Last updated: {date}</p>
