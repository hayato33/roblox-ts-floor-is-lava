import { Players, ReplicatedStorage } from "@rbxts/services";
import { PlayerRanking, PlayerScore } from "shared/types";
import {
	showCountdown,
	showRoundResults,
	showGameResults,
	showEliminatedMessage,
	showSurvivedMessage,
	hideRoundInfo,
} from "client/ui/RoundUI";
import { startSpectating, stopSpectating } from "client/ui/SpectateUI";

const player = Players.LocalPlayer;

// RemoteEventsを待機
const remotes = ReplicatedStorage.WaitForChild("Remotes") as Folder;
const roundStartEvent = remotes.WaitForChild("RoundStart") as RemoteEvent;
const roundEndEvent = remotes.WaitForChild("RoundEnd") as RemoteEvent;
const gameEndEvent = remotes.WaitForChild("GameEnd") as RemoteEvent;
const playerEliminatedEvent = remotes.WaitForChild("PlayerEliminated") as RemoteEvent;

// ラウンド開始（カウントダウン）
roundStartEvent.OnClientEvent.Connect((data: { round: number; countdown: number }) => {
	stopSpectating();
	showCountdown(data.round, data.countdown);
});

// ラウンド終了（結果表示）
roundEndEvent.OnClientEvent.Connect((data: { rankings: PlayerRanking[]; round: number }) => {
	let survived = false;
	for (const ranking of data.rankings) {
		if (ranking.playerId === player.UserId && ranking.rank === 1) {
			survived = true;
			break;
		}
	}

	if (survived) {
		showSurvivedMessage();
	}

	showRoundResults(data.rankings, data.round);
});

// ゲーム終了（最終結果）
gameEndEvent.OnClientEvent.Connect((data: { finalScores: PlayerScore[] }) => {
	stopSpectating();
	hideRoundInfo();
	showGameResults(data.finalScores);
});

// プレイヤー脱落
playerEliminatedEvent.OnClientEvent.Connect((data: { playerId: number }) => {
	if (data.playerId === player.UserId) {
		showEliminatedMessage();
		// 少し待ってから観戦モード開始
		task.delay(1, () => {
			startSpectating();
		});
	}
});

print("[Client] Floor is Lava client initialized!");
