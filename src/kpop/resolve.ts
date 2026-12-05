import type {
	EntityType,
	Group,
	Idol,
	KDApi,
	SearchResult,
} from "@castdrian/kdapi";

export type Resolution =
	| { kind: "item"; item: Idol | Group }
	| { kind: "results"; results: SearchResult[] }
	| { kind: "none" };

export function resolveQuery(
	api: KDApi,
	query: string,
	type: EntityType | "all" = "all",
): Resolution {
	const direct = api.get(query.trim());
	if (direct) return { kind: "item", item: direct };

	const results = api.search(query, { type, limit: 25, includeMembers: false });
	const [first, second] = results;
	if (!first) return { kind: "none" };
	if (first.score === 0 && (!second || second.score > 0)) {
		return { kind: "item", item: first.item };
	}
	return { kind: "results", results };
}

export function autocompleteChoices(
	api: KDApi,
	query: string,
	type: EntityType | "all" = "all",
): { name: string; value: string }[] {
	if (!query.trim()) return [];
	return api.search(query, { type, limit: 25 }).map((result) => {
		const korean = result.item.names.korean;
		const suffix =
			result.type === "idol"
				? (
						result.item.groups?.find((g) => g.current) ??
						result.item.groups?.[0]
					)?.name
				: "group";
		const name = `${result.item.name}${korean && korean !== result.item.name ? ` (${korean})` : ""}${suffix ? ` · ${suffix}` : ""}`;
		return {
			name: name.length > 100 ? `${name.slice(0, 99)}…` : name,
			value: result.item.id,
		};
	});
}
