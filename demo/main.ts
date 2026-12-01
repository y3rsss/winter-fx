import packageJson from "../package.json" with { type: "json" };
import {
	type FrostOptions,
	frost,
	type GarlandOptions,
	garland,
	type SnowOptions,
	type Stop,
	snow,
} from "../src/index.ts";
import { formatCall, type Settings } from "./format-call.ts";

function byId<T extends HTMLElement = HTMLElement>(id: string): T {
	const element = document.getElementById(id);
	if (element === null) throw new Error(`the playground has no #${id}`);
	return element as T;
}

function numberOrText(id: string): number | string | undefined {
	const text = byId<HTMLInputElement>(id).value.trim();
	if (text === "") return undefined;
	const number = Number(text);
	return Number.isNaN(number) ? text : number;
}

function textOf(id: string): string | undefined {
	const text = byId<HTMLInputElement>(id).value.trim();
	return text === "" ? undefined : text;
}

function listOf(id: string): string[] | undefined {
	const text = textOf(id);
	if (text === undefined) return undefined;
	const parts: string[] = [];
	let part = "";
	let depth = 0;
	for (const char of text) {
		if (char === "," && depth === 0) {
			parts.push(part.trim());
			part = "";
		} else {
			if (char === "(") depth += 1;
			if (char === ")") depth -= 1;
			part += char;
		}
	}
	parts.push(part.trim());
	return parts;
}

function radioOf(name: string): string {
	return (
		document.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)
			?.value ?? ""
	);
}

interface Effect {
	name: string;
	defaults: Settings;
	read: () => Settings;
	start: (settings: Settings) => Stop;
}

const SNOW: Effect = {
	name: "snow",
	defaults: { shape: "dot", amount: 1, speed: 1, size: 1, zIndex: 9999 },
	read: () => ({
		shape: radioOf("snow-shape"),
		amount: numberOrText("snow-amount"),
		speed: numberOrText("snow-speed"),
		size: numberOrText("snow-size"),
		color: textOf("snow-color"),
		zIndex: numberOrText("snow-zindex"),
	}),
	start: (settings) => snow(settings as SnowOptions),
};
const GARLAND: Effect = {
	name: "garland",
	defaults: { zIndex: 9999 },
	read: () => ({
		colors: listOf("garland-colors"),
		zIndex: numberOrText("garland-zindex"),
	}),
	start: (settings) => garland(settings as GarlandOptions),
};
const FROST: Effect = {
	name: "frost",
	defaults: { size: 1, zIndex: 9999 },
	read: () => ({
		size: numberOrText("frost-size"),
		color: textOf("frost-color"),
		zIndex: numberOrText("frost-zindex"),
	}),
	start: (settings) => frost(settings as FrostOptions),
};
const EFFECTS = [SNOW, GARLAND, FROST];

const running = new Map<string, Stop>();
const enabled = new Set(EFFECTS.map((effect) => effect.name));
const code = byId("code");

function renderCode(): void {
	const on = EFFECTS.filter((effect) => enabled.has(effect.name));
	if (on.length === 0) {
		code.textContent = "// Turn on an effect to see its code";
		return;
	}
	const names = on.map((effect) => effect.name).join(", ");
	const calls = on.map(
		(effect) => `${formatCall(effect.name, effect.read(), effect.defaults)};`,
	);
	code.textContent = `import { ${names} } from "winter-fx";\n\n${calls.join("\n")}`;
}

function apply(effect: Effect): void {
	running.get(effect.name)?.();
	running.delete(effect.name);
	const error = byId(`${effect.name}-error`);
	error.hidden = true;
	for (const input of document.querySelectorAll(
		`#${effect.name}-group .text-input`,
	)) {
		input.removeAttribute("aria-invalid");
		input.removeAttribute("aria-describedby");
	}
	if (enabled.has(effect.name)) {
		try {
			running.set(effect.name, effect.start(effect.read()));
		} catch (problem) {
			const message =
				problem instanceof Error
					? `${problem.name}: ${problem.message}`
					: String(problem);
			const text = error.querySelector("span");
			if (text === null) throw new Error(`#${error.id} has no message`);
			text.textContent = message;
			error.hidden = false;
			const setting = /setting "(\w+)/.exec(message)?.[1];
			if (setting !== undefined) {
				const field = document.getElementById(
					`${effect.name}-${setting.toLowerCase()}`,
				);
				field?.setAttribute("aria-invalid", "true");
				field?.setAttribute("aria-describedby", error.id);
			}
		}
	}
	byId(`${effect.name}-switch`).setAttribute(
		"aria-checked",
		String(enabled.has(effect.name)),
	);
	renderCode();
}

