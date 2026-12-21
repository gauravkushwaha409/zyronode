/**
 * Constants for the AI auto-reply pipeline (queue + worker).
 */

/** BullMQ queue for AI auto-reply jobs. */
export const AI_REPLY_QUEUE_NAME = "ai-reply";

/** Job fired when a visitor sends a message. */
export const AI_REPLY_JOB = "auto-reply";

/** Number of retry attempts for failed jobs. */
export const AI_REPLY_JOB_ATTEMPTS = 3;

/** Backoff delay for job retries in milliseconds. */
export const AI_REPLY_JOB_RETRY_DELAY_MS = 5000;

/**
 * Reply posted when the knowledge base has nothing relevant to the visitor's
 * question — honest handoff instead of an ungrounded guess.
 */
export const AI_HANDOFF_COPY =
	"I don't have that information — a teammate will follow up shortly.";
