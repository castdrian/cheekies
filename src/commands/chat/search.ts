import { type EntityType, kdapi } from "@castdrian/kdapi";
import { Command } from "@sapphire/framework";
import {
	ApplicationIntegrationType,
	type AutocompleteInteraction,
	type ChatInputCommandInteraction,
	InteractionContextType,
	MessageFlags,
} from "discord.js";

import { entityCard, resultsCard } from "@src/kpop/cards";
import { autocompleteChoices, resolveQuery } from "@src/kpop/resolve";

function searchType(value: string | null): EntityType | "all" {
	return value === "idol" || value === "group" ? value : "all";
}

export class SearchCommand extends Command {
	public override async chatInputRun(interaction: ChatInputCommandInteraction) {
		try {
			const api = kdapi();
			const query = interaction.options.getString("query", true);
			const type = searchType(interaction.options.getString("type"));
			const resolution = resolveQuery(api, query, type);

			if (resolution.kind === "none") {
				return interaction.reply({
					content: `No idol or group found for “${query.slice(0, 100)}”.`,
					flags: MessageFlags.Ephemeral,
				});
			}

			const container =
				resolution.kind === "item"
					? entityCard(api, resolution.item)
					: resultsCard(query, resolution.results);

			return interaction.reply({
				components: [container],
				flags: MessageFlags.IsComponentsV2,
				allowedMentions: { parse: [] },
			});
		} catch (ex) {
			this.container.logger.error(ex);
			const reply = {
				content: "An error occurred while processing your request.",
				flags: MessageFlags.Ephemeral,
			} as const;
			if (interaction.replied || interaction.deferred) {
				return interaction.followUp(reply);
			}
			return interaction.reply(reply);
		}
	}

	public override async autocompleteRun(interaction: AutocompleteInteraction) {
		try {
			const { value } = interaction.options.getFocused(true);
			const type = searchType(interaction.options.getString("type"));
			await interaction.respond(autocompleteChoices(kdapi(), value, type));
		} catch (ex) {
			this.container.logger.error(ex);
			await interaction.respond([]).catch(() => {});
		}
	}

	public override registerApplicationCommands(registry: Command.Registry) {
		registry.registerChatInputCommand((builder) =>
			builder
				.setName("search")
				.setDescription("search for idols and idol groups")
				.setIntegrationTypes([
					ApplicationIntegrationType.GuildInstall,
					ApplicationIntegrationType.UserInstall,
				])
				.setContexts([
					InteractionContextType.Guild,
					InteractionContextType.BotDM,
					InteractionContextType.PrivateChannel,
				])
				.addStringOption((option) =>
					option
						.setName("query")
						.setDescription("idol or group name, in any language")
						.setRequired(true)
						.setAutocomplete(true),
				)
				.addStringOption((option) =>
					option
						.setName("type")
						.setDescription("limit results to idols or groups")
						.addChoices(
							{ name: "idols", value: "idol" },
							{ name: "groups", value: "group" },
						),
				),
		);
	}
}
