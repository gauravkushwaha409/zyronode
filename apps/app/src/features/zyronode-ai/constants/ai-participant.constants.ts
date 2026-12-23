export const AI_PARTICIPANT_TITLE = "AI Participant";
export const AI_PARTICIPANT_HINT =
	"How should AI participate in conversations?";

// Save button constants
export const SAVE_CHANGES_COPY = "Save Changes";
export const SAVING_COPY = "Saving...";
export const UNSAVED_CHANGES_COPY = "Unsaved changes";
export const DISCARD_COPY = "Discard";

/** Card order follows Figma: AI-first, Human-first. */
export const AI_PARTICIPANT_OPTIONS = [
	{
		mode: "AI_FIRST",
		title: "AI-first",
		description: "AI responds to customers first and hands over when necessary.",
	},
	{
		mode: "HUMAN_FIRST",
		title: "Human-first",
		description:
			"Agents reply to customers first. If no agent replies within the wait, AI answers.",
	},
] as const;

export const AI_PARTICIPANT_OFF_TITLE = "AI off";
export const AI_PARTICIPANT_OFF_COPY =
	"AI answers customers and AI tools for agents are both off. Choose a mode to turn AI on.";
export const AI_PARTICIPANT_MASTER_OFF_COPY =
	"Zyronode AI is off. Turn it on in Overview to change how AI participates.";
export const AI_PARTICIPANT_LOAD_ERROR_COPY = "Couldn't load the AI switches.";

export const HUMAN_FIRST_WAIT_LABEL = "Wait for an agent (seconds)";
export const HUMAN_FIRST_WAIT_HINT =
	"If no agent replies within this time, AI answers. When nobody on the team is online, AI answers at once.";

export const GREETING_TITLE = "Greeting";
export const GREETING_SWITCH_LABEL = "Send a greeting";
export const GREETING_TEXT_LABEL = "Greeting text";
export const GREETING_TEXT_HINT =
	"Type {AI name} (or use Insert AI name) and it is replaced with the AI's name.";
export const INSERT_AI_NAME_COPY = "Insert AI name";

export const MASTER_AI_LABEL = "Zyronode AI";
export const MASTER_AI_HINT =
	"Turn Zyronode AI on or off for this organization.";
