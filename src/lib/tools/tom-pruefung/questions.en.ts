/*
  English translation of the questions in questions.ts, made for Daily and not
  by the source's authors. It is part of the adaptation shared under
  CC BY-SA 4.0; the German wording stays the reference.
*/

import type { Localized } from '../types.js';
import type { Group, Question } from './questions.js';

/** sub-area titles by reference number */
export const GROUPS_EN: Record<string, string> = {
	'101': 'General requirements for IT security and data protection',
	'102': 'Documentation',
	'103': 'Training',
	'201': 'General questions',
	'202': 'Processing on behalf',
	'203': 'Insurance',
	'301': 'Organisational requirements',
	'302': 'Requirements for the pseudonymisation method',
	'401': 'Organisational requirements',
	'501': 'Physical access control',
	'502': 'System access control',
	'503': 'Data access control',
	'504': 'Transfer control',
	'505': 'Processing control',
	'506': 'Separation control',
	'507': 'Purpose limitation',
	'601': 'Input control',
	'602': 'Order control',
	'701': 'Backup and recovery concept',
	'801': 'Organisational requirements',
	'802': 'Technical measures',
	'803': 'Server and client protection',
	'901': 'Which certification covering the service agreed in the contract is held?',
	'902': 'Which topics of the GDPR does the certification cover and its audit report show?'
};

/** the lead-in a sub-question answers, by its German wording */
export const HELP_EN: Record<string, string> = {
	'Zu 102.23: Wenn ja, auf was …': 'On 102.23: if yes, to what …',
	'Zu 203.1: Wenn ja, deckt diese Folgendes ab …':
		'On 203.1: if yes, does it cover the following …',
	'Zu 501.1: Wenn ja, welche? …': 'On 501.1: if yes, which? …',
	'Zu 501.6: Wenn ja, wie …': 'On 501.6: if yes, how …',
	'Zu 502.1: Wenn ja, wie …': 'On 502.1: if yes, how …',
	'Zu 504.18: Wenn ja, gibt es …': 'On 504.18: if yes, is there …',
	'Zu 504.5: Wenn ja, welche? …': 'On 504.5: if yes, which? …',
	'Zu 504.6: Wenn doch …': 'On 504.6: if they are …',
	'Zu 505.1: Wenn ja, welche? …': 'On 505.1: if yes, which? …',
	'Zu 505.2: Wenn ja …': 'On 505.2: if yes …',
	'Zu 505.4: Wenn ja, gibt es ein angemessenes Datenschutzniveau auf Grund von …':
		'On 505.4: if yes, is there an adequate level of data protection based on …',
	'Zu 601.2: Wenn ja, welche? …': 'On 601.2: if yes, which? …',
	'Zu 802.6: Wenn ja, welche für welche Systeme? …': 'On 802.6: if yes, which for which systems? …',
	'Zu 802.7: Wenn ja, welche? …': 'On 802.7: if yes, which? …',
	'Zu 803.4: Wenn ja, welche? …': 'On 803.4: if yes, which? …'
};

