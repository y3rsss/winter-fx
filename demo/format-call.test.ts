import { describe, expect, test } from "vitest";
import { formatCall } from "./format-call.ts";

const SNOW_DEFAULTS = { shape: "dot", amount: 1, speed: 1, size: 1 };

describe("formatCall", () => {
	test("calls with nothing when no setting is given", () => {
		expect(formatCall("garland", {}, {})).toBe("garland()");
	});
	test("leaves out settings without a value", () => {
		expect(
			formatCall("garland", { colors: undefined, zIndex: undefined }, {}),
		).toBe("garland()");
	});
	test("leaves out an empty field even when its setting has a default", () => {
		expect(formatCall("snow", { amount: undefined }, SNOW_DEFAULTS)).toBe(
			"snow()",
		);
	});
	test("leaves out settings at their default", () => {
		expect(
			formatCall(
				"snow",
				{ shape: "dot", amount: 1, speed: 1, size: 1 },
				SNOW_DEFAULTS,
			),
		).toBe("snow()");
	});
	test("shows a changed number", () => {
		expect(
			formatCall("snow", { shape: "dot", amount: 2, speed: 1 }, SNOW_DEFAULTS),
		).toBe("snow({ amount: 2 })");
	});
	test("shows text in quotes", () => {
		expect(formatCall("snow", { shape: "crystal" }, SNOW_DEFAULTS)).toBe(
			'snow({ shape: "crystal" })',
		);
	});
	test("shows a list of colors", () => {
		expect(formatCall("garland", { colors: ["#ff4d4d", "#ffffff"] }, {})).toBe(
			'garland({ colors: ["#ff4d4d", "#ffffff"] })',
		);
	});
	test("shows a setting without a default once it's given", () => {
		expect(formatCall("frost", { size: 1, zIndex: 10000 }, { size: 1 })).toBe(
			"frost({ zIndex: 10000 })",
		);
	});
	test("joins several settings in the order they were given", () => {
		expect(
			formatCall(
				"snow",
				{
					shape: "crystal",
					amount: 2,
					speed: 1,
					color: "var(--brand)",
					zIndex: 5,
				},
				SNOW_DEFAULTS,
			),
		).toBe(
			'snow({ shape: "crystal", amount: 2, color: "var(--brand)", zIndex: 5 })',
		);
	});
	test("shows 0 instead of leaving it out", () => {
		expect(formatCall("snow", { amount: 0 }, SNOW_DEFAULTS)).toBe(
			"snow({ amount: 0 })",
		);
	});
	test("shows text typed where a number goes, even when it reads like the default", () => {
		expect(formatCall("snow", { amount: "1" }, SNOW_DEFAULTS)).toBe(
			'snow({ amount: "1" })',
		);
	});
});