for (const effect of EFFECTS) {
	const group = byId(`${effect.name}-group`);
	byId(`${effect.name}-switch`).addEventListener("click", () => {
		if (enabled.has(effect.name)) enabled.delete(effect.name);
		else enabled.add(effect.name);
		apply(effect);
	});
	group.addEventListener("input", renderCode);
	group.addEventListener("change", () => apply(effect));
}

for (const slider of document.querySelectorAll<HTMLInputElement>(
	"input[type=range]",
)) {
	const output = document.querySelector(`output[for="${slider.id}"]`);
	if (output === null) throw new Error(`#${slider.id} has no output`);
	slider.addEventListener("input", () => {
		output.textContent = slider.value;
	});
}

function isDark(): boolean {
	const chosen = document.documentElement.style.colorScheme;
	return chosen === ""
		? matchMedia("(prefers-color-scheme: dark)").matches
		: chosen === "dark";
}

const colorProbe = byId("color-probe");

function hexOf(color: string): string | undefined {
	colorProbe.style.color = "";
	colorProbe.style.color = color;
	if (colorProbe.style.color === "") return undefined;
	const canvas = document.createElement("canvas").getContext("2d");
	if (canvas === null) throw new Error("the playground needs a 2D canvas");
	canvas.fillStyle = getComputedStyle(colorProbe).color;
	return canvas.fillStyle.startsWith("#") ? canvas.fillStyle : undefined;
}

const colorFields = [
	...document.querySelectorAll<HTMLElement>("[data-color]"),
].map((field) => {
	const swatch = field.querySelector<HTMLInputElement>(".swatch");
	const { light, dark, color } = field.dataset;
	if (swatch === null || !light || !dark || !color) {
		throw new Error("a color field is missing its swatch or data");
	}
	return { swatch, light, dark, text: byId<HTMLInputElement>(color) };
});

function showSwatches(): void {
	for (const { swatch, light, dark, text } of colorFields) {
		const color = text.value.trim();
		const hex = color === "" ? (isDark() ? dark : light) : hexOf(color);
		if (hex !== undefined) swatch.value = hex;
	}
}

for (const { swatch, text } of colorFields) {
	swatch.addEventListener("input", () => {
		text.value = swatch.value;
	});
	text.addEventListener("change", showSwatches);
}

const CLASSIC = ["#ff4d4d", "#ffcc33", "#4cd964", "#4da6ff"];
const PRESETS = [
	{ name: "Classic", colors: [] },
	{ name: "Warm", colors: ["#ffd98a"] },
	{ name: "Ice", colors: ["#bfe3ff", "#7fb8ff", "#ffffff"] },
	{ name: "Candy", colors: ["#ff4d4d", "#ffffff"] },
];
const garlandColors = byId<HTMLInputElement>("garland-colors");
const presetButtons: HTMLButtonElement[] = [];

function markPreset(): void {
	for (const [index, button] of presetButtons.entries()) {
		const colors = PRESETS[index]?.colors.join(", ");
		button.setAttribute(
			"aria-pressed",
			String(colors === garlandColors.value.trim()),
		);
	}
}

for (const preset of PRESETS) {
	const button = document.createElement("button");
	button.type = "button";
	button.className = "preset";
	const dots = document.createElement("span");
	dots.className = "dots";
	dots.setAttribute("aria-hidden", "true");
	for (const color of preset.colors.length === 0 ? CLASSIC : preset.colors) {
		const dot = document.createElement("i");
		dot.style.background = color;
		dots.append(dot);
	}
	button.append(dots, preset.name);
	button.addEventListener("click", () => {
		garlandColors.value = preset.colors.join(", ");
		markPreset();
		apply(GARLAND);
	});
	presetButtons.push(button);
	byId("garland-presets").append(button);
}
garlandColors.addEventListener("input", markPreset);
markPreset();

