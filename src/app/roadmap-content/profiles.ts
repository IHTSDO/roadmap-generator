// Starting profiles (who is writing the roadmap and how far along they are) and the
// plan templates recommended for each profile.
import {
  BINDING, CHAMPIONS, CLINICIANS, CODE_SYSTEMS, DATA_MODELS, EDUCATION, EXTENSION, IMPACTFUL_PROJECTS,
  INTEROPERABILITY, MAPS, NRC, POLICY, QUALITY, QUICK_WINS, RESEARCH, SHARED_EHR, SOFTWARE, SPONSORS,
  STAKEHOLDERS, STRATEGY, TERMINOLOGY_SERVER, TRANSLATION
} from './step-schedule';

export interface OrganizationType {
  id: string;
  title: string;
  description: string;
}

export interface Maturity {
  id: string;
  title: string;
  description: string;
}

export interface PlanTemplate {
  id: string;
  title: string;
  description: string;
  /** Length of the roadmap timeframe. */
  durationMonths: number;
  /** Multiplier applied to the typical (national) step durations. */
  pace: number;
  steps: string[];
  /** Step added only when the user says a translation of SNOMED CT is needed. */
  translationStep?: boolean;
  background: string;
  visions: string[];
  goals: string[];
  closing: string;
  /** Profiles (organization type + maturity) this plan is recommended for. */
  recommendedFor: { organizationType: string, maturity: string[] }[];
}

export const organizationTypes: OrganizationType[] = [
  {
    id: 'member-country',
    title: 'SNOMED International Member country',
    description: 'A national body of a Member country, usually operating or setting up a National Release Center (NRC).'
  },
  {
    id: 'non-member-country',
    title: 'Country that is not yet a Member',
    description: 'A ministry of health or national eHealth agency evaluating SNOMED CT and membership.'
  },
  {
    id: 'region',
    title: 'Region, state or province',
    description: 'A sub-national health authority coordinating several healthcare organizations.'
  },
  {
    id: 'health-organization',
    title: 'Healthcare organization',
    description: 'A hospital, health system, clinic network or registry implementing SNOMED CT in its own systems.'
  },
  {
    id: 'vendor',
    title: 'Software vendor',
    description: 'A company adding SNOMED CT support to clinical software products.'
  },
];

export const maturities: Maturity[] = [
  { id: 'starting', title: 'Getting started', description: 'SNOMED CT is not in use yet; the focus is on strategy and foundations.' },
  { id: 'piloting', title: 'Piloting', description: 'Some early projects or pilots use SNOMED CT.' },
  { id: 'scaling', title: 'Scaling up', description: 'SNOMED CT is in use and the goal is wider adoption and better data use.' },
];

