/**
 * Global physical scale constants for the unified cinematic world.
 * Ensures consistent proportions across all rendering systems.
 * Human baseline is 1.0.
 */

export const SCALE_CONSTANTS = {
  // Base reference
  HUMAN_BASELINE: 1.0,
  
  // Characters
  SOLDIER: 1.45,   // 45% larger than old baseline to be emotional focal point
  CHILD: 2.0,      // Increased to match soldier world mass
  ELDER: 3.0,
  FARMER: 3.0,

  // Environment & Props
  TREE_SMALL: 2.0,
  TREE_LARGE: 3.2,
  LANTERN_POLE: 1.3, // Slightly taller than a soldier
  BAMBOO_HUT: 3.5,
  TRENCH: 2.0,
  FLAG: 1.5,
  
  // Background
  MOUNTAIN: 12.0,
  HILL: 6.0,
  CLOUD: 8.0,

  // Camera & Depth Settings
  GROUND_Y_RATIO_WAR: 0.82,  // Lower horizon in war mode (more sky focus)
  GROUND_Y_RATIO_PEACE: 0.78, // More foreground in peace mode
};
