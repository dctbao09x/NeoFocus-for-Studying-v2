export interface Vehicle {
  id: string;
  type: 'tank';
  x: number; // 0 to 1 normalized
  speed: number;
  alpha: number;
}

export class VehicleAI {
  private vehicles: Vehicle[] = [];

  constructor(seed: number) {
    // Initialize with 2 epic tanks
    this.vehicles = [
      { id: 'tank-1', type: 'tank', x: -0.1, speed: 0.0004, alpha: 1.0 },
      { id: 'tank-2', type: 'tank', x: 0.5, speed: 0.0004, alpha: 1.0 },
    ];
  }

  update(delta: number, time: number, ws: any): void {
    if (ws.era !== 'war') {
       this.vehicles.forEach(v => v.alpha = Math.max(0, v.alpha - 0.01 * delta));
       return;
    }
    
    this.vehicles.forEach(v => v.alpha = Math.min(1, v.alpha + 0.01 * delta));

    if (ws.isInFocus && !ws.isPaused) {
      this.vehicles.forEach(v => {
        // Tanks move with the soldiers (marching speed)
        v.x += v.speed * delta;
        if (v.x > 1.2) v.x = -0.2;
      });
    }
  }

  getVehicles(): Vehicle[] {
    return this.vehicles;
  }
}
