import type {
	Group,
	Idol,
	KDApi,
	Names,
	SearchResult,
	Sources,
} from "@castdrian/kdapi";
import { isIdol } from "@castdrian/kdapi";
import {
	ActionRowBuilder,
	ButtonBuilder,
	ButtonStyle,
	ContainerBuilder,
	MediaGalleryBuilder,
	MediaGalleryItemBuilder,
	type MessageActionRowComponentBuilder,
	SectionBuilder,
	SeparatorBuilder,
	SeparatorSpacingSize,
	StringSelectMenuBuilder,
	StringSelectMenuOptionBuilder,
	TextDisplayBuilder,
	ThumbnailBuilder,
} from "discord.js";

import { CHEEKIES_COLOR } from "@src/config";
import {
	accentColor,
	capitalize,
	currentCompany,
	flag,
	formatDate,
	formatPeriod,
	isWebUrl,
	joinLimited,
	socialLinks,
	truncate,
} from "@src/kpop/format";

export const SHOW_PREFIX = "kpop:show:";
export const PICK_ID = "kpop:pick";
const MAX_LINKED_GROUPS = 5;
const MAX_SELECT_OPTIONS = 25;

export function showButtonId(id: string): string {
	return `${SHOW_PREFIX}${id}`;
}

function text(content: string): TextDisplayBuilder {
	return new TextDisplayBuilder().setContent(content);
}

function lines(
	...entries: (string | number | false | undefined | null)[]
): string {
	return entries.filter(Boolean).join("\n");
}

function nativeNames(names: Names): string {
	return [names.korean, names.japanese, names.chinese]
		.filter((n, i, all): n is string => Boolean(n) && all.indexOf(n) === i)
		.join(" · ");
}

function sourceLine(sources: Sources): string {
	const links = [
		isWebUrl(sources.fandom) && `[Kpop Wiki](${sources.fandom})`,
		isWebUrl(sources.kprofiles) && `[kprofiles](${sources.kprofiles})`,
		isWebUrl(sources.kpopping) && `[kpopping](${sources.kpopping})`,
		sources.wikidata &&
			`[Wikidata](https://www.wikidata.org/wiki/${sources.wikidata})`,
	].filter(Boolean);
	return links.length ? `-# Sources: ${links.join(" · ")}` : "";
}

function header(
	title: string,
	subtitle: string,
	caption: string,
	image?: string,
): SectionBuilder | TextDisplayBuilder {
	const content = lines(`# ${title}`, subtitle, caption && `-# ${caption}`);
	if (!isWebUrl(image)) return text(content);
	return new SectionBuilder()
		.addTextDisplayComponents(text(content))
		.setThumbnailAccessory(
			new ThumbnailBuilder().setURL(image).setDescription(title),
		);
}

function addHeader(
	container: ContainerBuilder,
	block: SectionBuilder | TextDisplayBuilder,
): void {
	if (block instanceof SectionBuilder) container.addSectionComponents(block);
	else container.addTextDisplayComponents(block);
}

function socialRow(
	socials: Idol["socials"],
): ActionRowBuilder<MessageActionRowComponentBuilder> | undefined {
	const links = socialLinks(socials, 5);
	if (!links.length) return undefined;
	return new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
		links.map(({ label, url }) =>
			new ButtonBuilder()
				.setStyle(ButtonStyle.Link)
				.setLabel(label)
				.setURL(url),
		),
	);
}

function navigationRow(
	targets: { id: string; name: string }[],
): ActionRowBuilder<MessageActionRowComponentBuilder> | undefined {
	const seen = new Set<string>();
	const unique = targets.filter((t) => !seen.has(t.id) && seen.add(t.id));
	if (!unique.length) return undefined;
	return new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
		unique
			.slice(0, MAX_LINKED_GROUPS)
			.map((target) =>
				new ButtonBuilder()
					.setCustomId(showButtonId(target.id))
					.setStyle(ButtonStyle.Secondary)
					.setLabel(truncate(target.name, 80)),
			),
	);
}

function finish(
	container: ContainerBuilder,
	rows: (ActionRowBuilder<MessageActionRowComponentBuilder> | undefined)[],
	sources: Sources,
): ContainerBuilder {
	const presentRows = rows.filter(
		(row): row is ActionRowBuilder<MessageActionRowComponentBuilder> =>
			row !== undefined,
	);
	if (presentRows.length) {
		container.addSeparatorComponents(
			new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small),
		);
		container.addActionRowComponents(presentRows);
	}
	const footer = sourceLine(sources);
	if (footer) container.addTextDisplayComponents(text(footer));
	return container;
}

function idolStatus(idol: Idol): string {
	if (idol.deathDate) return `Passed away ${formatDate(idol.deathDate)}`;
	return idol.active ? "Active" : "Inactive";
}

