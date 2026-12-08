// Kamera podąża za celem i nie wychodzi poza mapę. Pozycja w pikselach świata.
export class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.viewW = 320;
    this.viewH = 180;
  }

  resize(viewW, viewH) {
    this.viewW = viewW;
    this.viewH = viewH;
  }

  follow(tx, ty, worldW, worldH, dt) {
    const goalX = tx - this.viewW / 2;
    const goalY = ty - this.viewH / 2;
    const t = Math.min(1, dt * 10);
    this.x += (goalX - this.x) * t;
    this.y += (goalY - this.y) * t;
    this.clamp(worldW, worldH);
  }

  // Mapa mniejsza niż widok (wnętrza) stoi na środku ekranu
  clamp(worldW, worldH) {
    this.x = worldW <= this.viewW ? (worldW - this.viewW) / 2 : Math.max(0, Math.min(this.x, worldW - this.viewW));
    this.y = worldH <= this.viewH ? (worldH - this.viewH) / 2 : Math.max(0, Math.min(this.y, worldH - this.viewH));
  }

  snap(tx, ty, worldW, worldH) {
    this.x = tx - this.viewW / 2;
    this.y = ty - this.viewH / 2;
    this.clamp(worldW, worldH);
  }
}
