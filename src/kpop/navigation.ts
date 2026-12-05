import { kdapi } from "@castdrian/kdapi";
import {
	type ButtonInteraction,
	MessageFlags,
	type StringSelectMenuInteraction,
} from "discord.js";

import { PICK_ID, SHOW_PREFIX, entityCard } from "@src/kpop/cards";

type NavigationInteraction = ButtonInteraction | StringSelectMenuInteraction;

export function targetId(interaction: NavigationInteraction): string | null {
	if (interaction.isStringSelectMenu()) {
		return interaction.customId === PICK_ID
			? (interaction.values[0] ?? null)
			: null;
	}
	return interaction.customId.startsWith(SHOW_PREFIX)
		? interaction.customId.slice(SHOW_PREFIX.length)
		: null;
}

export function isOwner(interaction: NavigationInteraction): boolean {
	const owner = interaction.message.interactionMetadata?.user.id;
	return owner === undefined || owner === interaction.user.id;
}

export async function navigate(
	interaction: NavigationInteraction,
	id: string,
): Promise<void> {
	const api = kdapi();
	const item = api.get(id);
	if (!item) {
		await interaction.reply({
			content: "That idol or group is no longer in the dataset.",
			flags: MessageFlags.Ephemeral,
		});
		return;
	}
	const components = [entityCard(api, item)];
	if (isOwner(interaction)) {
		await interaction.update({ components });
		return;
	}
	await interaction.reply({
		components,
		flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
	});
}
