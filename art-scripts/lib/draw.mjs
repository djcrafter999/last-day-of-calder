/**
 * What the art scripts draw with: a small RGBA picture, repeatable noise and
 * a grid of tiles, saved as PNG with Node alone. The same script always
 * writes the same bytes.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const CLEAR = [0, 0, 0, 0];
const parsed = new Map();

/** The four bytes of a '#rrggbb' or '#rrggbbaa' colour. */
const bytesOf = (colour) => {
  let bytes = parsed.get(colour);
  if (!bytes) {
    bytes = Buffer.from(colour.slice(1).padEnd(8, 'f'), 'hex');
    if (bytes.length !== 4) throw new Error(`not a colour: ${colour}`);
    parsed.set(colour, bytes);
  }
  return bytes;
};

/**
 * A number in [0, 1) that depends only on x, y and the seed. The committed
 * art is made of these exact numbers, and `map-scripts/lib/ground.ts` uses
 * the same ones: another formula would redraw the whole town.
 */
export const noise = (x, y, seed) => {
  const mixed = [[x, 374761393], [y, 668265263], [seed, 1274126177]].reduce((h, [v, prime]) => h ^ Math.imul(v + 1, prime), 0);
  const stirred = Math.imul(mixed ^ (mixed >>> 13), 1103515245);
  return ((stirred ^ (stirred >>> 16)) >>> 0) / 0x100000000;
};

/** One PNG chunk: length, name, body and checksum. */
const pngChunk = (name, body = Buffer.alloc(0)) => {
  const named = Buffer.concat([Buffer.from(name, 'latin1'), body]);
  const length = Buffer.alloc(4);
  const sum = Buffer.alloc(4);
  length.writeUInt32BE(body.length);
  sum.writeUInt32BE(zlib.crc32(named));
  return Buffer.concat([length, named, sum]);
};

export class Canvas {
  /** Starts empty. `data` holds four bytes a pixel, row by row. */
  constructor(width, height) {
    Object.assign(this, { width, height, data: new Uint8Array(4 * width * height) });
  }

  /** Where a pixel starts in `data`, or -1 when it is off the picture. */
  #at(x, y) {
    const inside = x >= 0 && x < this.width && y >= 0 && y < this.height;
    return inside ? 4 * (x + y * this.width) : -1;
  }

  /** The pixel's [r, g, b, a]; off the picture it is clear. */
  get(x, y) {
    const at = this.#at(x, y);
    return at < 0 ? CLEAR : Array.from(this.data.slice(at, at + 4));
  }

  /** Colours one pixel. Off the picture nothing happens. */
  set(x, y, colour) {
    const at = this.#at(x, y);
    if (at >= 0) this.data.set(bytesOf(colour), at);
  }

  /** A filled box with its top left corner at left, top. */
  rect(left, top, wide, high, colour) {
    for (let n = 0; n < wide * high; n++) this.set(left + (n % wide), top + Math.floor(n / wide), colour);
  }

  /** A filled ellipse round a middle point, with its two radii. */
  ellipse(midX, midY, radiusX, radiusY, colour) {
    const [left, top] = [Math.floor(midX - radiusX), Math.floor(midY - radiusY)];
    for (let y = top; y <= midY + radiusY; y++) {
      for (let x = left; x <= midX + radiusX; x++) {
        const [dx, dy] = [(x - midX) / radiusX, (y - midY) / radiusY];
        if (dx * dx + dy * dy <= 1) this.set(x, y, colour);
      }
    }
  }

  /** Covers a box in one colour with flecks of a dark and a light one; `share` of the pixels get each. */
  speckle(left, top, wide, high, plain, light, dark, seed, share) {
    for (let y = 0; y < high; y++) {
      for (let x = 0; x < wide; x++) {
        const roll = noise(x, y, seed);
        let colour = plain;
        if (roll < share) colour = dark;
        else if (roll > 1 - share) colour = light;
        this.set(left + x, top + y, colour);
      }
    }
  }

  /** Puts a box of another picture at toX, toY here. Its clear pixels clear what was there. */
  blit(source, fromX, fromY, wide, high, toX, toY) {
    for (let y = 0; y < high; y++) {
      for (let x = 0; x < wide; x++) {
        const at = this.#at(toX + x, toY + y);
        if (at >= 0) this.data.set(source.get(fromX + x, fromY + y), at);
      }
    }
  }

  /** Writes a PNG, with each pixel `scale` pixels wide and high. */
  save(file, scale) {
    const [wide, high] = [this.width * scale, this.height * scale];
    const lines = [];
    for (let y = 0; y < this.height; y++) {
      const line = [Buffer.from([0])]; // the row's filter: none
      for (let x = 0; x < this.width; x++) line.push(Buffer.alloc(4 * scale, Buffer.from(this.get(x, y))));
      const whole = Buffer.concat(line);
      for (let copy = 0; copy < scale; copy++) lines.push(whole);
    }
    const about = Buffer.from([0, 0, 0, 0, 0, 0, 0, 0, 8, 6, 0, 0, 0]); // 8 bits a channel, RGBA
    about.writeUInt32BE(wide, 0);
    about.writeUInt32BE(high, 4);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(
      file,
      Buffer.concat([
        Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'),
        pngChunk('IHDR', about),
        pngChunk('IDAT', zlib.deflateSync(Buffer.concat(lines))),
        pngChunk('IEND'),
      ]),
    );
    console.log(`${file}: ${wide}x${high}`);
  }
}

/**
 * A sheet of square tiles, filled left to right and top to bottom. Each call
 * of `tile` hands its painter the next tile, to draw on from 0, 0.
 */
export const tileSheet = ({ size, columns, rows }) => {
  const canvas = new Canvas(columns * size, rows * size);
  let used = 0;
  const tile = (paint) => {
    if (used === columns * rows) throw new Error(`no room for another tile: the sheet has ${used}`);
    const [left, top] = [(used % columns) * size, Math.floor(used / columns) * size];
    used += 1;
    paint({
      set: (x, y, colour) => canvas.set(left + x, top + y, colour),
      rect: (x, y, ...rest) => canvas.rect(left + x, top + y, ...rest),
      ellipse: (x, y, ...rest) => canvas.ellipse(left + x, top + y, ...rest),
      speckle: (...rest) => canvas.speckle(left, top, size, size, ...rest),
    });
  };
  return { canvas, tile };
};
