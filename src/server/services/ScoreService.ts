import { Players } from "@rbxts/services";
import { SCORE_1ST, SCORE_2ND, SCORE_3RD, SCORE_OTHER } from "shared/config";
import { PlayerRanking, PlayerScore } from "shared/types";

export function initPlayer(player: Player): void {
	const leaderstats = new Instance("Folder");
	leaderstats.Name = "leaderstats";
	leaderstats.Parent = player;

	const score = new Instance("IntValue");
	score.Name = "Score";
	score.Value = 0;
	score.Parent = leaderstats;
}

export function addScore(player: Player, amount: number): void {
	const leaderstats = player.FindFirstChild("leaderstats") as Folder | undefined;
	if (!leaderstats) return;

	const scoreValue = leaderstats.FindFirstChild("Score") as IntValue | undefined;
	if (!scoreValue) return;

	scoreValue.Value += amount;
}

export function getScore(player: Player): number {
	const leaderstats = player.FindFirstChild("leaderstats") as Folder | undefined;
	if (!leaderstats) return 0;

	const scoreValue = leaderstats.FindFirstChild("Score") as IntValue | undefined;
	if (!scoreValue) return 0;

	return scoreValue.Value;
}

function getScoreForRank(rank: number): number {
	if (rank === 1) return SCORE_1ST;
	if (rank === 2) return SCORE_2ND;
	if (rank === 3) return SCORE_3RD;
	return SCORE_OTHER;
}

/**
 * ラウンド終了時にランキングを計算しスコアを付与する
 * alivePlayers: ラウンド終了時に生存していたプレイヤー
 * eliminationOrder: 脱落順（最初に脱落したプレイヤーが先頭）
 */
export function calculateRoundResults(
	alivePlayers: Player[],
	eliminationOrder: Player[],
): PlayerRanking[] {
	const rankings: PlayerRanking[] = [];
	let rank = 1;

	// 生存者が1位（複数生存者の場合は同順位）
	for (const player of alivePlayers) {
		const score = getScoreForRank(rank);
		addScore(player, score);
		rankings.push({
			playerId: player.UserId,
			playerName: player.Name,
			rank: rank,
			score: score,
		});
	}

	// 生存者の数だけランクを進める
	rank += alivePlayers.size();

	// 脱落者は脱落が遅い方が上位（逆順）
	for (let i = eliminationOrder.size() - 1; i >= 0; i--) {
		const player = eliminationOrder[i];
		// プレイヤーがまだゲーム内にいるかチェック
		if (player.IsDescendantOf(Players)) {
			const score = getScoreForRank(rank);
			addScore(player, score);
			rankings.push({
				playerId: player.UserId,
				playerName: player.Name,
				rank: rank,
				score: score,
			});
		} else {
			rankings.push({
				playerId: player.UserId,
				playerName: player.Name,
				rank: rank,
				score: 0,
			});
		}
		rank++;
	}

	// ランク順にソート
	rankings.sort((a, b) => a.rank < b.rank);
	return rankings;
}

export function getFinalScores(): PlayerScore[] {
	const scores: PlayerScore[] = [];
	for (const player of Players.GetPlayers()) {
		scores.push({
			playerId: player.UserId,
			playerName: player.Name,
			totalScore: getScore(player),
		});
	}
	scores.sort((a, b) => b.totalScore > a.totalScore);
	return scores;
}

export function resetAllScores(): void {
	for (const player of Players.GetPlayers()) {
		const leaderstats = player.FindFirstChild("leaderstats") as Folder | undefined;
		if (!leaderstats) continue;

		const scoreValue = leaderstats.FindFirstChild("Score") as IntValue | undefined;
		if (!scoreValue) continue;

		scoreValue.Value = 0;
	}
}
