import { getCopy } from '../i18n';
import type { NeighborId, QuestRecord, SimDomainEventType } from './types';

export type TutorialQuestId =
  | 'TUT_1_SOLAR_DUST'
  | 'TUT_2_POWER_PANEL'
  | 'TUT_3_WATER_TAP'
  | 'TUT_4_GARDEN_CARE'
  | 'TUT_5_MAILBOX_COOP'
  | 'TUT_6_RV_CAB_TOWN'
  | 'TUT_7_RV_GALLEY_CARE'
  | 'TUT_8_BUNK_SLEEP';

export interface TutorialQuestDefinition {
  id: TutorialQuestId;
  stepNumber: number;
  neighborId: NeighborId;
  title: string;
  shortLabel: string;
  instruction: string;
  expectedBehavior: string;
  triggerEvents: SimDomainEventType[];
  rewardCashUsd: number;
  rewardSummary: string;
}

interface QuestMechanicsSpec {
  id: TutorialQuestId;
  stepNumber: number;
  neighborId: NeighborId;
  triggerEvents: SimDomainEventType[];
  rewardCashUsd: number;
}

const QUEST_SPECS: QuestMechanicsSpec[] = [
  { id: 'TUT_1_SOLAR_DUST', stepNumber: 1, neighborId: 'MATEO', triggerEvents: ['PANEL_CLEANED'], rewardCashUsd: 35 },
  {
    id: 'TUT_2_POWER_PANEL',
    stepNumber: 2,
    neighborId: 'KOJI',
    triggerEvents: ['APPLIANCE_TOGGLED', 'INVERTER_TOGGLED', 'INVERTER_RESET'],
    rewardCashUsd: 35,
  },
  { id: 'TUT_3_WATER_TAP', stepNumber: 3, neighborId: 'SAMIRA', triggerEvents: ['WATER_DRUNK'], rewardCashUsd: 25 },
  {
    id: 'TUT_4_GARDEN_CARE',
    stepNumber: 4,
    neighborId: 'SAMIRA',
    triggerEvents: ['BED_WATERED', 'CROP_PLANTED', 'CROP_HARVESTED'],
    rewardCashUsd: 35,
  },
  {
    id: 'TUT_5_MAILBOX_COOP',
    stepNumber: 5,
    neighborId: 'ELENA',
    triggerEvents: ['GIG_ACCEPTED', 'GIG_COMPLETED', 'ITEM_PURCHASED'],
    rewardCashUsd: 40,
  },
  { id: 'TUT_6_RV_CAB_TOWN', stepNumber: 6, neighborId: 'ELENA', triggerEvents: ['TOWN_RUN_COMPLETED'], rewardCashUsd: 45 },
  {
    id: 'TUT_7_RV_GALLEY_CARE',
    stepNumber: 7,
    neighborId: 'KOJI',
    triggerEvents: ['MEAL_COOKED', 'CROP_SNACK_EATEN', 'BATH_TAKEN', 'LEISURE_DONE'],
    rewardCashUsd: 40,
  },
  {
    id: 'TUT_8_BUNK_SLEEP',
    stepNumber: 8,
    neighborId: 'MATEO',
    triggerEvents: ['SLEPT_TO_MORNING', 'REST_TAKEN'],
    rewardCashUsd: 60,
  },
];

/**
 * Returns tutorial quests with live text from the active locale copy table (`src/i18n`).
 */
export function getTutorialQuests(): TutorialQuestDefinition[] {
  const questCopy = getCopy().quests;
  return QUEST_SPECS.map((spec) => ({
    ...spec,
    ...questCopy[spec.id],
  }));
}

export const TUTORIAL_QUESTS: TutorialQuestDefinition[] = getTutorialQuests();

export function createInitialTutorialRecords(claimedIds?: Set<string>): QuestRecord[] {
  return getTutorialQuests().map((q, idx) => ({
    id: q.id,
    title: q.title,
    status: idx === 0 ? 'ACTIVE' : 'LOCKED',
    stepIndex: idx,
    progress: 0,
    target: 1,
    rewardClaimed: claimedIds ? claimedIds.has(q.id) : false,
  }));
}
