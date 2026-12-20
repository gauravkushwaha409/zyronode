export const AI_PARTICIPANT_MODES = ['ai_first', 'human_first', 'off'] as const;

export type AiParticipantMode = (typeof AI_PARTICIPANT_MODES)[number];

/** The modes an admin can pick; "AI off" is only ever shown. */
export type SelectableAiParticipantMode = Exclude<AiParticipantMode, 'off'>;