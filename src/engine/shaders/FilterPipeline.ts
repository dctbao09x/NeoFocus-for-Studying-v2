/**
 * FilterPipeline — post-processing layer.
 * Wave 3: Era-aware bloom and color grading.
 * Adds a soft filmic bloom, adjusts contrast based on era
 * (high contrast in war, softer in peace).
 */
import { Container, ColorMatrixFilter, BlurFilter } from 'pixi.js';
import type { WorldState } from '../../core/WorldState';
import { lerp } from '../../core/constants';

export class FilterPipeline {
  private colorFilter: ColorMatrixFilter;
  private bloomFilter: BlurFilter;
  private targetContrast = 0;
  private targetBrightness = 0;

  constructor(private stage: Container) {
    this.colorFilter = new ColorMatrixFilter();

    // We simulate bloom by adding a blur filter to the whole stage,
    // but in a real production app with better performance budgets,
    // we would use a dedicated BloomFilter from pixi-filters or
    // render bright areas to a separate texture and blur that.
    // For this simulation, we'll use a very slight blur to soften the pixel art.
    this.bloomFilter = new BlurFilter();
    this.bloomFilter.blur = 0;
    this.bloomFilter.quality = 2;

    this.stage.filters = [this.colorFilter, this.bloomFilter];
  }

  update(delta: number, ws: WorldState): void {
    // Determine target color grading based on era and focus state
    let desiredContrast = 0;
    let desiredBrightness = 0;
    let desiredBloom = 0;

    if (ws.era === 'war') {
      desiredContrast = 0.15; // Higher contrast for dramatic war
      desiredBrightness = -0.05; // Slightly darker overall
    } else if (ws.era === 'recovery') {
      desiredContrast = 0.05;
      desiredBrightness = 0;
    } else if (ws.era === 'peace') {
      desiredContrast = -0.05; // Softer contrast for peace
      desiredBrightness = 0.05; // Brighter overall
    }

    // Boost contrast/bloom slightly during focus
    if (ws.isInFocus) {
      desiredContrast += 0.1;
      desiredBloom = 0.4 + ws.focusEnergy * 0.4;
    } else if (ws.isInBreak) {
      desiredContrast -= 0.1; // Soften break
      desiredBrightness -= 0.1; // Dim break
      desiredBloom = 0.2;
    }

    // Interpolate values smoothly
    this.targetContrast = lerp(this.targetContrast, desiredContrast, 0.02 * delta);
    this.targetBrightness = lerp(this.targetBrightness, desiredBrightness, 0.02 * delta);
    this.bloomFilter.blur = lerp(this.bloomFilter.blur, desiredBloom, 0.05 * delta);

    // Apply color matrix
    this.colorFilter.reset();
    if (Math.abs(this.targetContrast) > 0.01) {
      this.colorFilter.contrast(this.targetContrast, true);
    }
    if (Math.abs(this.targetBrightness) > 0.01) {
      this.colorFilter.brightness(1 + this.targetBrightness, true);
    }

    // Add filmic noise/grain via color matrix technique (brightness shift per pixel)
    // We achieve a lightweight noise by tweaking brightness slightly randomly if needed,
    // but PIXI's ColorMatrixFilter doesn't have a direct noise function.
    // Instead, we will simulate noise by using CSS noise on the main container later,
    // or rely on the UI noise texture for the overall filmic feel.
    // For the color grading:

    // Warm/cool tinting based on era
    if (ws.era === 'war') {
      this.colorFilter.tint(0xffebcd, true); // Warm brownish tint
    } else if (ws.era === 'recovery') {
      this.colorFilter.tint(0xe0f0ff, true); // Cool bluish tint
    } else if (ws.era === 'peace') {
      this.colorFilter.tint(0xfffae6, true); // Warm golden tint
    }
  }

  destroy(): void {
    this.stage.filters = null;
    this.colorFilter.destroy();
    this.bloomFilter.destroy();
  }
}