const themeButton = byId("theme");
const themeIcon = themeButton.querySelector("use");
if (themeIcon === null) throw new Error("#theme has no icon");

const showTheme = (): void => {
	const label = isDark() ? "Light theme" : "Dark theme";
	themeButton.setAttribute("aria-label", label);
	themeButton.title = label;
	themeIcon.setAttribute("href", isDark() ? "#i-sun" : "#i-moon");
	showSwatches();
};

themeButton.addEventListener("click", () => {
	document.documentElement.style.colorScheme = isDark() ? "light" : "dark";
	showTheme();
});
matchMedia("(prefers-color-scheme: dark)").addEventListener(
	"change",
	showTheme,
);
showTheme();

const backdrop = byId("backdrop");
const modalHost = byId("modal-host");
const contextSwitch = byId("context-switch");
const closeButton = byId("close-modal");
const pageError = byId("page-error");
const zIndexFields = [
	{ input: byId<HTMLInputElement>("header-zindex"), target: byId("page-head") },
	{ input: byId<HTMLInputElement>("modal-zindex"), target: backdrop },
];
let opener: HTMLElement | undefined;

function applyPage(): void {
	let allValid = true;
	for (const { input, target } of zIndexFields) {
		const text = input.value.trim();
		if (/^(-?\d+)?$/.test(text)) {
			target.style.zIndex = text;
			input.removeAttribute("aria-invalid");
			input.removeAttribute("aria-describedby");
		} else {
			allValid = false;
			input.setAttribute("aria-invalid", "true");
			input.setAttribute("aria-describedby", pageError.id);
		}
	}
	pageError.hidden = allValid;
	const modal = backdrop.style.zIndex || "auto";
	const trapped = contextSwitch.getAttribute("aria-checked") === "true";
	modalHost.style.position = trapped ? "relative" : "";
	modalHost.style.zIndex = trapped ? "1" : "";
	byId("dialog-note").textContent = trapped
		? `This modal has z-index ${modal}, but its parent makes its own stacking context with z-index 1, so the effects cover it.`
		: `This modal has z-index ${modal}.`;
}

function closeModal(): void {
	backdrop.hidden = true;
	opener?.focus();
}

for (const { input } of zIndexFields) {
	input.addEventListener("input", applyPage);
}
contextSwitch.addEventListener("click", () => {
	const trapped = contextSwitch.getAttribute("aria-checked") === "true";
	contextSwitch.setAttribute("aria-checked", String(!trapped));
	applyPage();
});
for (const button of document.querySelectorAll<HTMLElement>(".open-modal")) {
	button.addEventListener("click", () => {
		opener = button;
		backdrop.hidden = false;
		closeButton.focus();
	});
}
closeButton.addEventListener("click", closeModal);
backdrop.addEventListener("click", (event) => {
	if (event.target === backdrop) closeModal();
});
addEventListener("keydown", (event) => {
	if (backdrop.hidden) return;
	if (event.key === "Escape") closeModal();
	if (event.key === "Tab") {
		event.preventDefault();
		closeButton.focus();
	}
});
applyPage();

for (const button of document.querySelectorAll<HTMLButtonElement>(".copy")) {
	const icon = button.querySelector("use");
	if (icon === null) throw new Error("a copy button has no icon");
	const label = button.getAttribute("aria-label") ?? "";
	const show = (href: string, text: string): void => {
		icon.setAttribute("href", href);
		button.setAttribute("aria-label", text);
	};
	let reset: ReturnType<typeof setTimeout> | undefined;
	button.addEventListener("click", async () => {
		try {
			await navigator.clipboard.writeText(
				byId(button.dataset.from ?? "").textContent ?? "",
			);
			show("#i-check", "Copied");
		} catch (problem) {
			console.error(problem);
			show("#i-alert", "Copy failed");
		}
		clearTimeout(reset);
		reset = setTimeout(() => show("#i-copy", label), 1500);
	});
}

byId("version").textContent = packageJson.version;
for (const effect of EFFECTS) apply(effect);
