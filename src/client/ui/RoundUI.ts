import { Players } from "@rbxts/services";
import { PlayerRanking, PlayerScore } from "shared/types";

const player = Players.LocalPlayer;
const playerGui = player.WaitForChild("PlayerGui") as PlayerGui;

// ScreenGui
const screenGui = new Instance("ScreenGui");
screenGui.Name = "RoundUI";
screenGui.ResetOnSpawn = false;
screenGui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling;
screenGui.Parent = playerGui;

// --- カウントダウン表示（画面中央） ---
const countdownLabel = new Instance("TextLabel");
countdownLabel.Name = "Countdown";
countdownLabel.Size = new UDim2(0, 300, 0, 120);
countdownLabel.Position = new UDim2(0.5, -150, 0.4, -60);
countdownLabel.BackgroundTransparency = 1;
countdownLabel.Font = Enum.Font.GothamBold;
countdownLabel.TextSize = 72;
countdownLabel.TextColor3 = Color3.fromRGB(255, 255, 255);
countdownLabel.TextStrokeTransparency = 0.5;
countdownLabel.TextStrokeColor3 = Color3.fromRGB(0, 0, 0);
countdownLabel.Text = "";
countdownLabel.Visible = false;
countdownLabel.Parent = screenGui;

// --- ラウンド情報（画面上部） ---
const roundInfoLabel = new Instance("TextLabel");
roundInfoLabel.Name = "RoundInfo";
roundInfoLabel.Size = new UDim2(0, 300, 0, 50);
roundInfoLabel.Position = new UDim2(0.5, -150, 0, 10);
roundInfoLabel.BackgroundColor3 = Color3.fromRGB(0, 0, 0);
roundInfoLabel.BackgroundTransparency = 0.5;
roundInfoLabel.Font = Enum.Font.GothamBold;
roundInfoLabel.TextSize = 28;
roundInfoLabel.TextColor3 = Color3.fromRGB(255, 255, 255);
roundInfoLabel.Text = "";
roundInfoLabel.Visible = false;
roundInfoLabel.Parent = screenGui;

const roundInfoCorner = new Instance("UICorner");
roundInfoCorner.CornerRadius = new UDim(0, 8);
roundInfoCorner.Parent = roundInfoLabel;

// --- 結果表示フレーム ---
const resultsFrame = new Instance("Frame");
resultsFrame.Name = "Results";
resultsFrame.Size = new UDim2(0, 400, 0, 350);
resultsFrame.Position = new UDim2(0.5, -200, 0.5, -175);
resultsFrame.BackgroundColor3 = Color3.fromRGB(20, 20, 30);
resultsFrame.BackgroundTransparency = 0.2;
resultsFrame.Visible = false;
resultsFrame.Parent = screenGui;

const resultsCorner = new Instance("UICorner");
resultsCorner.CornerRadius = new UDim(0, 12);
resultsCorner.Parent = resultsFrame;

const resultsTitle = new Instance("TextLabel");
resultsTitle.Name = "Title";
resultsTitle.Size = new UDim2(1, 0, 0, 50);
resultsTitle.Position = new UDim2(0, 0, 0, 0);
resultsTitle.BackgroundTransparency = 1;
resultsTitle.Font = Enum.Font.GothamBold;
resultsTitle.TextSize = 32;
resultsTitle.TextColor3 = Color3.fromRGB(255, 200, 50);
resultsTitle.Text = "Round Results";
resultsTitle.Parent = resultsFrame;

const resultsListLayout = new Instance("UIListLayout");
resultsListLayout.SortOrder = Enum.SortOrder.LayoutOrder;
resultsListLayout.Padding = new UDim(0, 4);

const resultsContent = new Instance("Frame");
resultsContent.Name = "Content";
resultsContent.Size = new UDim2(1, -20, 1, -60);
resultsContent.Position = new UDim2(0, 10, 0, 55);
resultsContent.BackgroundTransparency = 1;
resultsContent.Parent = resultsFrame;
resultsListLayout.Parent = resultsContent;

