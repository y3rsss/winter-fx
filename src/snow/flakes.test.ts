import { describe, expect, test } from "vitest";
import { createCrystal } from "./crystals.ts";
import {
	BACK,
	createFlake,
	createFlakes,
	elapsedSeconds,
	type Flake,
	FRONT,
	flakeCount,
	type Look,
	MIDDLE,
	moveFlake,
	resizeFlakes,
	swayOffset,
} from "./flakes.ts";

const bounds = { width: 1000, height: 800 };
const DOTS: Look = { shape: "dot", size: 1 };
const CRYSTALS: Look = { shape: "crystal", size: 1 };
const base: Flake = {
	x: 0,
	y: 0,
	radius: 2,
	speed: 50,
	layer: BACK,
	phase: 0,
	swaySpeed: 1,
};

describe("flakeCount", () => {
	test("fills a desktop screen", () => {
		expect(flakeCount({ width: 1920, height: 1080 }, 1)).toBe(391);
	});
	test("fills a phone screen", () => {
		expect(flakeCount({ width: 390, height: 844 }, 1)).toBe(62);
	});
	test("doubles the flakes with amount 2", () => {
		expect(flakeCount({ width: 1920, height: 1080 }, 2)).toBe(782);
	});
	test("gives no flakes on an empty screen", () => {
		expect(flakeCount({ width: 0, height: 0 }, 1)).toBe(0);
	});
});

describe("createFlake", () => {
	test("makes a back flake at the top left when random gives 0", () => {
		expect(createFlake(bounds, DOTS, () => 0)).toEqual({
			x: 0,
			y: 0,
			radius: 1,
			speed: 20,
			layer: BACK,
			phase: 0,
			swaySpeed: 0.5,
		});
	});
	test("makes a front flake when random gives 0.99", () => {
		const flake = createFlake(bounds, DOTS, () => 0.99);
		expect(flake.layer).toBe(FRONT);
		expect(flake.radius).toBeCloseTo(3.985);
		expect(flake.x).toBe(990);
		expect(flake.y).toBe(792);
	});
	test.each([
		{ pick: 0.49, name: "back", layer: BACK },
		{ pick: 0.5, name: "middle", layer: MIDDLE },
		{ pick: 0.79, name: "middle", layer: MIDDLE },
		{ pick: 0.8, name: "front", layer: FRONT },
	])("random $pick gives a $name flake", ({ pick, layer }) => {
		expect(createFlake(bounds, DOTS, () => pick).layer).toBe(layer);
	});
	test("makes a crystal flake when the shape is crystal", () => {
		expect(createFlake(bounds, CRYSTALS, () => 0)).toEqual({
			x: 0,
			y: 0,
			radius: 1,
			speed: 20,
			layer: BACK,
			phase: 0,
			swaySpeed: 1.25,
			crystal: createCrystal(1, () => 0),
		});
	});
	test("sways a crystal 1.25 to 2.5 radians a second", () => {
		expect(createFlake(bounds, CRYSTALS, () => 0.99).swaySpeed).toBeCloseTo(
			2.4875,
		);
	});
	test("sizes the crystal by its flake", () => {
		const flake = createFlake(bounds, CRYSTALS, () => 0.99);
		expect(flake.crystal).toEqual(createCrystal(flake.radius, () => 0.99));
	});
	test("makes the flake twice as wide at size 2", () => {
		expect(createFlake(bounds, { shape: "dot", size: 2 }, () => 0).radius).toBe(
			2,
		);
		expect(
			createFlake(bounds, { shape: "dot", size: 2 }, () => 0.99).radius,
		).toBeCloseTo(7.97);
	});
	test("changes only the width with the size", () => {
		const flake = createFlake(bounds, DOTS, () => 0.99);
		expect(createFlake(bounds, { shape: "dot", size: 3 }, () => 0.99)).toEqual({
			...flake,
			radius: expect.closeTo(flake.radius * 3),
		});
	});
	test("sizes the crystal by its bigger flake", () => {
		const flake = createFlake(
			bounds,
			{ shape: "crystal", size: 2 },
			() => 0.99,
		);
		expect(flake.radius).toBeCloseTo(7.97);
		expect(flake.crystal).toEqual(createCrystal(flake.radius, () => 0.99));
	});
});

describe("createFlakes", () => {
	test("makes no flakes for count 0", () => {
		expect(createFlakes(0, bounds, DOTS, () => 0)).toEqual([]);
	});
	test("makes count flakes", () => {
		const flake = createFlake(bounds, DOTS, () => 0);
		expect(createFlakes(3, bounds, DOTS, () => 0)).toEqual([
			flake,
			flake,
			flake,
		]);
	});
	test("makes them in the shape it was given", () => {
		const flake = createFlake(bounds, CRYSTALS, () => 0);
		expect(createFlakes(2, bounds, CRYSTALS, () => 0)).toEqual([flake, flake]);
	});
	test("makes them at the size it was given", () => {
		const look: Look = { shape: "dot", size: 2 };
		expect(createFlakes(2, bounds, look, () => 0)[1]?.radius).toBe(2);
	});
});

