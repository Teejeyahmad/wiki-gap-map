import type { ChangeMessage, GapItem } from '@gapmap/shared';

// Pure function: same input, same output, no side effects.
// The live feed will call this for every message the server sends.
export function applyChange(
  items: readonly GapItem[],
  change: ChangeMessage,
): GapItem[] {
  return items.map((item) =>
    item.qid === change.qid
      ? { ...item, state: { ...item.state, [change.lang]: change.state } }
      : item,
  );
}
