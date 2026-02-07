import { Players } from "@rbxts/services";
import { PUSH_FORCE, PUSH_COOLDOWN } from "shared/config";

const pushCooldowns = new Map<number, number>();

/** プレイヤー間のプッシュを有効化 */
export function enablePush(): void {
	for (const player of Players.GetPlayers()) {
		setupPlayerPush(player);
	}

	Players.PlayerAdded.Connect((player) => {
		setupPlayerPush(player);
	});
}

function setupPlayerPush(player: Player): void {
	player.CharacterAdded.Connect((character) => {
		const humanoidRootPart = character.WaitForChild("HumanoidRootPart") as Part;

		humanoidRootPart.Touched.Connect((hit) => {
			onPlayerCollision(player, humanoidRootPart, hit);
		});
	});

	// 既存のキャラクターにも適用
	if (player.Character) {
		const hrp = player.Character.FindFirstChild("HumanoidRootPart") as Part | undefined;
		if (hrp) {
			hrp.Touched.Connect((hit) => {
				onPlayerCollision(player, hrp, hit);
			});
		}
	}
}

function onPlayerCollision(pusher: Player, pusherHRP: Part, hit: BasePart): void {
	// 他のプレイヤーのHumanoidRootPartかチェック
	if (hit.Name !== "HumanoidRootPart") return;

	const otherCharacter = hit.Parent as Model | undefined;
	if (!otherCharacter) return;

	const otherPlayer = Players.GetPlayerFromCharacter(otherCharacter);
	if (!otherPlayer || otherPlayer === pusher) return;

	// クールダウンチェック
	const now = os.clock();
	const lastPush = pushCooldowns.get(pusher.UserId) ?? 0;
	if (now - lastPush < PUSH_COOLDOWN) return;
	pushCooldowns.set(pusher.UserId, now);

	const otherHRP = hit as Part;

	// プッシュ方向を計算（押す側から押される側への方向）
	const pushDirection = otherHRP.Position.sub(pusherHRP.Position).Unit;

	// プッシュを適用
	otherHRP.AssemblyLinearVelocity = otherHRP.AssemblyLinearVelocity.add(
		new Vector3(pushDirection.X * PUSH_FORCE, 3, pushDirection.Z * PUSH_FORCE),
	);

	print(`[PushService] ${pusher.Name} pushed ${otherPlayer.Name}`);
}

/** プッシュのクールダウンをリセット */
export function resetCooldowns(): void {
	pushCooldowns.clear();
}
