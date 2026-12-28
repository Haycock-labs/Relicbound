/**
 * The 5 x 5 battlefield. A tile is a whole number from 0 (top left) to 24 (bottom right), so it can be
 * stored, compared and sent anywhere. Movement and reach both count steps along rows and columns.
 */
export const GRID_SIZE = 5;
export const TILE_COUNT = GRID_SIZE * GRID_SIZE;

export const toTile = (row, column) => row * GRID_SIZE + column;
export const rowOf = (tile) => Math.floor(tile / GRID_SIZE);
export const columnOf = (tile) => tile % GRID_SIZE;
export const isTile = (value) => Number.isInteger(value) && value >= 0 && value < TILE_COUNT;

/** Steps between two tiles, ignoring anything in the way. */
export const distance = (a, b) => Math.abs(rowOf(a) - rowOf(b)) + Math.abs(columnOf(a) - columnOf(b));

export function neighbours(tile) {
  const row = rowOf(tile);
  const column = columnOf(tile);
  return [[row - 1, column], [row, column - 1], [row, column + 1], [row + 1, column]]
    .filter(([r, c]) => r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE)
    .map(([r, c]) => toTile(r, c));
}

/**
 * Every free tile that can be walked to, with its cost in steps. `blocked` holds tiles nobody can enter,
 * so a creature walks around obstacles and other creatures. The starting tile is not included.
 * @returns {Map<number, number>}
 */
export function reachable(from, steps, blocked) {
  const costs = new Map([[from, 0]]);
  const queue = [from];
  for (const tile of queue) {
    const cost = costs.get(tile) + 1;
    if (cost > steps) continue;
    for (const next of neighbours(tile)) {
      if (costs.has(next) || blocked.has(next)) continue;
      costs.set(next, cost);
      queue.push(next);
    }
  }
  costs.delete(from);
  return costs;
}