/** question texts by reference number */
export const QUESTIONS_EN: Record<string, string> = {
	'101.1': 'Has a data protection officer (DPO) been appointed?',
	'101.2':
		'Has the protection need of the personal data been determined? ("normal", special categories of data, bank data, …)',
	'101.3':
		'Is there a risk analysis of the threats to the data? Is there a risk analysis of the added threat to the data from outsourcing?',
	'101.4':
		'Was the processor chosen with care, by reviewing the technical and organisational measures it has taken?',
	'101.5':
		"Was the processor's data protection officer (DPO) actively involved in the selection review?",
	'101.6': 'Is there an officer for IT or information security?',
	'101.7': 'Are there deputy arrangements for those responsible for data processing?',
	'101.8': 'Does the processor have an IT audit or internal audit function?',
	'101.9':
		"Is the processor's IT or information security officer properly trained, with adequate expertise and personal suitability?",
	'101.10':
		"Is the processor's data protection officer properly trained, with adequate expertise and personal suitability?",
	'101.11':
		"Is the processor's IT or information security officer properly placed in the organisation (as a staff function reporting to management)?",
	'101.12':
		"Is the processor's data protection officer properly placed in the organisation (as a staff function reporting to management)?",
	'101.13':
		"Is the processor's IT or information security officer free of conflicts of interest (e.g. kept apart from implementing measures)?",
	'101.14':
		"Is the processor's data protection officer free of conflicts of interest (e.g. kept apart from implementing measures)?",
	'101.15': 'Does the IT or information security officer have adequate resources for the task?',
	'101.16': 'Does the person responsible for data protection have adequate resources for the task?',
	'101.17':
		'Do staff receive regular basic training in information security and/or data protection?',
	'101.18':
		'Are there processes to regularly review the training on offer and bring it up to the required level and, where needed, to changed requirements or conditions (e.g. amended or new laws and regulations)?',
	'101.19':
		'Is staff awareness of data protection and information security regularly assessed, e.g. in an analysis of how effective the awareness measures are?',
	'101.20': 'Are current encryption standards (e-mail and hard disk) in place?',
	'101.21': 'Is there a reporting process for security incidents (incident management)?',
	'101.22': 'Is there a process for meeting the information obligations?',

	'102.1': 'Is there a data security concept?',
	'102.2': 'Is there an overarching data protection policy?',
	'102.3': 'Are the technical and organisational measures in place documented?',
	'102.4': 'Are the data protection policies kept in one place and open to all staff?',
	'102.5':
		'Are the requirements of the data protection policy reflected in work instructions and the like?',
	'102.6': 'Is there a record of processing activities (Art. 30 GDPR)?',
	'102.7':
		'Is there documentation setting out physical access control and the measures taken for it?',
	'102.8':
		'Is there documentation setting out system access control and the measures taken for it?',
	'102.9': 'Is there documentation setting out data access control and the measures taken for it?',
	'102.10': 'Is there a logging concept?',
	'102.11': 'Is the erasure of data logged, and is proof of erasure given to the data subject?',
	'102.12': 'Is there documentation setting out transfer control and the measures taken for it?',
	'102.13': 'Is there documentation setting out input control and the measures taken for it?',
	'102.14':
		'Is there documentation setting out availability control and the measures taken for it?',
	'102.15': 'Is the backup concept documented?',
	'102.16': 'Is there documentation setting out separation control and the measures taken for it?',
	'102.17':
		'Is there a data protection and security concept for this processing on behalf that sets out all technical and organisational measures?',
	'102.18':
		'Does the organisation have established processes and procedures for data protection and data security (e.g. BSI IT-Grundschutz, ISO 27001, a data protection policy)?',
	'102.19':
		'Are there plans and contact details that every member of staff can reach in an emergency?',
	'102.20': 'Does every member of staff know the emergency plan and how to reach the key contacts?',
	'102.21':
		'Is there documentation of the most important passwords, provider access data, authorisation structures and infrastructure components that can be used in an emergency?',
	'102.22': 'Is there planning for a disaster?',
	'102.23':
		'Are there commitments to confidentiality? (Confidentiality under Art. 28(3)(b), Art. 29 and Art. 32(4) GDPR, § 3 TDDDG, social secrecy under § 35 SGB I, professional secrecy under § 203 StGB?)',
	'102.23.1': 'Commitment to confidentiality (Art. 28(3)(b), Art. 29 and Art. 32(4) GDPR)',
	'102.23.2': 'Commitments to telecommunications secrecy (§ 3 TDDDG)',
	'102.23.3': 'Commitments to social secrecy (§ 35 SGB I)',
	'102.23.4': 'Commitments to protect trade secrets (GeschGehG)',
	'102.23.5': 'Commitments to professional secrecy (§ 203 StGB)',
	'102.23.6': 'Other:',
	'102.24': 'Are there activity reports by the DPO?',
	'102.25': 'Is there a risk analysis of the operation?',

	'103.1':
		'Are staff regularly trained in the principles of data protection, including the technical and organisational measures?',
	'103.2':
		'Are staff regularly instructed in the proper and careful handling of data, files, data carriers and other documents?',
	'103.3':
		'Are staff committed to keeping trade and business secrets, with reference to the GeschGehG?',
	'103.4': 'Are staff committed to telecommunications secrecy (§ 3 TDDDG)?',
	'103.5': 'Are staff committed to data secrecy?',
	'103.6': 'Are staff committed to professional secrecy under § 203 StGB?',
	'103.7': 'Are the training and the commitments documented?',
	'103.8': 'Is the training repeated regularly, at least every two years?',

	'201.1':
		'Is there a cyber insurance that covers at least the following?\n- business interruption\n- loss of data carriers\n- loss of devices\n- reimbursement of recovery costs',

	'202.1':
		"Are the subject of the agreement and the extent of the controller's right to instruct the processor set down in writing?",
	'202.2':
		'Are the type or categories of data the processor will access (e.g. name, address, tariff) and the group of data subjects (staff, customers or third parties) defined?',
	'202.3':
		'Is the volume of data the processor will access (e.g. name, address, tariff) and the group of data subjects (staff, customers or third parties) defined?',
	'202.4': 'Is the way the data are provided set out concretely?',
	'202.5': 'Are the rights and duties of the processor and the controller set out?',
	'202.6':
		"Sub-processing: is there the controller's written consent to the sub-processors the processor uses?",
	'202.7':
		'Sub-processing: has the processor shown that the controller has the same rights against the sub-processor as against the processor?',
	'202.8':
		"Sub-processing: is it ensured that no further sub-processors are used without the controller's explicit approval?",
	'202.9': 'Are the contract term and the termination options set out?',
	'202.10': 'Is the exact amount of the contractual penalty for data protection breaches agreed?',
	'202.11': 'All parts of the contract make sure that liability clauses are not negotiable.',
	'202.12':
		'Must changes to the agreement (e.g. to the maintenance object or to procedures) be agreed in writing?',
	'202.13': 'Are confidentiality duties part of the contract?',
	'202.14':
		'Does it cover the end of the contract? (Return or erasure of personal data, a qualified erasure log, etc.)',
	'202.15':
		'Are the supervisory authorities’ audit rights and the related information to the controller covered?',
	'202.16':
		'Is logging of the measures taken by the processor agreed in the contract? (e.g. remote maintenance)',
	'202.17': 'Are retention periods set for records relevant to evidence, access requests or audit?',
	'202.18':
		'Remote maintenance: are the technical and organisational procedures (reasons for maintenance, maintenance access, logging, etc.) set out?',

	'203.1': 'Is there an IT liability insurance?',
	'203.1.1': 'Expert fees',
	'203.1.2': 'Loss of income',
	'203.1.3':
		'Extra costs from the interruption or impairment of the technical use of networks, data and programs',
	'203.1.4': 'Data recovery costs',
	'203.1.5': 'Ransom payments',
	'203.1.6': 'Costs of a data protection incident',
	'203.1.7':
		'Liability for financial and non-material damage to third parties, e.g.\n- through erasure, alteration, loss or unavailability of third-party data or programs\n- from a data protection breach\n- from unauthorised spreading of data and programs (e.g. malware)',

	'301.1':
		'Are all data processed in pseudonymised form, or is there a reason why pseudonymised processing is not possible?',
	'301.2':
		'Is it ensured that a dedicated analysis of how critical the data are and of the effort of anonymisation or pseudonymisation is carried out and its results documented, so that they can be reviewed at any time?',
	'301.3': 'Is pseudonymisation done in each source system?',
	'301.4':
		'Is it ensured that personal data are stored temporarily before pseudonymisation only to check for implausible entries or duplicates?',
	'301.5':
		'Is it ensured that the check for implausible entries and duplicates before pseudonymisation is automated as a rule?',

	'302.1':
		'Is it ensured that the record carries a marker showing that the data set is pseudonymised?',
	'302.2':
		'Is it ensured that the identity protection method also covers free-text fields, comment fields, attachments etc. when replacing personal data?',
	'302.3':
		'Is it ensured that the effort to re-identify is disproportionately high for anyone (i.e. in practice ruled out)?',
	'302.4':
		'Is it ensured that the masking process is designed to implement the required identity protection effectively?',
	'302.5':
		'Does the masking process ensure that the available data fields can only be traced back to groups of at least 5 people?',
	'302.6':
		'Is it ensured that the masking method is trustworthy, securely implemented and documented, known to all parties involved and open to functional review?',
	'302.7':
		'Is it ensured that, when masking is used, data that allow identification are replaced by other constant or changing values?',
	'302.8':
		'Is it ensured that, when shuffling is used, the shuffling or swapping is complete and changes all records and data fields?',
	'302.9':
		'Is it ensured that, when shuffling is used, data that identify a person on their own and cannot be changed by shuffling (e.g. telephone or credit card numbers) are also treated with another masking method?',
	'302.10':
		'Is it ensured that, when the variance method is used, it is based on true random values?',
	'302.11': 'Is it ensured that only standard hash functions with no known weaknesses are used?',
	'302.12': 'Is it ensured that a salt is used with hash functions?',
	'302.13': 'Is it ensured that the salt is of sufficient quality? (At least 100 bits of entropy)',
	'302.14': 'Is it ensured that the salt is kept secret?',

	'401.1': 'Is it ensured that the key or key material is generated in a secure process?',
	'401.2':
		'Is it ensured that the key or key material is generated from a high-quality source of random numbers?',
	'401.3':
		'Is it ensured that the salt and/or the key or key material are generated so that they can be neither predicted nor guessed?',
	'401.4':
		'Is it ensured that the key or key material stays confidential for the whole life cycle of the personal data processed?',
	'401.5':
		'Is it ensured that access to the salt and/or the key or key material is limited to an absolute minimum of trusted users?',
	'401.6':
		'Are only standard encryption algorithms used, following the recommendations of the BSI or the Bundesnetzagentur?',
	'401.7': 'Is it ensured that the method used is strong enough and has no known weaknesses?',
	'401.8':
		'Is it ensured that the key used for the encryption algorithms is of sufficient quality? (At least 100 bits of entropy)',
	'401.9': 'Is it ensured that the key is kept secret?',
	'401.10': 'Is it ensured that only standard hash functions with no known weaknesses are used?',
	'401.11': 'Is it ensured that a salt is used with hash functions?',
	'401.12': 'Is it ensured that the salt is of sufficient quality? (At least 100 bits of entropy)',
	'401.13': 'Is it ensured that the salt is kept secret?',
	'401.14':
		'Is there a key management concept, and does it cover key exchange and how compromise is detected and handled?',

	'501.1': 'Is access to the premises or building controlled?',
	'501.1.1': 'Magnetic card, chip card or transponder card',
	'501.1.2': 'Keys',
	'501.1.3': 'Site security staff',
	'501.1.4': 'Surveillance equipment',
	'501.1.5': 'Video',
	'501.1.6': 'Biometric methods',
	'501.1.7': 'Electronic signature',
	'501.1.8': 'Other:',
	'501.2': 'Is there an access control system that defines which staff may enter?',
	'501.3': 'Are there rules for external staff, cleaning staff and visitors?',
	'501.4': 'Does a policy cover accompanying guests in the building?',
	'501.5': 'Are distinct security areas or zones defined (e.g. for servers, mainframes, archive)?',
	'501.6': 'Is access to the data centre secured?',
	'501.6.1': 'Alarm systems',
	'501.6.2': 'Barred or security windows, locks and doors of a defined resistance class',
	'501.6.3': 'Light wells',
	'501.6.4': 'Ventilation openings',
	'501.6.5': 'Shutters secured against being pushed up',
	'501.6.6': 'Fire escapes',
	'501.6.7': 'Motion detectors',
	'501.6.8': 'Other:',
	'501.7': 'Are the servers in lockable server cabinets?',
	'501.8': 'Are data carriers part of a physical access protection concept?',
	'501.9': 'Are stored notebooks locked away in secured rooms?',
	'501.10': 'Are backups (e.g. tapes, CDs) kept in access-protected safes or rooms?',
	'501.11': 'Is there an instruction on issuing keys?',

	'502.1': 'Is unauthorised use of IT systems prevented?',
	'502.1.1': 'User ID',
	'502.1.2': 'Password assignment',
	'502.1.3': 'Automatic screen lock released by password',
	'502.1.4': 'Other:',
	'502.2': 'Does every authorised person have their own password known only to them?',
	'502.3': 'Is there a policy on assigning and using passwords?',
	'502.4': 'Are passwords stored encrypted?',
	'502.5': 'Are further identity management measures planned? (e.g. use of smart cards)',
	'502.6': 'Are logs created automatically for all activities in the IT systems?',
	'502.7':
		'Use of IT systems by unauthorised persons through data transmission equipment is prevented, or at least made traceable, by the following measures:',
	'502.7.1': 'Leased line',
	'502.7.2': 'Dial-up line with automatic call-back',
	'502.7.3': 'Subscriber identification',
	'502.7.4': 'Badge reader',
	'502.7.5': 'Logging of system use and log analysis',
	'502.7.6': 'Other:',
	'502.8':
		'Are new vulnerabilities in the IT systems reported, detected, analysed and fixed where needed, to keep unauthorised third parties out (CERT, scanners etc.)?',
	'502.9':
		'Are there defined and effective procedures for the business units and IT in case of an (actual) external attack on relevant data and systems?',
	'502.10':
		'Are IT systems tested for how effective the measures against intrusion by unauthorised third parties are (e.g. penetration test)?',
	'502.11':
		'Are there defined organisational and technical procedures and methods for incident management (handling detected or suspected security incidents, faults, outages etc.)?',

	'503.1':
		'Is there documented authorisation management that sets out bindingly how permissions are requested, approved, granted and withdrawn?',
	'503.2':
		'Can this authorisation management prove, tamper-proof, who held which permissions when?',
	'503.3': 'Are permissions differentiated (e.g. for reading, deleting, changing)?',
	'503.4': 'Are permissions differentiated for data, applications and operating system?',
	'503.5':
		'Are approving permissions (organisational) and granting them (technical) separated by function or person?',
	'503.6': 'Is there a concept for drive use and assignment?',
	'503.7':
		'Is every data carrier (drive etc.) clearly assigned to an authorised person (especially for shared drives)?',
	'503.8':
		'Is restoring data from backups (who may restore backup data, when and at whose request?) set out in a binding procedure?',
	'503.9': 'Is the use of programs and files logged and checked by sampling?',
	'503.10': 'If programs are developed, are functions separated (test and production environment)?',
	'503.11':
		'Are superuser accounts used, and are the activities carried out with them monitored or regularly checked?',

	'504.1':
		"Does the processor send data to the controller or third parties, or give third parties access to the controller's data?",
	'504.2': 'Does the processor receive data from the controller, e.g. during maintenance?',
	'504.3': 'How are data sent between controller and processor?',
	'504.3.1': 'Transport of data carriers (e.g. post, reliable messenger or courier)',
	'504.3.2': 'Packaging and shipping address',
	'504.3.3': 'Escorted transport and closed containers',
	'504.3.4': 'Data encryption',
	'504.3.5': 'E-mail, FTP, SSH, VPN (encryption)',
	'504.3.6': 'Secure web form or portal',
	'504.3.7': 'Data line',
	'504.4':
		'Is it ensured that transport containers are secured and opened only by authorised parties? (e.g. use of cryptography, sealing)',
	'504.5': 'Are further measures set for the transmission or transport of data?',
	'504.5.1': 'Receipt and acknowledgement',
	'504.5.2': 'Completeness check',
	'504.5.3': 'Accuracy check',
	'504.5.4': 'Logging (e.g. a slip accompanying the data carrier)',
	'504.6': 'Are the data not stored in between during transport?',
	'504.6.1': 'Are there security measures to protect the data?\nIf yes, which:',
	'504.7':
		'Is it prevented that magnetic interference destroys magnetic data carriers, if used, during transport?',
	'504.8':
		'Is the number of people and units (e.g. departments) involved in each transport no problem?',
	'504.9': 'Do the staff concerned know how data carriers are to be transported?',
	'504.10':
		'Is it set out what must happen if errors occur when transporting data carriers (e.g. loss of data carriers)?',
	'504.11':
		'Is the shipping or transport of data carriers documented (e.g. a log of who received which information when)?',
	'504.12': 'Is there network documentation for the transmission paths?',
	'504.13': 'Are the persons authorised to transmit or transport the data defined?',
	'504.14': 'Is the identity of the authorised persons checked?',
	'504.15':
		'Are data carriers that come from the controller or are used for it specially marked and subject to ongoing, automated management?',
	'504.16': 'Are incoming and outgoing data carriers documented without gaps?',
	'504.17': 'Is it set out who has access to this documentation and in what way?',
	'504.18':
		'Is the handling of removable data carriers (magnetic tapes, USB sticks, CDs, DVDs, …) regulated?',
	'504.18.1': 'an inventory?',
	'504.18.2': 'a receipt procedure for issuing them? (e.g. backup tapes)',
	'504.18.3': 'a record of incoming and outgoing carriers?',
	'504.18.4': 'a list of the people allowed to use removable data carriers?',

	'505.1': 'Do staff receive written data protection information?',
	'505.1.1': 'Leaflet',
	'505.1.2': 'Text of the law',
	'505.1.3': 'Copy of the signed commitment',
	'505.2': 'Has the processor used a sub-processor to carry out the processing on behalf?',
	'505.2.1': 'Were data processing agreements concluded with the sub-processors?',
	'505.2.2': 'Were data protection agreements concluded with the sub-processors?',
	'505.3':
		"Do the processor's contracts with the sub-processor reflect the controller's requirements on the processor?",
	'505.4': 'Are sub-processors based outside the EEA?',
	'505.4.1': 'Adequacy decision (Art. 45 GDPR), e.g. the EU-U.S. Data Privacy Framework',
	'505.4.2': 'EU standard contractual clauses',
	'505.4.3': 'Individual contract approved by the supervisory authorities',
	'505.4.4':
		'Other appropriate safeguards under Art. 46 GDPR, e.g. binding corporate rules (Art. 47)',

	'506.1':
		"Does the processor keep the controller's data and other customers' data physically, or at least logically, separate in processing?",
	'506.2':
		"Do different staff at the processor process the controller's data and other customers' data?",
	'506.3':
		"Are backups of the controller's data made on separate data carriers (without other clients' data)?",
	'506.4': 'Are test and production data separated?',
	'506.5':
		"Is there an authorisation concept that provides for processing the controller's data separately from other customers' or clients' data?",

	'507.1':
		'Are only those data processed that directly serve the actual purpose and are needed to fulfil the task or carry out the process?',

	'601.1': 'Are user permissions for input (profiles) defined?',
	'601.2': 'Are user permissions differentiated?',
	'601.2.1': 'Read, change, delete',
	'601.2.2': 'Partial access to data or functions',
	'601.2.3': 'Field access in databases',
	'601.3': 'Is it logged automatically who entered what and when in the business application?',
	'601.4': 'Are administrator activities (creating users, changing user rights) logged?',
	'601.5': 'Are statutory (HGB etc.) or internal retention periods set?',

	'602.1': 'Does the service description explicitly specify the permitted work?',
	'602.2':
		"Are the persons entitled to give instructions on the controller's side named and known to the processor?",
	'602.3':
		"Are persons named who are authorised to receive and carry out (the controller's) instructions?",
	'602.4': 'Have the responsibilities been communicated to the controller?',
	'602.5': 'Are the reportable incidents specified?',
	'602.6':
		'Is there documentation that makes every work step required to carry out the order fully traceable?',
	'602.7':
		"Can it be shown on request that each order was carried out strictly on the controller's instructions?",

	'701.1': 'Is there an adequate backup and recovery concept (e.g. with daily backups)?',
	'701.2': 'Are backups regularly checked for completeness?',
	'701.3': 'Do backups also cover notebooks and systems not on the network?',
	'701.4': 'Is it regularly checked that the backed-up data can actually be restored?',
	'701.5': 'Is it set out which data are backed up and for how long?',
	'701.6': 'Is the “expiry date” of the backup tapes observed?',
	'701.7': 'Are old or unusable data carriers destroyed in line with data protection law?',
	'701.8': 'Is there an agreement on handing over the (data) backups?',
	'701.9': 'Is disk mirroring used?',
	'701.10': 'Is disaster-proof storage of the data carriers ensured?',
	'701.11': 'Is there an emergency and restart procedure that is tested regularly (BCM concept)?',
	'701.12':
		'Is there an emergency manual with emergency plans and the emergency organisation, clearly setting out responsibilities in an emergency?',

	'801.1': 'Have single points of failure been identified and dealt with by adequate measures?',
	'801.2':
		'Have all configuration parameters of the operating systems, applications and protocols in use been documented?',
	'801.3':
		'Have the maximum downtimes been set for the various IT systems (client, file server, database server, etc.)?',
	'801.4':
		'Has the availability to reach been set for the various IT systems (client, file server, database server, etc.)?',
	'801.5': 'Is it set out which person is to be notified of which fault or outage?',
	'801.6':
		'Is there an emergency plan? (Where can applications be moved, which servers can or must be shut down in an orderly way, …)',

	'802.1':
		'Is there network monitoring that watches all relevant servers, services and processes and reliably reports deviations?',
	'802.2':
		'Is there a redundant notification function (e.g. mail, SMS) that reports faults or outages of relevant IT systems?',
	'802.3': 'Is there an uninterruptible power supply?',
	'802.4': 'Are hardware RAID systems used?',
	'802.5': 'Are the servers fitted with redundant hardware (power supply, network card, etc.)?',
	'802.6': 'Are there backup data centres (hot or cold standby)?',
	'802.6.1': 'RAID 0 for the following systems:',
	'802.6.2': 'RAID 1 for the following systems:',
	'802.6.3': 'RAID 5 for the following systems:',
	'802.7': 'Do redundant standby systems take over each other’s processes in an outage?',
	'802.7.1':
		'Standby systems\n(Caution: switching over and handing over the processes causes unavoidable downtime; the consistency of data and transactions must be ensured separately)',
	'802.7.2':
		'Cluster systems\n(Caution: in a fault, special algorithms switch over under software control, which can cause short downtimes and so the loss of open transactions)',
	'802.7.3': 'Fault-tolerant systems',
	'802.8': 'Is there capacity management?',

	'803.1':
		'Is there a suitable image for each client, so that the client can be restored at any time when needed?',
	'803.2':
		'Are there spare clients (PC, laptop, tablet, smartphone, …), so that a failed client can be replaced and work resumed as fast as possible?',
	'803.3': 'Are unauthorised users rejected (e.g. in flooding attempts)?',
	'803.4': 'Do suitable security systems (software or hardware) protect against attacks?',
	'803.4.1': 'Virus scanner',
	'803.4.2': 'Firewalls',
	'803.4.3': 'Spam filter',
	'803.4.4': 'Encryption programs',
	'803.4.5': 'Intrusion detection system',
	'803.4.6': 'Intrusion prevention system',

	'901.1': 'ISO/IEC 27001',
	'901.2': 'ISO/IEC 27001 based on IT-Grundschutz',
	'901.3': 'Codes of conduct under Art. 40 GDPR',
	'901.4': 'Other (name it):',

	'902.1': 'Principles relating to processing of personal data (Art. 5 GDPR)',
	'902.2': 'Lawfulness of processing (Arts. 6–11 GDPR)',
	'902.3': 'Rights of the data subject (Arts. 12–23 GDPR)',
	'902.4': 'Security of processing (Arts. 25, 32, 33, 34, 35 GDPR)',
	'902.5': 'Processing in third countries (Arts. 44–50 GDPR)',
	'902.6': 'Documentation duties (Arts. 5, 28, 30, 33, 37 GDPR)'
};

const translate = (table: Record<string, string>, de: string, key: string): Localized => ({
	de,
	en: table[key] ?? de
});

/** a question's wording in both languages */
export const questionText = (question: Question): Localized =>
	translate(QUESTIONS_EN, question.text, question.ref);

/** a sub-area's title in both languages */
export const groupTitle = (group: Group): Localized => translate(GROUPS_EN, group.title, group.ref);

/** a question's lead-in in both languages */
export const questionHelp = (help: string): Localized => translate(HELP_EN, help, help);
