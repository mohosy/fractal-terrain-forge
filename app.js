const canvas = document.getElementById("map");
const ctx = canvas.getContext("2d");

const seedInput = document.getElementById("seedInput");
const roughnessInput = document.getElementById("roughnessInput");
const waterInput = document.getElementById("waterInput");
const erosionInput = document.getElementById("erosionInput");

const roughnessValue = document.getElementById("roughnessValue");
const waterValue = document.getElementById("waterValue");
const erosionValue = document.getElementById("erosionValue");

const landRatio = document.getElementById("landRatio");
const mountainRatio = document.getElementById("mountainRatio");
const avgElevation = document.getElementById("avgElevation");

const generateBtn = document.getElementById("generateBtn");
const randomBtn = document.getElementById("randomBtn");

const cols = 140;
const rows = 88;
const cellW = canvas.width / cols;
const cellH = canvas.height / rows;

let terrain = [];

function mulberry32(seed) {
  let t = seed >>> 0;
  return function rng() {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise(x, y, rand) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;

  function hash(ix, iy) {
    const prev = rand();
    const s = (ix * 73856093) ^ (iy * 19349663);
    const f = Math.sin(s * 12.9898 + 78.233) * 43758.5453;
    return (f - Math.floor(f) + prev) % 1;
  }

  const v00 = hash(xi, yi);
  const v10 = hash(xi + 1, yi);
  const v01 = hash(xi, yi + 1);
  const v11 = hash(xi + 1, yi + 1);

  const ux = xf * xf * (3 - 2 * xf);
  const uy = yf * yf * (3 - 2 * yf);

  const a = v00 * (1 - ux) + v10 * ux;
  const b = v01 * (1 - ux) + v11 * ux;
  return a * (1 - uy) + b * uy;
}

function fbm(nx, ny, rand, roughness) {
  let amplitude = 1;
  let frequency = 1;
  let sum = 0;
  let totalAmp = 0;

  for (let i = 0; i < 6; i += 1) {
    sum += valueNoise(nx * frequency, ny * frequency, rand) * amplitude;
    totalAmp += amplitude;
    amplitude *= 0.5 * roughness;
    frequency *= 2;
  }

  return sum / totalAmp;
}

function applyErosion(passes) {
  for (let pass = 0; pass < passes; pass += 1) {
    const next = terrain.map((row) => row.slice());
    for (let r = 1; r < rows - 1; r += 1) {
      for (let c = 1; c < cols - 1; c += 1) {
        const center = terrain[r][c];
        const neighbors =
          terrain[r - 1][c] + terrain[r + 1][c] + terrain[r][c - 1] + terrain[r][c + 1] + center;
        next[r][c] = neighbors / 5;
      }
    }
    terrain = next;
  }
}

function biomeColor(h, water) {
  if (h < water - 0.08) return "#1c4f8e";
  if (h < water) return "#2f74ba";
  if (h < water + 0.03) return "#d7c892";
  if (h < 0.62) return "#4d8f4f";
  if (h < 0.75) return "#366e3a";
  if (h < 0.88) return "#7f7a72";
  return "#e9edf3";
}

function generateTerrain() {
  const seed = Number(seedInput.value) || 1;
  const roughness = Number(roughnessInput.value);
  const water = Number(waterInput.value);
  const erosion = Number(erosionInput.value);

  const rand = mulberry32(seed);
  terrain = [];

  for (let r = 0; r < rows; r += 1) {
    const row = [];
    for (let c = 0; c < cols; c += 1) {
      const nx = (c / cols) * 6;
      const ny = (r / rows) * 5;
      const base = fbm(nx, ny, rand, roughness);

      const dx = c / cols - 0.5;
      const dy = r / rows - 0.5;
      const radial = Math.hypot(dx * 1.3, dy * 1.1);
      const islandMask = Math.max(0, 1 - radial * 1.45);

      row.push(base * 0.75 + islandMask * 0.45);
    }
    terrain.push(row);
  }

  applyErosion(erosion);
  drawTerrain();
  computeStats(water);
}

function drawTerrain() {
  const water = Number(waterInput.value);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const h = terrain[r][c];
      ctx.fillStyle = biomeColor(h, water);
      ctx.fillRect(c * cellW, r * cellH, cellW + 0.7, cellH + 0.7);
    }
  }
}

function computeStats(water) {
  let land = 0;
  let mountain = 0;
  let sum = 0;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const h = terrain[r][c];
      sum += h;
      if (h > water) land += 1;
      if (h > 0.8) mountain += 1;
    }
  }

  const count = rows * cols;
  landRatio.textContent = `${((land / count) * 100).toFixed(1)}%`;
  mountainRatio.textContent = `${((mountain / count) * 100).toFixed(1)}%`;
  avgElevation.textContent = (sum / count).toFixed(3);
}

function syncLabels() {
  roughnessValue.textContent = Number(roughnessInput.value).toFixed(2);
  waterValue.textContent = Number(waterInput.value).toFixed(2);
  erosionValue.textContent = erosionInput.value;
}

[roughnessInput, waterInput, erosionInput].forEach((el) => {
  el.addEventListener("input", () => {
    syncLabels();
    generateTerrain();
  });
});

generateBtn.addEventListener("click", generateTerrain);
randomBtn.addEventListener("click", () => {
  seedInput.value = String(Math.floor(Math.random() * 1000000));
  generateTerrain();
});

syncLabels();
generateTerrain();
