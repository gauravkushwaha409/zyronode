import { JwtService } from "@nestjs/jwt";
import { describe, expect, it } from "vitest";
import { resolveSocketUser } from "./socket-user";

const jwt = new JwtService({ secret: "test" });
const login = jwt.sign({ id: "user-1" });
const admin = jwt.sign({ id: "admin-1", scope: "admin" });

const resolve = (auth: object, headers: object = {}) =>
	resolveSocketUser(jwt, { handshake: { auth, headers } } as never);

const AGENT = { id: "user-1", type: "AGENT" };
const VISITOR = { type: "VISITOR" };

describe("resolveSocketUser", () => {
	it.each([
		["a token", { token: login }, {}, AGENT],
		["a Bearer header", {}, { authorization: `Bearer ${login}` }, AGENT],
		[
			"the agent app with a login cookie",
			{ type: "AGENT", token: null },
			{ cookie: `a=b; access=${login}` },
			AGENT,
		],
		["the agent app without a login", { type: "AGENT" }, {}, VISITOR],
		[
			"a widget whose browser has a login cookie",
			{},
			{ cookie: `access=${login}` },
			VISITOR,
		],
		["an admin token", { token: admin }, {}, VISITOR],
		["an invalid token", { token: "nope" }, {}, VISITOR],
	])("%s", async (_name, auth, headers, expected) => {
		expect(await resolve(auth, headers)).toEqual(expected);
	});
});
