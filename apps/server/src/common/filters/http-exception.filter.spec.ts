import {
	BadRequestException,
	UnprocessableEntityException,
} from "@nestjs/common";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpExceptionFilter } from "./http-exception.filter";

function run(exception: unknown) {
	let body: Record<string, unknown> = {};
	const response = {
		status: vi.fn().mockReturnThis(),
		json: vi.fn((b) => {
			body = b;
		}),
	};
	const host = {
		switchToHttp: () => ({ getResponse: () => response }),
	};
	vi.spyOn(console, "error").mockImplementation(() => {});
	new HttpExceptionFilter().catch(exception, host as never);
	return body;
}

describe("HttpExceptionFilter", () => {
	afterEach(() => vi.restoreAllMocks());

	it("forwards errors", () => {
		const errors = { code: "downgrade_over_limit", over_limit_features: [] };
		const body = run(
			new UnprocessableEntityException({
				message: "m",
				error_code: "downgrade_over_limit",
				errors,
			}),
		);
		expect(body.errors).toEqual(errors);
		expect(body.error_code).toBe("downgrade_over_limit");
	});

	it("omits errors for plain exceptions", () => {
		const body = run(new BadRequestException("x"));
		expect(body).not.toHaveProperty("errors");
	});
});