describe("swayOffset", () => {
	test("is 0 at phase 0", () => {
		expect(swayOffset({ ...base, phase: 0 })).toBe(0);
	});
	test("is 8 at the top of the swing", () => {
		expect(swayOffset({ ...base, phase: Math.PI / 2 })).toBe(8);
	});
	test("moves smoothly between", () => {
		expect(swayOffset({ ...base, phase: Math.PI / 4 })).toBeCloseTo(5.657);
	});
	test("sways a crystal by its own sway instead", () => {
		const crystal = { ...createCrystal(2, () => 0), sway: 12 };
		expect(swayOffset({ ...base, phase: Math.PI / 2, crystal })).toBe(12);
	});
});

describe("elapsedSeconds", () => {
	test("is 0 on the first frame", () => {
		expect(elapsedSeconds(undefined, 500)).toBe(0);
	});
	test("turns milliseconds into seconds", () => {
		expect(elapsedSeconds(1000, 1016)).toBeCloseTo(0.016);
	});
	test("is never more than 0.1 seconds", () => {
		expect(elapsedSeconds(0, 60000)).toBe(0.1);
	});
});

describe("moveFlake", () => {
	test("falls by its speed times the seconds", () => {
		expect(
			moveFlake({ ...base, y: 100 }, 0.5, 1, bounds, DOTS, () => 0.5),
		).toEqual({
			...base,
			y: 125,
			phase: 0.5,
		});
	});
	test("falls twice as fast with speedFactor 2", () => {
		expect(
			moveFlake({ ...base, y: 100 }, 0.5, 2, bounds, DOTS, () => 0.5),
		).toEqual({
			...base,
			y: 150,
			phase: 0.5,
		});
	});
	test("comes back just above the top after falling past the bottom", () => {
		const moved = moveFlake(
			{ ...base, y: 805 },
			0.5,
			1,
			bounds,
			DOTS,
			() => 0.5,
		);
		expect(moved.y).toBe(-2);
		expect(moved.x).toBe(500);
	});
	test("keeps a crystal while it falls", () => {
		const flake = { ...base, y: 100, crystal: createCrystal(2, () => 0) };
		expect(moveFlake(flake, 0.5, 1, bounds, CRYSTALS, () => 0.5)).toEqual({
			...flake,
			y: 125,
			phase: 0.5,
		});
	});
	test("comes back as a crystal in the crystal shape", () => {
		const moved = moveFlake(
			{ ...base, y: 805 },
			0.5,
			1,
			bounds,
			CRYSTALS,
			() => 0.5,
		);
		expect(moved.crystal).toEqual(createCrystal(moved.radius, () => 0.5));
	});
	test("comes back at its size, just above the top", () => {
		const moved = moveFlake(
			{ ...base, y: 805 },
			0.5,
			1,
			bounds,
			{ shape: "dot", size: 2 },
			() => 0.5,
		);
		expect(moved.radius).toBe(4);
		expect(moved.y).toBe(-4);
	});
});

describe("resizeFlakes", () => {
	test("keeps the first flakes when the screen gets smaller", () => {
		const flakes = [
			{ ...base, x: 1 },
			{ ...base, x: 2 },
			{ ...base, x: 3 },
		];
		expect(
			resizeFlakes(flakes, { width: 100, height: 106 }, 1, DOTS, () => 0.5),
		).toEqual([
			{ ...base, x: 1 },
			{ ...base, x: 2 },
		]);
	});
	test("adds flakes when the screen gets bigger", () => {
		expect(
			resizeFlakes([], { width: 1920, height: 1080 }, 1, DOTS, Math.random)
				.length,
		).toBe(391);
	});
	test("moves a flake past the right edge back inside", () => {
		const resized = resizeFlakes(
			[
				{ ...base, x: 1500 },
				{ ...base, x: 300 },
			],
			bounds,
			1,
			DOTS,
			() => 0.5,
		);
		expect(resized.slice(0, 2)).toEqual([
			{ ...base, x: 500 },
			{ ...base, x: 300 },
		]);
	});
	test("counts a flake exactly at the edge as outside", () => {
		const resized = resizeFlakes(
			[{ ...base, x: 1000 }],
			bounds,
			1,
			DOTS,
			() => 0.5,
		);
		expect(resized[0]?.x).toBe(500);
	});
	test("adds new flakes in the shape it was given", () => {
		const resized = resizeFlakes([], bounds, 1, CRYSTALS, () => 0.5);
		expect(resized[0]?.crystal).toBeDefined();
	});
	test("adds new flakes at the size it was given", () => {
		const resized = resizeFlakes(
			[],
			bounds,
			1,
			{ shape: "dot", size: 2 },
			() => 0.5,
		);
		expect(resized[0]?.radius).toBe(4);
	});
});
