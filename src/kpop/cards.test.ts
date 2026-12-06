import { describe, expect, test } from "bun:test";
import { kdapi } from "@castdrian/kdapi";
import type { APIMessageTopLevelComponent } from "discord.js";

import {
	PICK_ID,
	SHOW_PREFIX,
	entityCard,
	groupCard,
	idolCard,
	resultsCard,
} from "@src/kpop/cards";
import { autocompleteChoices, resolveQuery } from "@src/kpop/resolve";

const api = kdapi();

type Node = Record<string, unknown>;

function walk(node: unknown, visit: (node: Node) => void): void {
	if (Array.isArray(node)) {
		for (const child of node) walk(child, visit);
		return;
	}
	if (node && typeof node === "object") {
		const record = node as Node;
		visit(record);
		for (const value of Object.values(record)) walk(value, visit);
	}
}

function inspect(json: APIMessageTopLevelComponent) {
	let components = 0;
	let textLength = 0;
	const problems: string[] = [];
	walk(json, (node) => {
		if (typeof node.type === "number") components++;
		if (typeof node.content === "string") textLength += node.content.length;
		if (typeof node.custom_id === "string" && node.custom_id.length > 100) {
			problems.push(`custom_id too long: ${node.custom_id}`);
		}
		if (typeof node.label === "string" && node.label.length > 100) {
			problems.push(`label too long: ${node.label}`);
		}
		if (Array.isArray(node.options) && node.options.length > 25) {
			problems.push("too many select options");
		}
		if (Array.isArray(node.components) && node.type === 1) {
			if (node.components.length > 5) problems.push("action row over 5");
		}
	});
	if (components > 40) problems.push(`${components} components`);
	if (textLength > 4000) problems.push(`${textLength} characters of text`);
	return { components, textLength, problems };
}

describe("cards", () => {
	test("every idol card is valid and within discord limits", () => {
		for (const idol of api.idols) {
			const { problems } = inspect(idolCard(api, idol).toJSON());
			if (problems.length)
				throw new Error(`${idol.id}: ${problems.join(", ")}`);
		}
	});

	test("every group card is valid and within discord limits", () => {
		for (const group of api.groups) {
			const { problems } = inspect(groupCard(api, group).toJSON());
			if (problems.length)
				throw new Error(`${group.id}: ${problems.join(", ")}`);
		}
	});

	test("idol card links to its groups", () => {
		const karina = api.getIdol("idol/Karina2");
		expect(karina).toBeDefined();
		const json = JSON.stringify(entityCard(api, karina!).toJSON());
		expect(json).toContain(`${SHOW_PREFIX}group/aespa`);
		expect(json).toContain("Karina");
		expect(json).toContain("instagram.com");
	});

	test("group card offers a member picker", () => {
		const aespa = api.getGroup("group/aespa");
		expect(aespa).toBeDefined();
		const json = JSON.stringify(entityCard(api, aespa!).toJSON());
		expect(json).toContain(PICK_ID);
		expect(json).toContain("idol/Karina2");
		expect(json).toContain("SM Entertainment");
	});

	test("results card lists choices", () => {
		const results = api.search("karina", { limit: 25 });
		const { problems } = inspect(resultsCard("karina", results).toJSON());
		expect(problems).toEqual([]);
	});
});

describe("resolve", () => {
	test("autocomplete ids resolve directly", () => {
		const resolution = resolveQuery(api, "group/aespa");
		expect(resolution.kind).toBe("item");
	});

	test("unique exact names resolve directly", () => {
		const resolution = resolveQuery(api, "aespa");
		expect(resolution.kind === "item" && resolution.item.id).toBe(
			"group/aespa",
		);
	});

	test("ambiguous names list results", () => {
		const resolution = resolveQuery(api, "jisoo", "idol");
		expect(resolution.kind).toBe("results");
	});

	test("agency names list their acts", () => {
		const resolution = resolveQuery(api, "starship");
		expect(resolution.kind).toBe("results");
		const names =
			resolution.kind === "results"
				? resolution.results.map((r) => r.item.name)
				: [];
		expect(names).toContain("IVE");
	});

	test("unknown queries resolve to nothing", () => {
		expect(resolveQuery(api, "zzqqxxjj").kind).toBe("none");
	});

	test("autocomplete stays within discord limits", () => {
		const choices = autocompleteChoices(api, "k");
		expect(choices.length).toBeLessThanOrEqual(25);
		for (const choice of choices) {
			expect(choice.name.length).toBeLessThanOrEqual(100);
			expect(choice.value.length).toBeLessThanOrEqual(100);
		}
		expect(autocompleteChoices(api, "  ")).toEqual([]);
	});
});