// --- 公開関数 ---

export function showCountdown(roundNumber: number, seconds: number): void {
	roundInfoLabel.Text = `Round ${roundNumber}`;
	roundInfoLabel.Visible = true;
	countdownLabel.Visible = true;

	for (let i = seconds; i > 0; i--) {
		countdownLabel.Text = tostring(i);
		task.wait(1);
	}

	countdownLabel.Text = "REVEAL!";
	task.wait(0.5);
	countdownLabel.Visible = false;
}

export function showEliminatedMessage(): void {
	countdownLabel.Text = "ELIMINATED!";
	countdownLabel.TextColor3 = Color3.fromRGB(255, 80, 80);
	countdownLabel.Visible = true;

	task.delay(2, () => {
		countdownLabel.Visible = false;
		countdownLabel.TextColor3 = Color3.fromRGB(255, 255, 255);
	});
}

export function showSurvivedMessage(): void {
	countdownLabel.Text = "SAFE!";
	countdownLabel.TextColor3 = Color3.fromRGB(80, 255, 80);
	countdownLabel.Visible = true;

	task.delay(2, () => {
		countdownLabel.Visible = false;
		countdownLabel.TextColor3 = Color3.fromRGB(255, 255, 255);
	});
}

function clearResultsContent(): void {
	for (const child of resultsContent.GetChildren()) {
		if (child.IsA("TextLabel")) {
			child.Destroy();
		}
	}
}

function createResultRow(text: string, layoutOrder: number, color: Color3): void {
	const row = new Instance("TextLabel");
	row.Size = new UDim2(1, 0, 0, 30);
	row.BackgroundTransparency = 1;
	row.Font = Enum.Font.Gotham;
	row.TextSize = 20;
	row.TextColor3 = color;
	row.Text = text;
	row.TextXAlignment = Enum.TextXAlignment.Left;
	row.LayoutOrder = layoutOrder;
	row.Parent = resultsContent;
}

export function showRoundResults(rankings: PlayerRanking[], roundNumber: number): void {
	clearResultsContent();
	resultsTitle.Text = `Round ${roundNumber} Results`;
	resultsTitle.TextColor3 = Color3.fromRGB(255, 200, 50);

	let order = 0;
	for (const ranking of rankings) {
		const rankColors = [
			Color3.fromRGB(255, 215, 0),
			Color3.fromRGB(192, 192, 192),
			Color3.fromRGB(205, 127, 50),
		];
		const color = ranking.rank <= 3 ? rankColors[ranking.rank - 1] : Color3.fromRGB(200, 200, 200);
		const text = `#${ranking.rank}  ${ranking.playerName}  +${ranking.score}pt`;
		createResultRow(text, order, color);
		order++;
	}

	resultsFrame.Visible = true;

	task.delay(4, () => {
		resultsFrame.Visible = false;
	});
}

export function showGameResults(finalScores: PlayerScore[]): void {
	clearResultsContent();
	resultsTitle.Text = "Final Results";
	resultsTitle.TextColor3 = Color3.fromRGB(255, 100, 100);

	let order = 0;
	let rank = 1;
	for (const scoreData of finalScores) {
		const rankColors = [
			Color3.fromRGB(255, 215, 0),
			Color3.fromRGB(192, 192, 192),
			Color3.fromRGB(205, 127, 50),
		];
		const color = rank <= 3 ? rankColors[rank - 1] : Color3.fromRGB(200, 200, 200);
		const text = `#${rank}  ${scoreData.playerName}  ${scoreData.totalScore}pt`;
		createResultRow(text, order, color);
		order++;
		rank++;
	}

	resultsFrame.Visible = true;

	task.delay(5, () => {
		resultsFrame.Visible = false;
	});
}

export function hideRoundInfo(): void {
	roundInfoLabel.Visible = false;
}
