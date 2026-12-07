import { describe, expect, it } from "vitest";
import { classifyPlanChange, type PlanInterval } from "../plan-variant";
import { plan } from "./fakes";

const pro = plan();
const starter = plan({
	id: "plan-starter",
	monthlyPrice: 10,
	annualPrice: 100,
	stripeMonthlyPriceId: "price_starter_m",
	stripeAnnualPriceId: "price_starter_y",
});

/* biome-ignore lint/suspicious/noExplicitAny: fake plan rows */
const at = (p: any, interval: PlanInterval) => ({ plan: p, interval });

describe("classifyPlanChange", () => {
	it("same plan monthly to annual is cycle_switched_to_annual", () => {
		expect(classifyPlanChange(at(pro, "monthly"), at(pro, "annually"))).toBe(
			"cycle_switched_to_annual",
		);
	});

	it("same plan annual to monthly is cycle_switch_to_monthly_applied", () => {
		expect(classifyPlanChange(at(pro, "annually"), at(pro, "monthly"))).toBe(
			"cycle_switch_to_monthly_applied",
		);
	});

	it("a cheaper plan is downgrade_applied", () => {
		expect(classifyPlanChange(at(pro, "monthly"), at(starter, "monthly"))).toBe(
			"downgrade_applied",
		);
	});

	it("a dearer plan is upgraded", () => {
		expect(classifyPlanChange(at(starter, "monthly"), at(pro, "monthly"))).toBe(
			"upgraded",
		);
	});

	it("compares monthly equivalents across intervals", () => {
		// Starter annual $100 is $8.33 a month, below Pro monthly $20.
		expect(classifyPlanChange(at(starter, "annually"), at(pro, "monthly"))).toBe(
			"upgraded",
		);
		expect(classifyPlanChange(at(pro, "monthly"), at(starter, "annually"))).toBe(
			"downgrade_applied",
		);
	});
});
