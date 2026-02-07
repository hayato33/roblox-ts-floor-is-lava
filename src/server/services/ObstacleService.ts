import { Players, Workspace, Debris } from "@rbxts/services";
import {
	ARENA_CENTER,
	GRID_SIZE,
	TILE_SIZE,
	OBSTACLE_START_ROUND,
	OBSTACLE_SPAWN_INTERVAL_START,
	OBSTACLE_SPAWN_INTERVAL_MIN,
	OBSTACLE_SPAWN_INTERVAL_DECAY,
	OBSTACLE_SPEED_START,
	OBSTACLE_SPEED_MAX,
	OBSTACLE_SPEED_INCREMENT,
	OBSTACLE_SIZE,
	OBSTACLE_KNOCKBACK,
} from "shared/config";

let isSpawning = false;
let obstaclesFolder: Folder | undefined;

// 4方向の発射位置を計算
type Direction = "north" | "south" | "east" | "west";
const DIRECTIONS: Direction[] = ["north", "south", "east", "west"];

function getSpawnPosition(direction: Direction): { position: Vector3; velocity: Vector3 } {
	const arenaHalfSize = (GRID_SIZE * TILE_SIZE) / 2 + 5; // アリーナ外周
	const height = ARENA_CENTER.Y + 4; // プレイヤーの腰あたりの高さ

	switch (direction) {
		case "north":
			return {
				position: new Vector3(ARENA_CENTER.X, height, ARENA_CENTER.Z - arenaHalfSize),
				velocity: new Vector3(0, 0, 1),
			};
		case "south":
			return {
				position: new Vector3(ARENA_CENTER.X, height, ARENA_CENTER.Z + arenaHalfSize),
				velocity: new Vector3(0, 0, -1),
			};
		case "east":
			return {
				position: new Vector3(ARENA_CENTER.X + arenaHalfSize, height, ARENA_CENTER.Z),
				velocity: new Vector3(-1, 0, 0),
			};
		case "west":
			return {
				position: new Vector3(ARENA_CENTER.X - arenaHalfSize, height, ARENA_CENTER.Z),
				velocity: new Vector3(1, 0, 0),
			};
	}
}

function onObstacleHit(obstacle: Part, hit: BasePart): void {
	const character = hit.Parent as Model | undefined;
	if (!character) return;

	const humanoid = character.FindFirstChildOfClass("Humanoid");
	if (!humanoid) return;

	const player = Players.GetPlayerFromCharacter(character);
	if (!player) return;

	const humanoidRootPart = character.FindFirstChild("HumanoidRootPart") as Part | undefined;
	if (!humanoidRootPart) return;

	// ノックバック方向を計算（障害物の進行方向）
	const obstacleVelocity = obstacle.AssemblyLinearVelocity;
	if (obstacleVelocity.Magnitude < 1) return;

	const knockbackDirection = obstacleVelocity.Unit;
	const knockbackForce = knockbackDirection.mul(OBSTACLE_KNOCKBACK);

	// ノックバックを適用
	humanoidRootPart.AssemblyLinearVelocity = humanoidRootPart.AssemblyLinearVelocity.add(
		new Vector3(knockbackForce.X, 5, knockbackForce.Z),
	);
}

// 障害物タイプ
type ObstacleType = "normal" | "bouncing" | "homing";

