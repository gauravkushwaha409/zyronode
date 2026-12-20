/** Values match the server's `AiParticipationMode` enum — no conversion needed. */
export const AI_PARTICIPANT_MODES = ["AI_FIRST", "HUMAN_FIRST", "OFF"] as const;

export type AiParticipantMode = (typeof AI_PARTICIPANT_MODES)[number];

/** The modes an admin can pick; "AI off" is only ever shown. */
export type SelectableAiParticipantMode = Exclude<AiParticipantMode, "OFF">;
