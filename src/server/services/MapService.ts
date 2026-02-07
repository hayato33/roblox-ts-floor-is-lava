import { Workspace } from "@rbxts/services";
import {
	GRID_SIZE,
	TILE_SIZE,
	TILE_HEIGHT,
	ARENA_CENTER,
	LAVA_POSITION,
	LAVA_SIZE,
	SPAWN_POSITION,
	SAFE_RATIO_START,
	SAFE_RATIO_DECAY,
	SAFE_RATIO_MIN,
	SHRINK_START_ROUND,
	SHRINK_AMOUNT,
	MIN_GRID_SIZE,
} from "shared/config";

const DEFAULT_COLOR = new BrickColor("Medium stone grey");
const SAFE_COLOR = Color3.fromRGB(80, 220, 80);
const OUT_COLOR = Color3.fromRGB(220, 50, 50);
const LAVA_COLOR = new BrickColor("Really red");

let arenaFolder: Folder | undefined;
let lavaPart: Part | undefined;
let spawnPart: SpawnLocation | undefined;

const tiles = new Map<string, Part>();
const safeTileIds = new Set<string>();

function getTileId(row: number, col: number): string {
	return `Tile_${row}_${col}`;
}

export function generateSpawn(): void {
	if (spawnPart) return;

	// スポーン用の足場（アリーナ再生成中に落ちないように）
	const platform = new Instance("Part");
	platform.Name = "SpawnPlatform";
	platform.Size = new Vector3(12, 1, 12);
	platform.Position = SPAWN_POSITION;
	platform.Anchored = true;
	platform.Transparency = 1;
	platform.Parent = Workspace;

	spawnPart = new Instance("SpawnLocation");
	spawnPart.Name = "MainSpawn";
	spawnPart.Size = new Vector3(8, 1, 8);
	spawnPart.Position = SPAWN_POSITION.add(new Vector3(0, 1, 0));
	spawnPart.Anchored = true;
	spawnPart.Transparency = 1;
	spawnPart.CanCollide = false;
	spawnPart.Parent = Workspace;
}

export function generateLava(): Part {
	if (lavaPart) return lavaPart;

	lavaPart = new Instance("Part");
	lavaPart.Name = "Lava";
	lavaPart.Size = LAVA_SIZE;
	lavaPart.Position = LAVA_POSITION;
	lavaPart.Anchored = true;
	lavaPart.BrickColor = LAVA_COLOR;
	lavaPart.Material = Enum.Material.Neon;
	lavaPart.Transparency = 0.3;
	lavaPart.Parent = Workspace;

	return lavaPart;
}

/** ラウンド番号に応じたグリッドサイズを計算 */
function getEffectiveGridSize(roundNumber: number): number {
	if (roundNumber < SHRINK_START_ROUND) return GRID_SIZE;
	const shrinkRounds = roundNumber - SHRINK_START_ROUND + 1;
	const newSize = GRID_SIZE - SHRINK_AMOUNT * shrinkRounds;
	return math.max(newSize, MIN_GRID_SIZE);
}

export function generateArena(roundNumber: number = 1): void {
	if (arenaFolder) {
		arenaFolder.Destroy();
	}
	tiles.clear();
	safeTileIds.clear();

	arenaFolder = new Instance("Folder");
	arenaFolder.Name = "Arena";
	arenaFolder.Parent = Workspace;

	const effectiveSize = getEffectiveGridSize(roundNumber);
	const gridOffset = ((effectiveSize - 1) * TILE_SIZE) / 2;

	for (let row = 0; row < effectiveSize; row++) {
		for (let col = 0; col < effectiveSize; col++) {
			const tile = new Instance("Part");
			const tileId = getTileId(row, col);

			tile.Name = tileId;
			tile.Size = new Vector3(TILE_SIZE - 0.2, TILE_HEIGHT, TILE_SIZE - 0.2);
			tile.Position = ARENA_CENTER.add(
				new Vector3(col * TILE_SIZE - gridOffset, 0, row * TILE_SIZE - gridOffset),
			);
			tile.Anchored = true;
			tile.BrickColor = DEFAULT_COLOR;
			tile.Material = Enum.Material.SmoothPlastic;
			tile.Parent = arenaFolder;

			tiles.set(tileId, tile);
		}
	}

	print(`[MapService] Arena generated: ${effectiveSize}x${effectiveSize} (Round ${roundNumber})`);
}

/** ラウンド番号に応じたセーフ率を計算 */
function getSafeRatio(roundNumber: number): number {
	const ratio = SAFE_RATIO_START - SAFE_RATIO_DECAY * (roundNumber - 1);
	return math.max(ratio, SAFE_RATIO_MIN);
}

/** セーフ/アウトをランダムに決定し、色で表示する */
export function revealTiles(roundNumber: number): void {
	safeTileIds.clear();

	const allTileIds: string[] = [];
	tiles.forEach((_, tileId) => {
		allTileIds.push(tileId);
	});

	// シャッフル
	for (let i = allTileIds.size() - 1; i > 0; i--) {
		const j = math.random(0, i);
		const temp = allTileIds[i];
		allTileIds[i] = allTileIds[j];
		allTileIds[j] = temp;
	}

	const safeRatio = getSafeRatio(roundNumber);
	const safeCount = math.max(1, math.floor(allTileIds.size() * safeRatio));

	// セーフタイルを決定
	for (let i = 0; i < allTileIds.size(); i++) {
		const tileId = allTileIds[i];
		const tile = tiles.get(tileId);
		if (!tile) continue;

		if (i < safeCount) {
			safeTileIds.add(tileId);
			tile.Color = SAFE_COLOR;
			tile.Material = Enum.Material.Neon;
		} else {
			tile.Color = OUT_COLOR;
			tile.Material = Enum.Material.Neon;
		}
	}
}

/** アウトタイルを崩壊させる（CanCollide=false → 消滅） */
export function collapseOutTiles(): void {
	tiles.forEach((tile, tileId) => {
		if (!safeTileIds.has(tileId)) {
			tile.CanCollide = false;
			tile.Anchored = false;
		}
	});
}

/** 全タイルをリセット色に戻す（次ラウンド準備用ではなくgenerateArenaを使う） */
export function getArenaSpawnPositions(count: number): Vector3[] {
	const positions: Vector3[] = [];
	const allTileIds: string[] = [];
	tiles.forEach((_, tileId) => {
		allTileIds.push(tileId);
	});

	// シャッフル
	for (let i = allTileIds.size() - 1; i > 0; i--) {
		const j = math.random(0, i);
		const temp = allTileIds[i];
		allTileIds[i] = allTileIds[j];
		allTileIds[j] = temp;
	}

	for (let i = 0; i < math.min(count, allTileIds.size()); i++) {
		const tile = tiles.get(allTileIds[i]);
		if (tile) {
			positions.push(tile.Position.add(new Vector3(0, 3, 0)));
		}
	}

	return positions;
}

export function getTileCount(): number {
	return tiles.size();
}
