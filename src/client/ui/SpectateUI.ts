import { Players, Workspace, UserInputService } from "@rbxts/services";

const player = Players.LocalPlayer;
const camera = Workspace.CurrentCamera!;
const playerGui = player.WaitForChild("PlayerGui") as PlayerGui;

let spectating = false;
let targetIndex = 0;
let inputConnection: RBXScriptConnection | undefined;

// --- UI ---
const screenGui = new Instance("ScreenGui");
screenGui.Name = "SpectateUI";
screenGui.ResetOnSpawn = false;
screenGui.Parent = playerGui;

const spectateLabel = new Instance("TextLabel");
spectateLabel.Name = "SpectateInfo";
spectateLabel.Size = new UDim2(0, 350, 0, 40);
spectateLabel.Position = new UDim2(0.5, -175, 1, -60);
spectateLabel.BackgroundColor3 = Color3.fromRGB(0, 0, 0);
spectateLabel.BackgroundTransparency = 0.5;
spectateLabel.Font = Enum.Font.GothamBold;
spectateLabel.TextSize = 18;
spectateLabel.TextColor3 = Color3.fromRGB(255, 255, 255);
spectateLabel.Text = "";
spectateLabel.Visible = false;
spectateLabel.Parent = screenGui;

const spectateCorner = new Instance("UICorner");
spectateCorner.CornerRadius = new UDim(0, 8);
spectateCorner.Parent = spectateLabel;

// --- ロジック ---

function getAliveTargets(): Player[] {
	return Players.GetPlayers().filter((p) => {
		if (p === player) return false;
		const character = p.Character;
		if (!character) return false;
		const humanoid = character.FindFirstChildOfClass("Humanoid");
		if (!humanoid || humanoid.Health <= 0) return false;
		return true;
	});
}

function setTarget(target: Player): void {
	const character = target.Character;
	if (!character) return;
	const humanoid = character.FindFirstChildOfClass("Humanoid");
	if (!humanoid) return;

	camera.CameraSubject = humanoid;
	spectateLabel.Text = `Spectating: ${target.Name}  [Q / E to switch]`;
}

function cycleTarget(direction: number): void {
	const targets = getAliveTargets();
	if (targets.size() === 0) return;

	targetIndex = (targetIndex + direction) % targets.size();
	if (targetIndex < 0) targetIndex = targets.size() - 1;

	setTarget(targets[targetIndex]);
}

export function startSpectating(): void {
	if (spectating) return;

	const targets = getAliveTargets();
	if (targets.size() === 0) return;

	spectating = true;
	targetIndex = 0;
	setTarget(targets[0]);
	spectateLabel.Visible = true;

	inputConnection = UserInputService.InputBegan.Connect((input, gameProcessed) => {
		if (gameProcessed) return;
		if (input.KeyCode === Enum.KeyCode.E) {
			cycleTarget(1);
		} else if (input.KeyCode === Enum.KeyCode.Q) {
			cycleTarget(-1);
		}
	});
}

export function stopSpectating(): void {
	if (!spectating) return;

	spectating = false;
	spectateLabel.Visible = false;

	if (inputConnection) {
		inputConnection.Disconnect();
		inputConnection = undefined;
	}

	// カメラを自分に戻す
	const character = player.Character;
	if (character) {
		const humanoid = character.FindFirstChildOfClass("Humanoid");
		if (humanoid) {
			camera.CameraSubject = humanoid;
		}
	}
}

export function isSpectating(): boolean {
	return spectating;
}
