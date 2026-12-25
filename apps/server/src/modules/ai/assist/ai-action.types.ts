export const AI_ACTIONS = [
	"fix_grammar",
	"rephrase",
	"elaborate",
	"friendly",
	"formal",
] as const;

export type AiAction = (typeof AI_ACTIONS)[number];
