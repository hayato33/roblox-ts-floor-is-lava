// ゲーム設定定数

// グリッド
export const GRID_SIZE = 10;
export const TILE_SIZE = 8;
export const TILE_HEIGHT = 1;

// プレイヤー
export const MIN_PLAYERS = 1; // テスト用（本番は2）

// ラウンド
export const ROUND_COUNTDOWN = 5;
export const REVEAL_PAUSE = 0; // セーフ/アウト表示と同時に崩壊
export const POST_COLLAPSE_WAIT = 3; // 崩壊後の判定待ち（秒）
export const NEXT_ROUND_DELAY = 3; // 次ラウンドまでの待機（秒）
export const MAX_ROUNDS = 10;

// セーフ率（ラウンドが進むほど減る）
export const SAFE_RATIO_START = 0.5; // ラウンド1: 50%セーフ
export const SAFE_RATIO_DECAY = 0.05; // ラウンドごとに5%減少
export const SAFE_RATIO_MIN = 0.15; // 最低15%はセーフ

// スコア
export const SCORE_1ST = 10;
export const SCORE_2ND = 5;
export const SCORE_3RD = 3;
export const SCORE_OTHER = 1;

// 座標
export const ARENA_CENTER = new Vector3(0, 20, 0);
export const LAVA_POSITION = new Vector3(0, 0, 0);
export const LAVA_SIZE = new Vector3(GRID_SIZE * TILE_SIZE + 20, 2, GRID_SIZE * TILE_SIZE + 20);

// 待機エリア（アリーナ上空）
export const SPAWN_POSITION = new Vector3(0, 30, 0);

// 障害物
export const OBSTACLE_START_ROUND = 2; // 障害物が発生し始めるラウンド
export const OBSTACLE_SPAWN_INTERVAL_START = 1.0; // 初期スポーン間隔（秒）を短縮
export const OBSTACLE_SPAWN_INTERVAL_MIN = 0.5; // 最小スポーン間隔を短縮
export const OBSTACLE_SPAWN_INTERVAL_DECAY = 0.15; // ラウンドごとの減少
export const OBSTACLE_SPEED_START = 35; // 初期速度を少しアップ
export const OBSTACLE_SPEED_MAX = 50; // 最大速度をアップ
export const OBSTACLE_SPEED_INCREMENT = 5; // ラウンドごとの増加
export const OBSTACLE_SIZE = 8; // 障害物サイズを5から8に拡大
export const OBSTACLE_KNOCKBACK = 10; // ノックバック力を20から10に低減

// 縮小アリーナ
export const SHRINK_START_ROUND = 5; // 縮小が始まるラウンド
export const SHRINK_AMOUNT = 1; // ラウンドごとに外周何列を削除
export const MIN_GRID_SIZE = 6; // 最小グリッドサイズ

// プッシュ機能
export const PUSH_FORCE = 20; // プッシュ力
export const PUSH_COOLDOWN = 0.5; // プッシュのクールダウン（秒）
