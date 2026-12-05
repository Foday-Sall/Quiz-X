/**
 * Fur mascot engine: draws a furry shape (heart, card or folder) on a canvas and lets the
 * pointer "pet" it — strands bend with a spring and settle back. Based on the feral-fur
 * engine (https://feralui.dev/fur). Used by the <FurMascot> component.
 */

export type FurShape = 'folder' | 'card' | 'heart';

export interface CoatOptions {
    color: string;
    shape: FurShape;
    fluff: number;
    density: number;
    mess: number;
    seed: number;
    padColor?: string;
}

export interface FurOptions extends CoatOptions {
    pettable?: boolean;
}

interface Silhouette {
    mask: Uint8ClampedArray;
    stencil: HTMLCanvasElement;
    solidStencil: HTMLCanvasElement;
    peri: { x: number; y: number; nx: number; ny: number; hole: boolean }[];
    insideCount: number;
}

// ——— constants ———
const STRIDE = 7;
const CELL = 48;
const SPRING = 0.1;
const DAMP = 0.88;
const SETTLED = 4e-3;

// ——— PRNG ———
function mulberry32(seedIn: number) {
    let t = seedIn >>> 0;
    return () => {
        t += 0x6d2b79f5;
        let r = Math.imul(t ^ (t >>> 15), 1 | t);
        r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
        return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
}

// ——— color helpers ———
let hslProbe: CanvasRenderingContext2D | null = null;
function toHsl(colorIn: string): [number, number, number] {
    if (!hslProbe) {
        const cv = document.createElement('canvas');
        cv.width = cv.height = 1;
        hslProbe = cv.getContext('2d');
    }
    const x = hslProbe!;
    x.fillStyle = '#000';
    x.fillStyle = colorIn;
    const std = x.fillStyle;
    let r = 0,
        g = 0,
        b = 0;
    if (std.startsWith('#')) {
        r = parseInt(std.slice(1, 3), 16);
        g = parseInt(std.slice(3, 5), 16);
        b = parseInt(std.slice(5, 7), 16);
    } else {
        const m = std.match(/[\d.]+/g);
        if (m) [r, g, b] = [Number(m[0]), Number(m[1]), Number(m[2])];
    }
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (max === min) return [0, 0, l * 100];
    const dlt = max - min;
    const s = l > 0.5 ? dlt / (2 - max - min) : dlt / (max + min);
    let h: number;
    if (max === r) h = ((g - b) / dlt + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / dlt + 2) / 6;
    else h = ((r - g) / dlt + 4) / 6;
    return [h * 360, s * 100, l * 100];
}
function hsl(h: number, s: number, l: number, a = 1) {
    return `hsl(${h.toFixed(1)} ${Math.max(0, Math.min(100, s)).toFixed(1)}% ${Math.max(0, Math.min(98, l)).toFixed(1)}% / ${a})`;
}

// ——— shape paths ———
function folderD(w: number, h: number) {
    const r = Math.min(w, h) * 0.07;
    const rt = r * 0.8;
    const tabW = w * 0.4;
    const tabH = h * 0.16;
    const sl = tabH * 0.55;
    return [
        `M 0 ${h - r}`,
        `L 0 ${rt}`,
        `Q 0 0 ${rt} 0`,
        `L ${tabW - rt} 0`,
        `Q ${tabW} 0 ${tabW + sl * 0.45} ${tabH * 0.45}`,
        `L ${tabW + sl} ${tabH * 0.82}`,
        `Q ${tabW + sl * 1.6} ${tabH} ${tabW + sl * 2.2} ${tabH}`,
        `L ${w - r} ${tabH}`,
        `Q ${w} ${tabH} ${w} ${tabH + r}`,
        `L ${w} ${h - r}`,
        `Q ${w} ${h} ${w - r} ${h}`,
        `L ${r} ${h}`,
        `Q 0 ${h} 0 ${h - r}`,
        'Z',
    ].join(' ');
}
function cardD(w: number, h: number) {
    const r = Math.min(w, h) * 0.12;
    return [
        `M ${r} 0`,
        `L ${w - r} 0`,
        `Q ${w} 0 ${w} ${r}`,
        `L ${w} ${h - r}`,
        `Q ${w} ${h} ${w - r} ${h}`,
        `L ${r} ${h}`,
        `Q 0 ${h} 0 ${h - r}`,
        `L 0 ${r}`,
        `Q 0 0 ${r} 0`,
        'Z',
    ].join(' ');
}
function heartD(w: number, h: number) {
    const X = (v: number) => (v * w).toFixed(2);
    const Y = (v: number) => (v * h).toFixed(2);
    return [
        `M ${X(0.5)} ${Y(0.3)}`,
        `C ${X(0.5)} ${Y(0.14)} ${X(0.38)} ${Y(0.05)} ${X(0.26)} ${Y(0.05)}`,
        `C ${X(0.1)} ${Y(0.05)} ${X(0.02)} ${Y(0.18)} ${X(0.02)} ${Y(0.33)}`,
        `C ${X(0.02)} ${Y(0.58)} ${X(0.25)} ${Y(0.78)} ${X(0.5)} ${Y(0.96)}`,
        `C ${X(0.75)} ${Y(0.78)} ${X(0.98)} ${Y(0.58)} ${X(0.98)} ${Y(0.33)}`,
        `C ${X(0.98)} ${Y(0.18)} ${X(0.9)} ${Y(0.05)} ${X(0.74)} ${Y(0.05)}`,
        `C ${X(0.62)} ${Y(0.05)} ${X(0.5)} ${Y(0.14)} ${X(0.5)} ${Y(0.3)}`,
        'Z',
    ].join(' ');
}

// ——— silhouette generation ———
const silCache = new Map<string, Silhouette>();
function getSilhouette(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): Silhouette {
    const hit = silCache.get(key);
    if (hit) return hit;
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, w);
    cv.height = Math.max(1, h);
    const ctx = cv.getContext('2d', { willReadFrequently: true })!;
    ctx.fillStyle = '#000';
    draw(ctx);
    const mask = ctx.getImageData(0, 0, cv.width, cv.height).data;
    const W = cv.width,
        H = cv.height;
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : mask[(y * w + x) * 4 + 3]);
    const outside = new Uint8Array(W * H);
    const stack: number[] = [];
    const pushIf = (i: number) => {
        if (i >= 0 && i < W * H && !outside[i] && mask[i * 4 + 3] <= 8) {
            outside[i] = 1;
            stack.push(i);
        }
    };
    for (let x = 0; x < W; x++) {
        pushIf(x);
        pushIf((H - 1) * W + x);
    }
    for (let y = 0; y < H; y++) {
        pushIf(y * W);
        pushIf(y * W + W - 1);
    }
    while (stack.length) {
        const i = stack.pop()!;
        const x = i % W;
        if (x > 0) pushIf(i - 1);
        if (x < W - 1) pushIf(i + 1);
        pushIf(i - W);
        pushIf(i + W);
    }
    const isOutside = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? true : outside[y * W + x] === 1);
    const peri: { x: number; y: number; nx: number; ny: number; hole: boolean }[] = [];
    let insideCount = 0;
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            if (at(x, y) <= 8) continue;
            insideCount++;
            const l = at(x - 1, y) > 8,
                r = at(x + 1, y) > 8,
                u = at(x, y - 1) > 8,
                dn = at(x, y + 1) > 8;
            if (l && r && u && dn) continue;
            const nx = (l ? 0 : -1) + (r ? 0 : 1);
            const ny = (u ? 0 : -1) + (dn ? 0 : 1);
            if (!nx && !ny) continue;
            const m = Math.hypot(nx, ny);
            const hole = !isOutside(Math.round(x + (nx / m) * 2), Math.round(y + (ny / m) * 2));
            peri.push({ x, y, nx: nx / m, ny: ny / m, hole });
        }
    }
    const solidCv = document.createElement('canvas');
    solidCv.width = W;
    solidCv.height = H;
    const sctx = solidCv.getContext('2d')!;
    const solidImg = sctx.createImageData(W, H);
    const sd = solidImg.data;
    for (let i = 0; i < W * H; i++) {
        if (!outside[i]) {
            sd[i * 4] = sd[i * 4 + 1] = sd[i * 4 + 2] = 0;
            sd[i * 4 + 3] = 255;
        }
    }
    sctx.putImageData(solidImg, 0, 0);
    if (silCache.size > 8) {
        const oldest = silCache.keys().next().value;
        if (oldest !== void 0) silCache.delete(oldest);
    }
    const sil = { mask, stencil: cv, solidStencil: solidCv, peri, insideCount };
    silCache.set(key, sil);
    return sil;
}

