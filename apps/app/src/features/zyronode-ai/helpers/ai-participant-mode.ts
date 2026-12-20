import type { AiParticipantMode } from '../types/ai-participant.types';

/**
 * Derive the AI participant mode from settings.
 * For an older backend that does not send `participation_mode`:
 * answers on + Human-first = Human-first, answers on = AI-first,
 * answers off + tools on = AI-assisted, both off = off.
 */
export function deriveAiParticipantMode(
  aiAnswersEnabled: boolean,
  humanFirst: boolean,
): AiParticipantMode {
  if (aiAnswersEnabled) {
    return humanFirst ? 'human_first' : 'ai_first';
  }
  return 'off';
}