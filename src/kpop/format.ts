import type { Color, Socials, Tenure } from "@castdrian/kdapi";
import { TimestampStyles, time } from "discord.js";

const MONTHS = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
];

export function formatDate(date: string | undefined, relative = false): string {
	if (!date) return "";
	const [year, month, day] = date.split("-");
	if (year && month && day) {
		const parsed = new Date(`${date}T00:00:00Z`);
		return relative
			? `${time(parsed, TimestampStyles.LongDate)} (${time(parsed, TimestampStyles.RelativeTime)})`
			: time(parsed, TimestampStyles.LongDate);
	}
	if (year && month) return `${MONTHS[Number(month) - 1] ?? month} ${year}`;
	return year ?? date;
}

export function formatPeriod(start?: string, end?: string): string {
	if (!start && !end) return "";
	return `${start ? formatDate(start) : "?"} – ${end ? formatDate(end) : "present"}`;
}

export function flag(code?: string): string {
	return code && /^[a-z]{2}$/.test(code) ? `:flag_${code}: ` : "";
}

export function capitalize(text: string): string {
	return text.charAt(0).toUpperCase() + text.slice(1);
}

export function truncate(text: string, max: number): string {
	if (text.length <= max) return text;
	const cut = text.slice(0, max - 1);
	const lastSpace = cut.lastIndexOf(" ");
	return `${cut.slice(0, lastSpace > max * 0.6 ? lastSpace : cut.length)}…`;
}

export function joinLimited(
	items: string[],
	max: number,
	separator = "\n",
): string {
	const shown: string[] = [];
	let length = 0;
	for (const item of items) {
		if (length + item.length + separator.length > max) break;
		shown.push(item);
		length += item.length + separator.length;
	}
	const hidden = items.length - shown.length;
	return hidden > 0
		? `${shown.join(separator)}${separator}-# and ${hidden} more`
		: shown.join(separator);
}

export function accentColor(
	colors: Color[] | undefined,
	fallback: number,
): number {
	const hex = colors?.find((c) => c.hex)?.hex;
	return hex ? Number.parseInt(hex.slice(1), 16) : fallback;
}

export function currentCompany(companies?: Tenure[]): string | undefined {
	return (companies?.find((c) => !c.end) ?? companies?.[0])?.name;
}

export function isWebUrl(url: string | undefined): url is string {
	if (!url || !URL.canParse(url)) return false;
	const { protocol } = new URL(url);
	return protocol === "https:" || protocol === "http:";
}

const SOCIAL_LABELS: [keyof Socials, string][] = [
	["instagram", "Instagram"],
	["x", "X"],
	["youtube", "YouTube"],
	["spotify", "Spotify"],
	["deezer", "Deezer"],
	["tiktok", "TikTok"],
	["weverse", "Weverse"],
	["fancafe", "Fancafe"],
	["website", "Website"],
];

export function socialLinks(
	socials: Socials | undefined,
	max: number,
): { label: string; url: string }[] {
	if (!socials) return [];
	return SOCIAL_LABELS.flatMap(([key, label]) => {
		const url = socials[key];
		return url && isWebUrl(url) ? [{ label, url }] : [];
	}).slice(0, max);
}
