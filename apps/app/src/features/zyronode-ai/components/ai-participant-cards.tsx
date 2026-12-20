import {
  Alert,
  Button,
  Input,
  Label,
  RadioGroup,
  RadioGroupItem,
  Skeleton,
  Typography,
} from '@package/ui';
import {
  HUMAN_FIRST_WAIT_HINT,
  HUMAN_FIRST_WAIT_LABEL,
  AI_PARTICIPANT_HINT,
  AI_PARTICIPANT_LOAD_ERROR_COPY,
  AI_PARTICIPANT_MASTER_OFF_COPY,
  AI_PARTICIPANT_OFF_COPY,
  AI_PARTICIPANT_OFF_TITLE,
  AI_PARTICIPANT_OPTIONS,
  AI_PARTICIPANT_TITLE,
} from '../constants/ai-participant.constants';
import type { SelectableAiParticipantMode } from '../types/ai-participant.types';
import type { AiParticipantMode } from '../types/ai-participant.types';

const CARD_CLASS =
  'flex flex-col gap-5 rounded-[12px] border border-gray-100 bg-white-base p-5';

export const HUMAN_FIRST_WAIT_ID = 'agent-human-first-wait';

/**
 * Behavior → AI Participant. The selected card is the mode the Overview
 * switches give (plus Human-first); "AI off" selects no card. The wait field
 * shows only for Human-first. Nothing saves here: the page's Save writes the
 * switches first, then the behaviour group.
 */
export function AiParticipantCards({
  loadState,
  onRetry,
  retrying,
  mode,
  onModeChange,
  wait,
  onWaitChange,
  modeError,
  waitError,
  disabled,
  masterOff,
}: {
  /** The AI switches the modes are built from. */
  loadState: 'loading' | 'error' | 'ready';
  onRetry: () => void;
  retrying: boolean;
  mode: AiParticipantMode;
  onModeChange: (mode: SelectableAiParticipantMode) => void;
  wait: string;
  onWaitChange: (wait: string) => void;
  modeError?: string | undefined;
  waitError?: string | undefined;
  disabled: boolean;
  /** Zyronode AI is switched off: the server refuses any area turned on. */
  masterOff: boolean;
}) {
  let body: React.ReactNode;
  if (loadState === 'error') {
    body = (
      <Alert
        level="error"
        role="alert"
        title={AI_PARTICIPANT_LOAD_ERROR_COPY}
        action={
          <Button
            variant="secondary"
            size="sm"
            className="w-auto"
            disabled={retrying}
            onClick={onRetry}
          >
            Retry
          </Button>
        }
      />
    );
  } else if (loadState === 'loading') {
    body = <Skeleton className="h-48 w-full rounded-[12px]" />;
  } else {
    const locked = disabled || masterOff;
    body = (
      <>
        {masterOff && (
          <Alert
            level="info"
            role="status"
            title={AI_PARTICIPANT_MASTER_OFF_COPY}
          />
        )}
        {mode === 'off' && (
          <Alert
            level="warning"
            role="status"
            title={AI_PARTICIPANT_OFF_TITLE}
            description={AI_PARTICIPANT_OFF_COPY}
          />
        )}
        <RadioGroup
          aria-label={AI_PARTICIPANT_TITLE}
          value={mode === 'off' ? '' : mode}
          disabled={locked}
          onValueChange={(value) =>
            onModeChange(value as SelectableAiParticipantMode)
          }
        >
          {AI_PARTICIPANT_OPTIONS.map((option) => {
            const id = `ai-participant-${option.mode}`;
            return (
              <div
                key={option.mode}
                className="flex flex-col gap-4 rounded-[12px] border border-gray-200 bg-white-base p-4 has-[[aria-checked=true]]:border-primary-600"
              >
                <Label
                  htmlFor={id}
                  className="flex cursor-pointer items-start gap-3"
                >
                  <RadioGroupItem
                    id={id}
                    value={option.mode}
                    className="mt-0.5"
                  />
                  <span className="flex flex-col gap-1">
                    <Typography.T4
                      weight="medium"
                      className="block text-gray-950"
                    >
                      {option.title}
                    </Typography.T4>
                    <Typography.T5 className="block font-normal text-gray-500">
                      {option.description}
                    </Typography.T5>
                  </span>
                </Label>
                {option.mode === 'human_first' && mode === 'human_first' && (
                  <div className="flex flex-col gap-1.5 pl-7">
                    <label htmlFor={HUMAN_FIRST_WAIT_ID}>
                      <Typography.T4 weight="medium" className="text-gray-900">
                        {HUMAN_FIRST_WAIT_LABEL}
                      </Typography.T4>
                    </label>
                    <Input
                      id={HUMAN_FIRST_WAIT_ID}
                      inputMode="numeric"
                      className="max-w-40"
                      value={wait}
                      disabled={locked}
                      aria-invalid={!!waitError}
                      onChange={(event) => onWaitChange(event.target.value)}
                    />
                    {waitError ? (
                      <Typography.T5 role="alert" className="text-red-600">
                        {waitError}
                      </Typography.T5>
                    ) : (
                      <Typography.T5 className="text-gray-500">
                        {HUMAN_FIRST_WAIT_HINT}
                      </Typography.T5>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </RadioGroup>
        {modeError && (
          <Typography.T5 role="alert" className="text-red-600">
            {modeError}
          </Typography.T5>
        )}
      </>
    );
  }

  return (
    <section aria-label={AI_PARTICIPANT_TITLE} className={CARD_CLASS}>
      <div className="flex flex-col gap-1">
        <Typography.T3 weight="medium" className="text-gray-950">
          {AI_PARTICIPANT_TITLE}
        </Typography.T3>
        <Typography.T5 className="text-gray-500">
          {AI_PARTICIPANT_HINT}
        </Typography.T5>
      </div>
      {body}
    </section>
  );
}