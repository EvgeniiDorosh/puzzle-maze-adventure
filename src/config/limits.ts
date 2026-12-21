/**
 * Hardcoded limits from the brief (§7). These are in code on purpose, so a configuration
 * cannot make a Level unplayable. Changing them is a code change.
 */
export const LIMITS = {
  /** Minimum total grid side, including the outer wall (5×5 playable). */
  minGridSide: 7,
  /** Maximum total grid side. Provisional until tested with the generator. */
  maxGridSide: 100,
  /** Maximum braidFactor. Some dead ends usually remain. */
  maxBraidFactor: 0.8,
} as const;
