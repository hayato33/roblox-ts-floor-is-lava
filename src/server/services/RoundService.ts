import { Players, ReplicatedStorage } from "@rbxts/services";
import {
	MIN_PLAYERS,
	ROUND_COUNTDOWN,
	POST_COLLAPSE_WAIT,
	NEXT_ROUND_DELAY,
	MAX_ROUNDS,
} from "shared/config";
import * as MapService from "server/services/MapService";
import * as ScoreService from "server/services/ScoreService";
import * as ObstacleService from "server/services/ObstacleService";
import * as PushService from "server/services/PushService";
import { setupKillBrick, setEliminationCallback, resetEliminations, isEliminated } from "server/components/KillBrick";

// RemoteEvents
let roundStartEvent: RemoteEvent;
let roundEndEvent: RemoteEvent;
let gameEndEvent: RemoteEvent;
let tilesRevealEvent: RemoteEvent;
let playerEliminatedEvent: RemoteEvent;

const eliminationOrder: Player[] = [];

function createRemoteEvents(): void {
	let remotesFolder = ReplicatedStorage.FindFirstChild("Remotes") as Folder | undefined;
	if (!remotesFolder) {
		remotesFolder = new Instance("Folder");
		remotesFolder.Name = "Remotes";
		remotesFolder.Parent = ReplicatedStorage;
	}

	roundStartEvent = new Instance("RemoteEvent");
	roundStartEvent.Name = "RoundStart";
	roundStartEvent.Parent = remotesFolder;

	roundEndEvent = new Instance("RemoteEvent");
	roundEndEvent.Name = "RoundEnd";
	roundEndEvent.Parent = remotesFolder;

	gameEndEvent = new Instance("RemoteEvent");
	gameEndEvent.Name = "GameEnd";
	gameEndEvent.Parent = remotesFolder;

	tilesRevealEvent = new Instance("RemoteEvent");
	tilesRevealEvent.Name = "TilesReveal";
	tilesRevealEvent.Parent = remotesFolder;

	playerEliminatedEvent = new Instance("RemoteEvent");
	playerEliminatedEvent.Name = "PlayerEliminated";
	playerEliminatedEvent.Parent = remotesFolder;
}

function getAlivePlayers(participants: Player[]): Player[] {
	return participants.filter((player) => {
		if (!player.IsDescendantOf(Players)) return false;
		if (isEliminated(player)) return false;
		return true;
	});
}

function waitForCharacter(player: Player): Model | undefined {
	let character = player.Character;
	if (!character) {
		character = player.CharacterAdded.Wait()[0];
	}
	character.WaitForChild("HumanoidRootPart");
	return character;
}

function teleportToArena(players: Player[]): void {
	const spawnPositions = MapService.getArenaSpawnPositions(players.size());

	for (let i = 0; i < players.size(); i++) {
		const player = players[i];
		const character = waitForCharacter(player);
		if (character && spawnPositions[i]) {
			const humanoidRootPart = character.FindFirstChild("HumanoidRootPart") as Part | undefined;
			if (humanoidRootPart) {
				humanoidRootPart.CFrame = new CFrame(spawnPositions[i]);
			}
		}
	}
}

function waitForPlayers(): void {
	print(`[RoundService] Waiting for ${MIN_PLAYERS} player(s)...`);
	while (Players.GetPlayers().size() < MIN_PLAYERS) {
		task.wait(1);
	}
	print(`[RoundService] Enough players! Starting game...`);
}

function respawnDeadPlayers(): void {
	const playersToRespawn: Player[] = [];

	for (const player of Players.GetPlayers()) {
		const character = player.Character;
		if (!character) {
			player.LoadCharacter();
			playersToRespawn.push(player);
			continue;
		}
		const humanoid = character.FindFirstChildOfClass("Humanoid");
		if (!humanoid || humanoid.Health <= 0) {
			player.LoadCharacter();
			playersToRespawn.push(player);
		}
	}

	// リスポーンしたプレイヤーのキャラクターが完全にロードされるまで待つ
	for (const player of playersToRespawn) {
		waitForCharacter(player);
	}
}