export function idolCard(api: KDApi, idol: Idol): ContainerBuilder {
	const currentGroups = (idol.groups ?? []).filter((g) => g.current);
	const company = currentCompany(idol.companies);
	const fullName = idol.names.full
		? `${idol.names.full}${idol.names.native && idol.names.native !== idol.names.full ? ` (${idol.names.native})` : ""}`
		: idol.names.native;

	const container = new ContainerBuilder().setAccentColor(
		accentColor(
			idol.representativeColors ?? idol.fandom?.colors,
			CHEEKIES_COLOR,
		),
	);
	addHeader(
		container,
		header(
			idol.name,
			lines(nativeNames(idol.names), fullName && `**${fullName}**`),
			[currentGroups.map((g) => g.name).join(", "), company]
				.filter(Boolean)
				.join(" · "),
			idol.imageUrl,
		),
	);
	container.addSeparatorComponents(new SeparatorBuilder());

	const physical = [
		idol.heightCm && `**Height** ${idol.heightCm} cm`,
		idol.weightKg && `**Weight** ${idol.weightKg} kg`,
		idol.bloodType && `**Blood type** ${idol.bloodType}`,
		idol.mbti && `**MBTI** ${idol.mbti}`,
		idol.zodiac && `**Zodiac** ${idol.zodiac}`,
	].filter(Boolean);
	const fandomColors = idol.fandom?.colors?.map((c) => c.name).join(", ");

	container.addTextDisplayComponents(
		text(
			lines(
				idol.birthDate && `**Born** ${formatDate(idol.birthDate, true)}`,
				idol.debutDate && `**Debut** ${formatDate(idol.debutDate, true)}`,
				`**Status** ${idolStatus(idol)}`,
				idol.positions?.length &&
					`**Position** ${truncate(idol.positions.join(", "), 120)}`,
				idol.country &&
					`**Nationality** ${flag(idol.country.code)}${idol.country.name}${idol.hometown ? ` · ${idol.hometown}` : ""}`,
				physical.length > 0 && physical.join(" · "),
				idol.fandom?.name &&
					`**Fandom** ${idol.fandom.name}${fandomColors ? ` (${fandomColors})` : ""}`,
			),
		),
	);

	if (idol.groups?.length) {
		const groups = idol.groups.map((g) => {
			const name = g.current ? g.name : `~~${g.name}~~`;
			return `• ${name}${g.years ? ` (${g.years})` : ""}`;
		});
		container.addTextDisplayComponents(
			text(`**Groups**\n${joinLimited(groups, 600)}`),
		);
	}

	if (idol.companies && idol.companies.length > 1) {
		const companies = idol.companies.map(
			(c) =>
				`• ${c.name}${c.start || c.end ? ` (${formatPeriod(c.start, c.end)})` : ""}`,
		);
		container.addTextDisplayComponents(
			text(`**Companies**\n${joinLimited(companies, 500)}`),
		);
	}

	if (idol.description) {
		container.addTextDisplayComponents(
			text(`-# ${truncate(idol.description.replaceAll("\n", " "), 450)}`),
		);
	}

	const linkedGroups = api
		.groupsOf(idol)
		.sort((a, b) => Number(b.active) - Number(a.active))
		.map((g) => ({ id: g.id, name: g.name }));

	return finish(
		container,
		[navigationRow(linkedGroups), socialRow(idol.socials)],
		idol.sources,
	);
}

function groupStatus(group: Group): string {
	if (group.active) return "Active";
	return group.disbandDate
		? `Disbanded ${formatDate(group.disbandDate)}`
		: "Disbanded";
}

function memberSelect(
	api: KDApi,
	group: Group,
): ActionRowBuilder<MessageActionRowComponentBuilder> | undefined {
	const members = api.members(group, { includeFormer: true });
	if (!members.length) return undefined;
	const current = new Set(
		(group.members ?? []).filter((m) => m.current).map((m) => m.id),
	);
	const sorted = [...members].sort(
		(a, b) => Number(current.has(b.id)) - Number(current.has(a.id)),
	);
	return new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
		new StringSelectMenuBuilder()
			.setCustomId(PICK_ID)
			.setPlaceholder("View a member")
			.addOptions(
				sorted.slice(0, MAX_SELECT_OPTIONS).map((idol) =>
					new StringSelectMenuOptionBuilder()
						.setLabel(truncate(idol.name, 100))
						.setValue(idol.id)
						.setDescription(
							truncate(
								[
									idol.names.korean,
									current.has(idol.id) ? undefined : "former member",
								]
									.filter(Boolean)
									.join(" · ") || "member",
								100,
							),
						),
				),
			),
	);
}

