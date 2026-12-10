// Typical duration and dependencies of each roadmap step, used to schedule plans automatically.
// Durations are for a national program; plans can apply a pace factor (e.g. 0.5 for a single organization).
// A dependency only applies when both steps are part of the roadmap.

export interface StepScheduleInfo {
  durationMonths: number;
  dependsOn: string[];
}

export const STRATEGY = 'Develop a national strategy for promoting SNOMED CT adoption';
export const POLICY = 'Identify requirements of policy changes';
export const IMPACTFUL_PROJECTS = 'Identify impactful national projects';
export const QUICK_WINS = 'Identify quick wins and low hanging fruit projects';
export const CHAMPIONS = 'Onboard influencers / champions';
export const DATA_MODELS = 'Data models';
export const CODE_SYSTEMS = 'Code systems';
export const BINDING = 'Terminology binding';
export const TRANSLATION = 'Translation';
export const MAPS = 'Maps';
export const EXTENSION = 'National SNOMED CT extension';
export const QUALITY = 'Quality framework';
export const TERMINOLOGY_SERVER = 'Shared terminology server';
export const SHARED_EHR = 'Shared EHR and clinical registries';
export const INTEROPERABILITY = 'National interoperability platform';
export const NRC = 'National release center';
export const EDUCATION = 'National education and training services';
export const SPONSORS = 'Engage financial sponsors';
export const CLINICIANS = 'Engage clinicians';
export const SOFTWARE = 'Engage software specialists';
export const RESEARCH = 'Engage with the research community';
export const STAKEHOLDERS = 'Engage other stakeholders';

export const stepSchedule: { [step: string]: StepScheduleInfo } = {
  [STRATEGY]:           { durationMonths: 4, dependsOn: [] },
  [POLICY]:             { durationMonths: 3, dependsOn: [STRATEGY] },
  [IMPACTFUL_PROJECTS]: { durationMonths: 3, dependsOn: [STRATEGY] },
  [QUICK_WINS]:         { durationMonths: 2, dependsOn: [STRATEGY] },
  [CHAMPIONS]:          { durationMonths: 4, dependsOn: [QUICK_WINS] },
  [SPONSORS]:           { durationMonths: 3, dependsOn: [STRATEGY] },
  [STAKEHOLDERS]:       { durationMonths: 4, dependsOn: [STRATEGY] },
  [NRC]:                { durationMonths: 6, dependsOn: [STRATEGY, SPONSORS] },
  [TERMINOLOGY_SERVER]: { durationMonths: 4, dependsOn: [NRC] },
  [EDUCATION]:          { durationMonths: 6, dependsOn: [NRC] },
  [CODE_SYSTEMS]:       { durationMonths: 3, dependsOn: [POLICY] },
  [DATA_MODELS]:        { durationMonths: 6, dependsOn: [IMPACTFUL_PROJECTS] },
  [BINDING]:            { durationMonths: 6, dependsOn: [DATA_MODELS, CODE_SYSTEMS, TERMINOLOGY_SERVER] },
  [MAPS]:               { durationMonths: 6, dependsOn: [CODE_SYSTEMS, POLICY] },
  [TRANSLATION]:        { durationMonths: 9, dependsOn: [NRC] },
  [EXTENSION]:          { durationMonths: 6, dependsOn: [NRC, BINDING] },
  [QUALITY]:            { durationMonths: 4, dependsOn: [BINDING] },
  [SHARED_EHR]:         { durationMonths: 9, dependsOn: [BINDING] },
  [INTEROPERABILITY]:   { durationMonths: 9, dependsOn: [DATA_MODELS, TERMINOLOGY_SERVER] },
  [CLINICIANS]:         { durationMonths: 6, dependsOn: [IMPACTFUL_PROJECTS, QUICK_WINS] },
  [SOFTWARE]:           { durationMonths: 6, dependsOn: [IMPACTFUL_PROJECTS, QUICK_WINS] },
  [RESEARCH]:           { durationMonths: 4, dependsOn: [IMPACTFUL_PROJECTS] },
};

/** Duration used for steps without schedule information, such as custom steps. */
export const DEFAULT_STEP_DURATION_MONTHS = 3;
