import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { describe, expect, it } from "vitest";

/** Folders each layer may import from, besides itself. Imports never point up. */
const ALLOWED: Record<string, string[]> = {
	config: [],
	infrastructure: ["config", "generated"],
	common: ["config", "generated", "infrastructure"],
	shared: ["config", "generated", "infrastructure", "common"],
	modules: ["config", "generated", "infrastructure", "common", "shared"],
};

const RELATIVE_IMPORT = /(?:\bfrom|\bimport|\bimport\()\s*["'](\.[^"']*)["']/g;

function violations(layer: string): string[] {
	return readdirSync(join(__dirname, layer), { recursive: true })
		.map((file) => join(__dirname, layer, String(file)))
		.filter((file) => file.endsWith(".ts"))
		.flatMap((file) =>
			[...readFileSync(file, "utf8").matchAll(RELATIVE_IMPORT)]
				.map(([, path]) => relative(__dirname, resolve(dirname(file), path)))
				.filter((target) => {
					const top = target.split(sep)[0];
					return top !== layer && !ALLOWED[layer].includes(top);
				})
				.map((target) => `${relative(__dirname, file)} imports ${target}`),
		);
}

describe("folder layers", () => {
	it.each(
		Object.keys(ALLOWED),
	)("%s imports only from allowed layers", (layer) => {
		expect(violations(layer)).toEqual([]);
	});
});