export function groupCard(api: KDApi, group: Group): ContainerBuilder {
	const company = currentCompany(group.companies);
	const container = new ContainerBuilder().setAccentColor(
		accentColor(group.fandom?.colors, CHEEKIES_COLOR),
	);
	container.addTextDisplayComponents(
		text(
			lines(
				`# ${group.name}`,
				nativeNames(group.names),
				`-# ${[group.type && `${capitalize(group.type)} group`, company].filter(Boolean).join(" · ")}`,
			),
		),
	);
	if (isWebUrl(group.imageUrl)) {
		container.addMediaGalleryComponents(
			new MediaGalleryBuilder().addItems(
				new MediaGalleryItemBuilder()
					.setURL(group.imageUrl)
					.setDescription(group.name),
			),
		);
	}

	const fandomColors = group.fandom?.colors?.map((c) => c.name).join(", ");
	container.addTextDisplayComponents(
		text(
			lines(
				group.debutDate && `**Debut** ${formatDate(group.debutDate, true)}`,
				`**Status** ${groupStatus(group)}`,
				group.country &&
					`**Country** ${flag(group.country.code)}${group.country.name}`,
				group.fandom?.name &&
					`**Fandom** ${group.fandom.name}${fandomColors ? ` (${fandomColors})` : ""}`,
				group.wins !== undefined && `**Music show wins** ${group.wins}`,
				group.parent && `**Part of** ${group.parent.name}`,
				group.subunits &&
					group.subunits.length > 0 &&
					`**Subunits** ${group.subunits.map((s) => s.name).join(", ")}`,
			),
		),
	);

	const current = (group.members ?? []).filter((m) => m.current);
	const former = (group.members ?? []).filter((m) => !m.current);
	if (current.length || former.length) {
		container.addTextDisplayComponents(
			text(
				lines(
					current.length > 0 &&
						`**Members**\n${joinLimited(
							current.map((m) => m.name),
							700,
							" · ",
						)}`,
					former.length > 0 &&
						`**Former members**\n${joinLimited(
							former.map((m) => `~~${m.name}~~`),
							400,
							" · ",
						)}`,
				),
			),
		);
	}

	if (group.companies && group.companies.length > 1) {
		const companies = group.companies.map(
			(c) =>
				`• ${c.name}${c.start || c.end ? ` (${formatPeriod(c.start, c.end)})` : ""}`,
		);
		container.addTextDisplayComponents(
			text(`**Companies**\n${joinLimited(companies, 500)}`),
		);
	}

	if (group.description) {
		container.addTextDisplayComponents(
			text(`-# ${truncate(group.description.replaceAll("\n", " "), 450)}`),
		);
	}

	const related = [group.parent, ...(group.subunits ?? [])]
		.filter((r): r is { id: string; name: string } => Boolean(r?.id))
		.map((r) => ({ id: r.id, name: r.name }));

	return finish(
		container,
		[
			memberSelect(api, group),
			navigationRow(related),
			socialRow(group.socials),
		],
		group.sources,
	);
}

export function entityCard(api: KDApi, item: Idol | Group): ContainerBuilder {
	return isIdol(item) ? idolCard(api, item) : groupCard(api, item as Group);
}

export function describeResult(result: SearchResult): string {
	if (result.type === "idol") {
		const group =
			result.item.groups?.find((g) => g.current) ?? result.item.groups?.[0];
		return [result.item.names.korean, group?.name].filter(Boolean).join(" · ");
	}
	return [
		result.item.names.korean,
		result.item.type && `${capitalize(result.item.type)} group`,
		result.item.debutDate?.slice(0, 4),
	]
		.filter(Boolean)
		.join(" · ");
}

export function resultsCard(
	query: string,
	results: SearchResult[],
): ContainerBuilder {
	return new ContainerBuilder()
		.setAccentColor(CHEEKIES_COLOR)
		.addTextDisplayComponents(
			text(
				lines(
					`### Results for “${truncate(query, 80)}”`,
					`-# ${results.length} match${results.length === 1 ? "" : "es"}, pick one below`,
				),
			),
		)
		.addActionRowComponents(
			new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
				new StringSelectMenuBuilder()
					.setCustomId(PICK_ID)
					.setPlaceholder("Choose an idol or group")
					.addOptions(
						results.slice(0, MAX_SELECT_OPTIONS).map((result) =>
							new StringSelectMenuOptionBuilder()
								.setLabel(
									truncate(
										`${result.item.name}${result.type === "group" ? " (group)" : ""}`,
										100,
									),
								)
								.setValue(result.item.id)
								.setDescription(
									truncate(describeResult(result) || result.type, 100),
								),
						),
					),
			),
		);
}
