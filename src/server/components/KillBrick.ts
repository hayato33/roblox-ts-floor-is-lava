import { Players } from "@rbxts/services";

type EliminationCallback = (player: Player) => void;

const eliminatedPlayers = new Set<number>();
let onEliminationCallback: EliminationCallback | undefined;

export function setupKillBrick(lavaPart: Part): void {
	lavaPart.Touched.Connect((hit) => {
		const character = hit.Parent as Model | undefined;
		if (!character) return;

		const humanoid = character.FindFirstChildOfClass("Humanoid");
		if (!humanoid) return;

		const player = Players.GetPlayerFromCharacter(character);
		if (!player) return;

		// 既に脱落済みなら無視
		if (eliminatedPlayers.has(player.UserId)) return;

		eliminatedPlayers.add(player.UserId);
		humanoid.Health = 0;

		if (onEliminationCallback) {
			onEliminationCallback(player);
		}
	});
}

export function setEliminationCallback(callback: EliminationCallback): void {
	onEliminationCallback = callback;
}

export function resetEliminations(): void {
	eliminatedPlayers.clear();
}

export function isEliminated(player: Player): boolean {
	return eliminatedPlayers.has(player.UserId);
}
