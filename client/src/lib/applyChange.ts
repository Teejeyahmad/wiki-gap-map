import type { GapChangeEvent, GapItem } from '@gapmap/shared';

// Pure function: same input, same output, no side effects.
// The live feed will call this for every message the server sends.
// export function applyChange(
//   items: readonly GapItem[],
//   change: ChangeMessage,
// ): GapItem[] {
//   return items.map((item) =>
//     item.qid === change.qid
//       ? { ...item, state: { ...item.state, [change.lang]: change.state } }
//       : item,
//   );
// }

export function applyChange(items: GapItem[], msg: GapChangeEvent): GapItem[] {
  return items.map((item) => {
    if (item.qid !== msg.qid) return item;

    const nextState = {
      ...item.state,
      [msg.lang]: msg.state,
    };

    if (msg.state === 'open') {
      const { [msg.lang]: _removed, ...restUrls } = item.urls ?? {};
      const { urls: _omitUrls, ...baseItem } = item;
      return Object.keys(restUrls).length > 0
        ? { ...baseItem, urls: restUrls, state: nextState }
        : { ...baseItem, state: nextState };
    }

    if (msg.url) {
      return {
        ...item,
        urls: { ...item.urls, [msg.lang]: msg.url },
        state: nextState,
      };
    }

    return {
      ...item,
      state: nextState,
    };
  });
}