export const planTemplates: PlanTemplate[] = [
  {
    id: 'national-foundation',
    title: 'National foundation (3 years)',
    description: 'Sets up the national strategy, release center, terminology services and first implementations.',
    durationMonths: 36,
    pace: 1,
    steps: [STRATEGY, POLICY, IMPACTFUL_PROJECTS, QUICK_WINS, SPONSORS, NRC, TERMINOLOGY_SERVER, EDUCATION,
      CODE_SYSTEMS, DATA_MODELS, BINDING, MAPS, QUALITY, CLINICIANS, SOFTWARE],
    translationStep: true,
    background: 'Long',
    visions: ['Better health', 'Continuity of care', 'Better information'],
    goals: ['Standardization of health record data', 'Data exchange', 'Clinician support', 'Population health'],
    closing: 'Long',
    recommendedFor: [{ organizationType: 'member-country', maturity: ['starting'] }],
  },
  {
    id: 'national-scale-up',
    title: 'National scale-up (2 years)',
    description: 'Extends existing implementations nationally, with an extension, quality framework and shared records.',
    durationMonths: 24,
    pace: 1,
    steps: [IMPACTFUL_PROJECTS, CHAMPIONS, EXTENSION, QUALITY, SHARED_EHR, INTEROPERABILITY, EDUCATION,
      CLINICIANS, SOFTWARE, RESEARCH, STAKEHOLDERS],
    translationStep: true,
    background: 'Long',
    visions: ['Better health', 'Continuity of care', 'Better information'],
    goals: ['Data exchange', 'Clinician support', 'Population health', 'Clinical research'],
    closing: 'Long',
    recommendedFor: [{ organizationType: 'member-country', maturity: ['piloting', 'scaling'] }],
  },
  {
    id: 'pre-membership',
    title: 'Readiness and membership (18 months)',
    description: 'Builds the case for SNOMED CT: strategy, policy, sponsors, stakeholders and first quick wins.',
    durationMonths: 18,
    pace: 1,
    steps: [STRATEGY, POLICY, SPONSORS, STAKEHOLDERS, IMPACTFUL_PROJECTS, QUICK_WINS, CODE_SYSTEMS, CHAMPIONS],
    background: 'Long',
    visions: ['Better health', 'Better information'],
    goals: ['Standardization of health record data', 'Data exchange'],
    closing: 'Short',
    recommendedFor: [{ organizationType: 'non-member-country', maturity: ['starting', 'piloting', 'scaling'] }],
  },
  {
    id: 'regional-program',
    title: 'Regional program (2 years)',
    description: 'Shared terminology services, data models and bindings for the organizations in a region.',
    durationMonths: 24,
    pace: 0.75,
    steps: [IMPACTFUL_PROJECTS, QUICK_WINS, TERMINOLOGY_SERVER, DATA_MODELS, CODE_SYSTEMS, BINDING, MAPS,
      QUALITY, CLINICIANS, SOFTWARE, EDUCATION],
    translationStep: true,
    background: 'Short',
    visions: ['Continuity of care', 'Better information'],
    goals: ['Standardization of health record data', 'Data exchange', 'Clinician support'],
    closing: 'Short',
    recommendedFor: [{ organizationType: 'region', maturity: ['starting', 'piloting', 'scaling'] }],
  },
  {
    id: 'organization-pilot',
    title: 'Organization pilot (12 months)',
    description: 'A first SNOMED CT implementation in one organization, from quick wins to quality checks.',
    durationMonths: 12,
    pace: 0.5,
    steps: [QUICK_WINS, CHAMPIONS, CODE_SYSTEMS, DATA_MODELS, BINDING, MAPS, QUALITY, CLINICIANS, SOFTWARE],
    background: 'Short',
    visions: ['Better health', 'Better information'],
    goals: ['Standardization of health record data', 'Clinician support'],
    closing: 'Short',
    recommendedFor: [{ organizationType: 'health-organization', maturity: ['starting'] }],
  },
  {
    id: 'organization-expansion',
    title: 'Organization expansion (18 months)',
    description: 'Extends SNOMED CT across departments, shared records, registries and research use.',
    durationMonths: 18,
    pace: 0.5,
    steps: [IMPACTFUL_PROJECTS, BINDING, MAPS, QUALITY, SHARED_EHR, CLINICIANS, SOFTWARE, RESEARCH],
    background: 'Short',
    visions: ['Continuity of care', 'Better information'],
    goals: ['Data exchange', 'Clinician support', 'Clinical research'],
    closing: 'Short',
    recommendedFor: [{ organizationType: 'health-organization', maturity: ['piloting', 'scaling'] }],
  },
  {
    id: 'vendor-enablement',
    title: 'Product enablement (12 months)',
    description: 'Adds SNOMED CT to a software product: data models, bindings, maps and terminology services.',
    durationMonths: 12,
    pace: 0.5,
    steps: [DATA_MODELS, CODE_SYSTEMS, TERMINOLOGY_SERVER, BINDING, MAPS, QUALITY, SOFTWARE, CLINICIANS],
    background: 'Short',
    visions: ['Better information'],
    goals: ['Standardization of health record data', 'Data exchange', 'Clinician support'],
    closing: 'Short',
    recommendedFor: [{ organizationType: 'vendor', maturity: ['starting', 'piloting', 'scaling'] }],
  },
];

export function recommendedPlan(organizationType: string, maturity: string): PlanTemplate {
  return planTemplates.find(plan => plan.recommendedFor.some(r =>
    r.organizationType === organizationType && r.maturity.includes(maturity))) || planTemplates[0];
}
