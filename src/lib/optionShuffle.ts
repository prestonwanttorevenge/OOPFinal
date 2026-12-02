export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;

export const SHUFFLE_OPTIONS_STORAGE_KEY = 'oop_arena_shuffle_options';

export function loadShuffleOptionsPref(): boolean {
  try {
    const saved = localStorage.getItem(SHUFFLE_OPTIONS_STORAGE_KEY);
    if (saved === null) return true;
    return saved !== 'false';
  } catch {
    return true;
  }
}

export function saveShuffleOptionsPref(val: boolean): void {
  try {
    localStorage.setItem(SHUFFLE_OPTIONS_STORAGE_KEY, val ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

const POSITIONAL_REF_RE =
  /\b(all of the|none of the|both [a-h]|cả [a-h]|tất cả|không có phương án nào|đáp án [a-h])\b/i;

export function hasPositionalReference(options: string[]): boolean {
  return options.some((opt) => POSITIONAL_REF_RE.test(opt));
}

function fnv1aHash(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Return a deterministic permutation of option indices `[0..options.length-1]`.
 * Preserves canonical index order if disabled or options refer to positions (e.g. "All of the above").
 */
export function getOptionOrder(
  questionId: string,
  options: string[],
  seed: number,
  enabled: boolean
): number[] {
  const order = options.map((_, i) => i);
  if (!enabled || options.length <= 1 || hasPositionalReference(options)) {
    return order;
  }

  let state = fnv1aHash(`${questionId}:${seed}`) || 1;
  for (let i = order.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
