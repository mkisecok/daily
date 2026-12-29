import type { Component } from 'svelte';
import type { RecordView, StoredRecord } from '../records/types.js';
import MatterTime from '../time/MatterTime.svelte';
import GapAdvice from './_shared/GapAdvice.svelte';
import AuditTrend from './auditprogramm/AuditTrend.svelte';
import DsfaDashboard from './dsfa/DsfaDashboard.svelte';
import RiskPyramid from './risikoklassifizierung/RiskPyramid.svelte';
import SdmCube from './tom-katalog/SdmCube.svelte';
import TomDashboard from './tom-pruefung/TomDashboard.svelte';
import VvtFlow from './vvt/VvtFlow.svelte';
import type { QuestionnaireResult } from './types.js';

/**
 * a picture of a record's state shown above its fields, by tool slug; `ai`
 * says whether the organisation switched AI on
 */
export const recordDashboards: Partial<
	Record<string, Component<{ record: RecordView; ai?: boolean }>>
> = {
	dsfa: DsfaDashboard,
	'tom-katalog': SdmCube,
	'tom-pruefung': TomDashboard,
	vvt: VvtFlow
};

/** a picture of a questionnaire result shown beside its verdict, by tool slug */
export const resultDashboards: Partial<Record<string, Component<{ result: QuestionnaireResult }>>> =
	{
		risikoklassifizierung: RiskPyramid
	};

/**
 * a working part of an entry's page, such as the time spent on a matter, by
 * tool slug; `ai` as for the dashboards
 */
export const recordPanels: Partial<
	Record<string, Component<{ record: StoredRecord; ai?: boolean }>>
> = {
	auditprogramm: AuditTrend,
	auditvorbereitung: GapAdvice,
	'avv-pruefung': GapAdvice,
	bestandsaufnahme: GapAdvice,
	pruefkatalog: GapAdvice,
	vorgang: MatterTime
};