function spawnObstacle(speed: number, roundNumber: number): void {
	if (!obstaclesFolder) return;

	// ランダムな方向を選択
	const direction = DIRECTIONS[math.random(0, DIRECTIONS.size() - 1)];
	const { position, velocity } = getSpawnPosition(direction);

	// X/Z方向にランダムなオフセットを追加（アリーナ範囲内）
	const arenaRange = (GRID_SIZE * TILE_SIZE) / 2 - 5;
	const offset =
		direction === "north" || direction === "south"
			? new Vector3(math.random(-arenaRange, arenaRange), 0, 0)
			: new Vector3(0, 0, math.random(-arenaRange, arenaRange));

	// ラウンド4以降でバリエーションを追加
	let obstacleType: ObstacleType = "normal";
	if (roundNumber >= 4) {
		const roll = math.random(1, 100);
		if (roll <= 20) {
			obstacleType = "homing";
		} else if (roll <= 50) {
			obstacleType = "bouncing";
		}
	}

	const obstacle = new Instance("Part");
	obstacle.Name = `Obstacle_${obstacleType}`;
	obstacle.Shape = Enum.PartType.Ball;
	obstacle.Size = new Vector3(OBSTACLE_SIZE, OBSTACLE_SIZE, OBSTACLE_SIZE);
	obstacle.Position = position.add(offset);
	obstacle.Anchored = false;
	obstacle.CanCollide = true;
	obstacle.Material = Enum.Material.Neon;
	obstacle.Parent = obstaclesFolder;

	// 安定して水平に飛ばすためのBodyVelocity (高さを維持し、速度も固定)
	const bodyVelocity = new Instance("BodyVelocity");
	bodyVelocity.MaxForce = new Vector3(math.huge, math.huge, math.huge);
	bodyVelocity.Velocity = velocity.mul(speed);
	bodyVelocity.Parent = obstacle;

	// タイプ別の色と挙動
	switch (obstacleType) {
		case "bouncing":
			obstacle.BrickColor = new BrickColor("Bright green");
			obstacle.CustomPhysicalProperties = new PhysicalProperties(1, 0, 1, 1, 1);
			break;
		case "homing":
			obstacle.BrickColor = new BrickColor("Bright violet");
			obstacle.Size = new Vector3(OBSTACLE_SIZE * 0.8, OBSTACLE_SIZE * 0.8, OBSTACLE_SIZE * 0.8);
			// 追尾ロジック
			task.spawn(() => {
				let lifetime = 0;
				while (obstacle.Parent && lifetime < 5) {
					const players = Players.GetPlayers();
					let closestPlayer: Player | undefined;
					let closestDist = math.huge;
					for (const player of players) {
						const char = player.Character;
						if (!char) continue;
						const hrp = char.FindFirstChild("HumanoidRootPart") as Part | undefined;
						if (!hrp) continue;
						const dist = hrp.Position.sub(obstacle.Position).Magnitude;
						if (dist < closestDist) {
							closestDist = dist;
							closestPlayer = player;
						}
					}
					if (closestPlayer?.Character) {
						const hrp = closestPlayer.Character.FindFirstChild("HumanoidRootPart") as Part | undefined;
						if (hrp) {
							const dir = hrp.Position.sub(obstacle.Position).Unit;
							bodyVelocity.Velocity = dir.mul(speed * 0.7);
						}
					}
					task.wait(0.2);
					lifetime += 0.2;
				}
			});
			break;
		default:
			obstacle.BrickColor = new BrickColor("Bright orange");
			break;
	}

	// 衝突イベント
	obstacle.Touched.Connect((hit) => onObstacleHit(obstacle, hit));

	// 一定時間後に自動削除
	Debris.AddItem(obstacle, 5);
}

/** ラウンド番号に応じたスポーン間隔を計算 */
function getSpawnInterval(roundNumber: number): number {
	const roundsAfterStart = roundNumber - OBSTACLE_START_ROUND;
	const interval = OBSTACLE_SPAWN_INTERVAL_START - OBSTACLE_SPAWN_INTERVAL_DECAY * roundsAfterStart;
	return math.max(interval, OBSTACLE_SPAWN_INTERVAL_MIN);
}

/** ラウンド番号に応じた速度を計算 */
function getObstacleSpeed(roundNumber: number): number {
	const roundsAfterStart = roundNumber - OBSTACLE_START_ROUND;
	const speed = OBSTACLE_SPEED_START + OBSTACLE_SPEED_INCREMENT * roundsAfterStart;
	return math.min(speed, OBSTACLE_SPEED_MAX);
}

/** 障害物のスポーンを開始 */
export function startSpawning(roundNumber: number): void {
	if (roundNumber < OBSTACLE_START_ROUND) return;

	isSpawning = true;

	// 障害物用フォルダを作成
	if (obstaclesFolder) {
		obstaclesFolder.Destroy();
	}
	obstaclesFolder = new Instance("Folder");
	obstaclesFolder.Name = "Obstacles";
	obstaclesFolder.Parent = Workspace;

	const spawnInterval = getSpawnInterval(roundNumber);
	const speed = getObstacleSpeed(roundNumber);

	// ラウンドが進むほど一度にスポーンする数も増やす（例：2ラウンドごとに1つ追加）
	const spawnCount = math.max(1, math.floor((roundNumber - OBSTACLE_START_ROUND) / 2) + 1);

	print(`[ObstacleService] Starting obstacles: interval=${spawnInterval}s, speed=${speed}, count=${spawnCount}`);

	// スポーンループ
	task.spawn(() => {
		while (isSpawning) {
			for (let i = 0; i < spawnCount; i++) {
				spawnObstacle(speed, roundNumber);
			}
			task.wait(spawnInterval);
		}
	});
}

/** 障害物のスポーンを停止し、クリーンアップ */
export function stopSpawning(): void {
	isSpawning = false;

	if (obstaclesFolder) {
		obstaclesFolder.Destroy();
		obstaclesFolder = undefined;
	}

	print("[ObstacleService] Obstacles stopped and cleaned up");
}
