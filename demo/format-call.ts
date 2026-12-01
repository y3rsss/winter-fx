export type Value = number | string | readonly string[];
export type Settings = Record<string, Value | undefined>;

function show(value: Value): string {
	if (typeof value === "number") return String(value);
	if (typeof value === "string") return JSON.stringify(value);
	return `[${value.map((item) => JSON.stringify(item)).join(", ")}]`;
}

export function formatCall(
	name: string,
	settings: Settings,
	defaults: Settings,
): string {
	const parts: string[] = [];
	for (const [key, value] of Object.entries(settings)) {
		if (value !== undefined && value !== defaults[key]) {
			parts.push(`${key}: ${show(value)}`);
		}
	}
	if (parts.length === 0) {
		return `${name}()`;
	}

	return `${name}({ ${parts.join(", ")} })`;
}
