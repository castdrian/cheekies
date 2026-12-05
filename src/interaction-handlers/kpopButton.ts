import {
	InteractionHandler,
	InteractionHandlerTypes,
} from "@sapphire/framework";
import type { ButtonInteraction } from "discord.js";

import { navigate, targetId } from "@src/kpop/navigation";

export class KpopButtonHandler extends InteractionHandler {
	public constructor(
		context: InteractionHandler.LoaderContext,
		options: InteractionHandler.Options,
	) {
		super(context, {
			...options,
			interactionHandlerType: InteractionHandlerTypes.Button,
		});
	}

	public override parse(interaction: ButtonInteraction) {
		const id = targetId(interaction);
		return id ? this.some(id) : this.none();
	}

	public async run(interaction: ButtonInteraction, id: string) {
		try {
			await navigate(interaction, id);
		} catch (ex) {
			this.container.logger.error(ex);
		}
	}
}