function onPlayerEliminated(player: Player): void {
	eliminationOrder.push(player);
	playerEliminatedEvent.FireAllClients({ playerId: player.UserId });
	print(`[RoundService] ${player.Name} was eliminated!`);
}

/**
 * 1ラウンドを実行する
 * return: 生存者リスト
 */
function runRound(roundNumber: number, participants: Player[]): Player[] {
	eliminationOrder.clear();
	resetEliminations();

	// アリーナ生成（ラウンドに応じて縮小）
	MapService.generateArena(roundNumber);

	// 生存中の参加者をアリーナにテレポート
	const activePlayers = participants.filter((p) => p.IsDescendantOf(Players));
	teleportToArena(activePlayers);

	// カウントダウン開始を通知
	roundStartEvent.FireAllClients({ round: roundNumber, countdown: ROUND_COUNTDOWN });
	print(`[RoundService] Round ${roundNumber} - Countdown started`);

	// 障害物のスポーン開始（ラウンド2以降）
	ObstacleService.startSpawning(roundNumber);

	// カウントダウン待機
	task.wait(ROUND_COUNTDOWN);

	// 障害物のスポーン停止
	ObstacleService.stopSpawning();

	// セーフ/アウトを判定して即崩壊
	MapService.revealTiles(roundNumber);
	MapService.collapseOutTiles();
	tilesRevealEvent.FireAllClients({ round: roundNumber });
	print(`[RoundService] Round ${roundNumber} - Out tiles collapsed!`);

	// 落下・脱落の判定待ち
	task.wait(POST_COLLAPSE_WAIT);

	// 生存者を確認
	const survivors = getAlivePlayers(activePlayers);
	print(`[RoundService] Round ${roundNumber} ended - ${survivors.size()} survivor(s)`);

	// ラウンド結果を計算・通知
	const rankings = ScoreService.calculateRoundResults(survivors, eliminationOrder);
	roundEndEvent.FireAllClients({ rankings: rankings, round: roundNumber });

	return survivors;
}

export function startGameLoop(): void {
	createRemoteEvents();

	// 溶岩にKillBrickを設定
	const lavaPart = MapService.generateLava();
	setupKillBrick(lavaPart);
	setEliminationCallback(onPlayerEliminated);

	// スポーンポイント生成
	MapService.generateSpawn();

	// プッシュ機能を有効化
	PushService.enablePush();

	// 初期アリーナを生成（プレイヤーが最初に立つ場所）
	MapService.generateArena();

	print("[RoundService] Game system initialized!");

	// メインゲームループ
	while (true) {
		waitForPlayers();
		ScoreService.resetAllScores();

		let participants = Players.GetPlayers();
		let roundNumber = 1;

		const isSoloGame = participants.size() === 1;

		// ラウンドを繰り返す
		while (roundNumber <= MAX_ROUNDS) {
			// 死亡プレイヤーをリスポーン（前のラウンドの脱落者用）
			if (roundNumber > 1) {
				respawnDeadPlayers();
			}

			const survivors = runRound(roundNumber, participants);

			// 終了判定
			if (survivors.size() === 0) {
				// 全滅 → ゲーム終了
				break;
			}
			if (!isSoloGame && survivors.size() <= 1) {
				// 複数人プレイ: 最後の1人 → ゲーム終了
				break;
			}

			// 生存者だけが次ラウンドに参加
			participants = survivors;
			roundNumber++;

			// 次ラウンドへの待機
			task.wait(NEXT_ROUND_DELAY);
		}

		// ゲーム終了
		const finalScores = ScoreService.getFinalScores();
		gameEndEvent.FireAllClients({ finalScores: finalScores });
		print("[RoundService] Game ended! Final scores sent.");

		// 結果表示の待機
		task.wait(5);

		// 全員リスポーン
		respawnDeadPlayers();
		ScoreService.resetAllScores();

		// 次のゲームまで待機
		task.wait(NEXT_ROUND_DELAY);
	}
}
