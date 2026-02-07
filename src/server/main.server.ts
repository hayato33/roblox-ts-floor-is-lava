import { Players } from "@rbxts/services";
import { initPlayer } from "server/services/ScoreService";
import { startGameLoop } from "server/services/RoundService";

// プレイヤー参加時にleaderstatsを初期化
Players.PlayerAdded.Connect((player) => {
	initPlayer(player);
});

// 既に参加済みのプレイヤーにも適用（Studio テスト用）
for (const player of Players.GetPlayers()) {
	initPlayer(player);
}

// ゲームループ開始
startGameLoop();