// ——— coat builder ———
const N0 = 10,
    N1 = 12,
    N2 = 8,
    NBUCKETS = N0 + N1 + N2;
interface Bucket {
    c: string;
    w: number;
    tip: boolean;
    under: boolean;
    start: number;
    end: number;
}
interface Coat {
    S: Float32Array;
    count: number;
    order: Int32Array;
    buckets: Bucket[];
    stencil: HTMLCanvasElement;
    solidStencil: HTMLCanvasElement;
    padColor: string | null;
    grid: number[][];
    cols: number;
    rows: number;
    cell: number;
    bleed: number;
    w: number;
    h: number;
    base: [number, number, number];
    blots: { x: number; y: number; r: number; c: string }[];
}
function buildCoat(w: number, h: number, opts: CoatOptions, prev?: Coat | null): Coat {
    const rng = mulberry32(opts.seed);
    const [bh, bs, bl] = toHsl(opts.color);
    const d = opts.shape === 'card' ? cardD(w, h) : opts.shape === 'heart' ? heartD(w, h) : folderD(w, h);
    const sil = getSilhouette(`s|${d}|${w}x${h}`, w, h, (c) => c.fill(new Path2D(d)));
    const mask = sil.mask;
    const inside = (x: number, y: number) => {
        const xi = x | 0,
            yi = y | 0;
        return xi >= 0 && yi >= 0 && xi < w && yi < h && mask[(yi * w + xi) * 4 + 3] > 8;
    };
    const minDim = Math.min(w, h);
    const baseLen = Math.max(4, Math.min(22, minDim * 0.06)) * opts.fluff;
    const bleed = Math.ceil(baseLen * 1.6) + 4;
    const messC = Math.max(0, Math.min(1, opts.mess));
    const headroom = Math.max(6, 94 - bl);
    const cowX = w * (0.46 + rng() * 0.08);
    const cowY = h * 0.28;
    const f1 = 0.035 + rng() * 0.02;
    const f2 = 0.03 + rng() * 0.02;
    const p1 = rng() * Math.PI * 2;
    const p2 = rng() * Math.PI * 2;
    const restAngle = (x: number, y: number) => {
        const fromCow = Math.atan2(y - cowY, x - cowX);
        const clump = (Math.sin(x * f1 + p1) + Math.cos(y * f2 + p2)) * 0.3;
        const dn = Math.PI / 2;
        let a = fromCow + (((dn - fromCow + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * 0.5;
        a += clump * (0.5 + messC) + (rng() - 0.5) * (0.3 + messC * 1.6);
        return a;
    };
    const blots: { x: number; y: number; r: number; c: string }[] = [];
    const blotCount = Math.round(sil.insideCount / 1800);
    let blotTries = blotCount * 6;
    while (blots.length < blotCount && blotTries-- > 0) {
        const x = rng() * w,
            y = rng() * h;
        if (!inside(x, y)) continue;
        const dark = rng() < 0.68;
        blots.push({
            x,
            y,
            r: baseLen * (1.3 + rng() * 1.6),
            c: dark ? hsl(bh + (rng() - 0.5) * 4, bs + 8, bl - 18 - rng() * 8, 0.16) : hsl(bh, bs * 0.9, bl + headroom * 0.2, 0.11),
        });
    }
    const interior = Math.min(2e4, Math.round(sil.insideCount * 0.16 * opts.density));
    const densityClamped = Math.max(0.5, Math.min(1.5, opts.density));
    const stride = 1.4 / densityClamped;
    const edgeMax = Math.ceil(sil.peri.length / (stride * 0.7)) + 4;
    const cap = interior + edgeMax;
    let S: Float32Array;
    let order: Int32Array;
    if (prev && prev.S.length >= cap * STRIDE) {
        S = prev.S;
        order = prev.order.length >= cap ? prev.order : new Int32Array(cap);
    } else {
        S = new Float32Array(cap * STRIDE);
        order = new Int32Array(cap);
    }
    const bucketOf = new Uint8Array(cap);
    const palC: string[] = [],
        palTip: string[] = [],
        palW: number[] = [];
    for (let v = 0; v < N0; v++) {
        palC.push(hsl(bh + (rng() - 0.5) * 5, bs + 6, bl - 12 - rng() * 9, 0.6));
        palTip.push('');
        palW.push(1.5 + rng() * 1.1);
    }
    for (let v = 0; v < N1; v++) {
        const jh = bh + (rng() - 0.5) * 5,
            js = bs + (rng() - 0.5) * 8,
            l = bl - 5 + rng() * 8;
        palC.push(hsl(jh, js, l, 0.8));
        palTip.push(hsl(jh, js * 0.92, l + headroom * (0.12 + rng() * 0.1), 0.8));
        palW.push(0.8 + rng() * 0.6);
    }
    for (let v = 0; v < N2; v++) {
        palC.push(hsl(bh + (rng() - 0.5) * 5, (bs + (rng() - 0.5) * 8) * 0.85, bl + headroom * (0.25 + rng() * 0.12), 0.55));
        palTip.push('');
        palW.push(0.6 + rng() * 0.5);
    }
    let count = 0;
    const place = (x: number, y: number, a: number, edge: boolean, lenMul = 1) => {
        const roll = rng();
        const layer = roll < 0.4 ? 0 : roll < 0.92 ? 1 : 2;
        let len = baseLen * (0.7 + rng() * 0.6) * (edge ? 0.9 : 1) * (layer === 0 ? 0.8 : 1) * lenMul;
        if (!edge) {
            const dx = Math.cos(a),
                dy = Math.sin(a);
            let guard = 0;
            while (len > baseLen * 0.3 && !inside(x + dx * len, y + dy * len) && guard++ < 6) len *= 0.78;
        }
        const o = count * STRIDE;
        S[o] = x;
        S[o + 1] = y;
        S[o + 2] = a;
        S[o + 3] = len;
        S[o + 4] = (rng() - 0.5) * len * (0.7 + messC * 0.7);
        S[o + 5] = 0;
        S[o + 6] = 0;
        bucketOf[count] = layer === 0 ? (rng() * N0) | 0 : layer === 1 ? N0 + ((rng() * N1) | 0) : N0 + N1 + ((rng() * N2) | 0);
        count++;
    };
    const coverage = Math.max(0.05, sil.insideCount / (w * h));
    let attempts = Math.ceil((interior / coverage) * 1.6);
    let placed = 0;
    while (placed < interior && attempts-- > 0) {
        const x = rng() * w,
            y = rng() * h;
        if (inside(x, y)) {
            place(x, y, restAngle(x, y), false);
            placed++;
        }
    }
    const fringePad = !!opts.padColor;
    for (let fi = rng() * stride; fi < sil.peri.length && count < cap; fi += stride * (0.7 + rng() * 0.6)) {
        const p = sil.peri[fi | 0];
        const padRim = fringePad && p.hole;
        if (padRim && rng() > 0.32) continue;
        const out = Math.atan2(p.ny, p.nx);
        const dn = Math.PI / 2;
        let a = out + (((dn - out + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * 0.25;
        a += (rng() - 0.5) * (0.35 + messC * (padRim ? 1.6 : 1.1));
        place(p.x, p.y, a, true, padRim ? 0.5 : 1);
    }
    const bucketCount = new Int32Array(NBUCKETS);
    for (let i = 0; i < count; i++) bucketCount[bucketOf[i]]++;
    const bucketStart = new Int32Array(NBUCKETS);
    let acc = 0;
    for (let b = 0; b < NBUCKETS; b++) {
        bucketStart[b] = acc;
        acc += bucketCount[b];
    }
    const cursor = bucketStart.slice();
    for (let i = 0; i < count; i++) order[cursor[bucketOf[i]]++] = i;
    const buckets: Bucket[] = [];
    for (let v = 0; v < N0; v++)
        if (bucketCount[v])
            buckets.push({ c: palC[v], w: palW[v], tip: false, under: true, start: bucketStart[v], end: bucketStart[v] + bucketCount[v] });
    for (let v = N0; v < N0 + N1; v++)
        if (bucketCount[v])
            buckets.push({ c: palC[v], w: palW[v], tip: false, under: false, start: bucketStart[v], end: bucketStart[v] + bucketCount[v] });
    for (let v = N0; v < N0 + N1; v++)
        if (bucketCount[v])
            buckets.push({
                c: palTip[v],
                w: palW[v] * 0.8,
                tip: true,
                under: false,
                start: bucketStart[v],
                end: bucketStart[v] + bucketCount[v],
            });
    for (let v = N0 + N1; v < NBUCKETS; v++)
        if (bucketCount[v])
            buckets.push({ c: palC[v], w: palW[v], tip: false, under: false, start: bucketStart[v], end: bucketStart[v] + bucketCount[v] });
    const cols = Math.max(1, Math.ceil((w + bleed * 2) / CELL));
    const rows = Math.max(1, Math.ceil((h + bleed * 2) / CELL));
    let grid: number[][];
    if (prev && prev.cols === cols && prev.rows === rows) {
        grid = prev.grid;
        for (const cellArr of grid) cellArr.length = 0;
    } else {
        grid = Array.from({ length: cols * rows }, () => []);
    }
    for (let i = 0; i < count; i++) {
        if (bucketOf[i] < N0) continue;
        const o = i * STRIDE;
        const rch = S[o + 3] + Math.abs(S[o + 4]) + 2;
        const x0 = Math.max(0, Math.floor((S[o] - rch + bleed) / CELL));
        const x1 = Math.min(cols - 1, Math.floor((S[o] + rch + bleed) / CELL));
        const y0 = Math.max(0, Math.floor((S[o + 1] - rch + bleed) / CELL));
        const y1 = Math.min(rows - 1, Math.floor((S[o + 1] + rch + bleed) / CELL));
        for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) grid[gy * cols + gx].push(i);
    }
    return {
        S,
        count,
        order,
        buckets,
        stencil: sil.stencil,
        solidStencil: sil.solidStencil,
        padColor: opts.padColor ?? null,
        grid,
        cols,
        rows,
        cell: CELL,
        bleed,
        w,
        h,
        base: [bh, bs, bl],
        blots,
    };
}

// ——— painters ———
function drawPads(ctx: CanvasRenderingContext2D, coat: Coat, padColorIn: string) {
    const [ph, ps, pl] = toHsl(padColorIn);
    ctx.drawImage(coat.solidStencil, 0, 0, coat.w, coat.h);
    ctx.globalCompositeOperation = 'source-atop';
    const g = ctx.createLinearGradient(0, 0, 0, coat.h);
    g.addColorStop(0, hsl(ph, ps, pl + 6));
    g.addColorStop(1, hsl(ph, ps + 4, pl - 12));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, coat.w, coat.h);
    ctx.globalCompositeOperation = 'source-over';
}
function drawBase(ctx: CanvasRenderingContext2D, coat: Coat) {
    const [bh, bs, bl] = coat.base;
    ctx.drawImage(coat.stencil, 0, 0, coat.w, coat.h);
    ctx.globalCompositeOperation = 'source-atop';
    const g = ctx.createLinearGradient(0, 0, 0, coat.h);
    g.addColorStop(0, hsl(bh, bs * 0.9, bl - 8));
    g.addColorStop(1, hsl(bh, bs * 0.95, bl - 20));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, coat.w, coat.h);
    for (const b of coat.blots) {
        const rg2 = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        rg2.addColorStop(0, b.c);
        rg2.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg2;
        ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    }
    const r = Math.max(coat.w, coat.h) * 0.55;
    const rg = ctx.createRadialGradient(coat.w / 2, coat.h * 0.42, r * 0.1, coat.w / 2, coat.h * 0.42, r);
    rg.addColorStop(0, 'rgba(255,255,255,0.14)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, coat.w, coat.h);
    ctx.globalCompositeOperation = 'source-over';
}
function strokeBuckets(ctx: CanvasRenderingContext2D, coat: Coat, under: boolean) {
    ctx.lineCap = 'round';
    const S = coat.S,
        order = coat.order;
    for (const b of coat.buckets) {
        if (b.under !== under) continue;
        ctx.strokeStyle = b.c;
        ctx.lineWidth = b.w;
        ctx.beginPath();
        if (b.tip) {
            for (let k = b.start; k < b.end; k++) {
                const o = order[k] * STRIDE;
                const x = S[o],
                    y = S[o + 1],
                    len = S[o + 3],
                    a = S[o + 2] + S[o + 5],
                    ca = S[o + 2] + S[o + 5] * 0.55;
                const cxp = x + Math.cos(ca) * len * 0.55 - Math.sin(ca) * S[o + 4];
                const cyp = y + Math.sin(ca) * len * 0.55 + Math.cos(ca) * S[o + 4];
                const tx = x + Math.cos(a) * len,
                    ty = y + Math.sin(a) * len;
                ctx.moveTo((x + 2 * cxp + tx) / 4, (y + 2 * cyp + ty) / 4);
                ctx.quadraticCurveTo((cxp + tx) / 2, (cyp + ty) / 2, tx, ty);
            }
        } else {
            for (let k = b.start; k < b.end; k++) {
                const o = order[k] * STRIDE;
                const x = S[o],
                    y = S[o + 1],
                    len = S[o + 3],
                    a = S[o + 2] + S[o + 5],
                    ca = S[o + 2] + S[o + 5] * 0.55;
                const cxp = x + Math.cos(ca) * len * 0.55 - Math.sin(ca) * S[o + 4];
                const cyp = y + Math.sin(ca) * len * 0.55 + Math.cos(ca) * S[o + 4];
                ctx.moveTo(x, y);
                ctx.quadraticCurveTo(cxp, cyp, x + Math.cos(a) * len, y + Math.sin(a) * len);
            }
        }
        ctx.stroke();
    }
}
function paint(ctx: CanvasRenderingContext2D, coat: Coat, base: HTMLCanvasElement) {
    ctx.clearRect(-coat.bleed, -coat.bleed, coat.w + coat.bleed * 2, coat.h + coat.bleed * 2);
    ctx.drawImage(base, -coat.bleed, -coat.bleed, coat.w + coat.bleed * 2, coat.h + coat.bleed * 2);
    strokeBuckets(ctx, coat, false);
}

/** Draws the fur into `canvasEl` (sized to `wrapEl`) and wires up petting. Returns a cleanup function. */
export function mountFur(wrapEl: HTMLElement, canvasEl: HTMLCanvasElement, options: FurOptions): () => void {
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return () => {};
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let coat: Coat | null = null;
    let baseCv: HTMLCanvasElement | null = null;
    let raf = 0;
    let running = false;
    let lastT = 0;
    const active = new Set<number>();
    let lastPX: number | null = null;
    let lastPY: number | null = null;
    let lastW = 0,
        lastH = 0;

    const rebuild = () => {
        const r = wrapEl.getBoundingClientRect();
        const w = Math.round(r.width);
        const h = Math.round(r.height);
        if (w < 4 || h < 4) return;
        lastW = w;
        lastH = h;
        coat = buildCoat(w, h, options, coat);
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const bw = (w + coat.bleed * 2) * dpr;
        const bhh = (h + coat.bleed * 2) * dpr;
        if (canvasEl.width !== bw || canvasEl.height !== bhh) {
            canvasEl.width = bw;
            canvasEl.height = bhh;
            canvasEl.style.inset = `${-coat.bleed}px`;
            canvasEl.style.width = `${w + coat.bleed * 2}px`;
            canvasEl.style.height = `${h + coat.bleed * 2}px`;
        }
        ctx.setTransform(dpr, 0, 0, dpr, coat!.bleed * dpr, coat!.bleed * dpr);
        if (!baseCv || baseCv.width !== bw || baseCv.height !== bhh) {
            baseCv = document.createElement('canvas');
            baseCv.width = bw;
            baseCv.height = bhh;
        }
        const bctx = baseCv.getContext('2d')!;
        bctx.setTransform(dpr, 0, 0, dpr, coat!.bleed * dpr, coat!.bleed * dpr);
        bctx.clearRect(-coat!.bleed, -coat!.bleed, w + coat!.bleed * 2, h + coat!.bleed * 2);
        if (coat!.padColor) {
            drawPads(bctx, coat!, coat!.padColor);
            const tmp = document.createElement('canvas');
            tmp.width = bw;
            tmp.height = bhh;
            const tctx = tmp.getContext('2d')!;
            tctx.setTransform(dpr, 0, 0, dpr, coat!.bleed * dpr, coat!.bleed * dpr);
            drawBase(tctx, coat!);
            strokeBuckets(tctx, coat!, true);
            bctx.save();
            bctx.setTransform(1, 0, 0, 1, 0, 0);
            bctx.drawImage(tmp, 0, 0);
            bctx.restore();
        } else {
            drawBase(bctx, coat!);
            strokeBuckets(bctx, coat!, true);
        }
        active.clear();
        paint(ctx, coat!, baseCv);
    };

    const frame = (now: number) => {
        if (!coat || !baseCv) {
            running = false;
            return;
        }
        const f = Math.max(0.25, Math.min(3, (now - lastT) / 16.7));
        lastT = now;
        const S = coat.S;
        let any = false;
        for (const i of active) {
            const o = i * STRIDE;
            let v = S[o + 6];
            let dd = S[o + 5];
            v += -SPRING * dd * f;
            v *= Math.pow(DAMP, f);
            dd = Math.max(-1.1, Math.min(1.1, dd + v * f));
            if (Math.abs(dd) < SETTLED && Math.abs(v) < SETTLED) {
                dd = 0;
                v = 0;
                active.delete(i);
            }
            S[o + 5] = dd;
            S[o + 6] = v;
            any = true;
        }
        if (any) paint(ctx, coat, baseCv);
        if (active.size > 0) raf = requestAnimationFrame(frame);
        else running = false;
    };

    const wake = () => {
        if (running) return;
        running = true;
        lastT = performance.now();
        raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
        if (!coat) return;
        const r = wrapEl.getBoundingClientRect();
        const px = e.clientX - r.left;
        const py = e.clientY - r.top;
        if (lastPX !== null && lastPY !== null) {
            const vx = px - lastPX;
            const vy = py - lastPY;
            const speed = Math.hypot(vx, vy);
            if (speed > 0.5) {
                const S = coat.S;
                const R = Math.max(24, Math.min(coat.w, coat.h) * 0.16);
                const R2 = R * R;
                const x0 = Math.max(0, Math.floor((px - R + coat.bleed) / coat.cell));
                const x1 = Math.min(coat.cols - 1, Math.floor((px + R + coat.bleed) / coat.cell));
                const y0 = Math.max(0, Math.floor((py - R + coat.bleed) / coat.cell));
                const y1 = Math.min(coat.rows - 1, Math.floor((py + R + coat.bleed) / coat.cell));
                for (let gy = y0; gy <= y1; gy++) {
                    for (let gx = x0; gx <= x1; gx++) {
                        for (const i of coat.grid[gy * coat.cols + gx]) {
                            const o = i * STRIDE;
                            const dx = S[o] - px;
                            const dy = S[o + 1] - py;
                            const d2 = dx * dx + dy * dy;
                            if (d2 > R2) continue;
                            const g = 1 - d2 / R2;
                            const push = (vx * -Math.sin(S[o + 2]) + vy * Math.cos(S[o + 2])) / S[o + 3];
                            S[o + 6] += push * g * 0.55;
                            active.add(i);
                        }
                    }
                }
                if (active.size > 0) wake();
            }
        }
        lastPX = px;
        lastPY = py;
    };

    const onLeave = () => {
        lastPX = null;
        lastPY = null;
    };

    rebuild();
    let resizeRaf = 0;
    const ro = new ResizeObserver(() => {
        const r = wrapEl.getBoundingClientRect();
        if (Math.round(r.width) === lastW && Math.round(r.height) === lastH) return;
        cancelAnimationFrame(raf);
        running = false;
        cancelAnimationFrame(resizeRaf);
        resizeRaf = requestAnimationFrame(() => rebuild());
    });
    ro.observe(wrapEl);
    const pets = options.pettable !== false && !reduce;
    if (pets) {
        wrapEl.addEventListener('pointermove', onMove);
        wrapEl.addEventListener('pointerleave', onLeave);
    }
    return () => {
        ro.disconnect();
        cancelAnimationFrame(raf);
        cancelAnimationFrame(resizeRaf);
        if (pets) {
            wrapEl.removeEventListener('pointermove', onMove);
            wrapEl.removeEventListener('pointerleave', onLeave);
        }
    };
}
