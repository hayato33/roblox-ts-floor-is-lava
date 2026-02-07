export interface PlayerRanking {
	playerId: number;
	playerName: string;
	rank: number;
	score: number;
}

export interface PlayerScore {
	playerId: number;
	playerName: string;
	totalScore: number;
}

export enum GamePhase {
	Lobby = "Lobby",
	Countdown = "Countdown",
	Playing = "Playing",
	RoundEnd = "RoundEnd",
	GameEnd = "GameEnd",
}
