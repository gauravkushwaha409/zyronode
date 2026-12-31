export const MESSENGER_WEBHOOK_QUEUE = "messenger-webhook";

/** Delay before processing receipt-type events, so the customer sees the message first. */
export const RECEIPT_DELAY_MS = 2000;

/** How long a failed import job stays in BullMQ before being removed. */
export const FAILED_JOB_AGE_SECONDS = 7 * 24 * 60 * 60;
