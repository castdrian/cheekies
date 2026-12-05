import {
	InteractionHandler,
	InteractionHandlerTypes,
} from "@sapphire/framework";
import type { StringSelectMenuInteraction } from "discord.js";

import { navigate, targetId } from "@src/kpop/navigation";

export class KpopSelectHandler extends InteractionHandler {
	public constructor(
		context: InteractionHandler.LoaderContext,
		options: InteractionHandler.Options,
	) {
		super(context, {
			...options,
			interactionHandlerType: InteractionHandlerTypes.SelectMenu,
		});
	}

	public override parse(interaction: StringSelectMenuInteraction) {
		const id = targetId(interaction);
		return id ? this.some(id) : this.none();
	}

	public async run(interaction: StringSelectMenuInteraction, id: string) {
		try {
			await navigate(interaction, id);
		} catch (ex) {
			this.container.logger.error(ex);
		}
	}
}
