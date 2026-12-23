// Used by both the build (tools/build.js) and the All posts page (archive.js):
// the drawings that go with each design, and how text is split into words.
//
// Colours and typefaces live in styles.css under [data-design="<name>"], with
// three more sets of colours for each design right below them.
// Everything is seeded by the post's file name, so a post always looks the same
// and no two posts share a drawing.
//
// This is a plain script, not a module, because browsers refuse to load
// modules when index.html is opened straight from a folder.
{
  const W = 600;
  const H = 400;

  /** Small seeded random generator (mulberry32 over an FNV-1a hash). */
  function randomFrom(text) {
    let seed = 2166136261;
    for (const char of text) seed = Math.imul(seed ^ char.codePointAt(0), 16777619);
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const n = (value) => String(Math.round(value));
  // Curves need the extra digit: whole numbers put visible kinks in them.
  const fine = (value) => String(Math.round(value * 10) / 10);
  const times = (count, fn) => Array.from({ length: count }, (_, i) => fn(i));

  // Each design is drawn at one of three scales: as it was first made, large or
  // small. "pick" gives the value for the scale of this drawing.
  //
  // The classes are for styles.css, which moves these parts as the page scrolls
  // (under "How each drawing moves"). "--by" is how far a part goes. A drawing
  // is whole and at rest without any of that.
  const draw = {
    // Rows of waves; one of them is the marked one.
    harbor(random, pick) {
      const gap = pick(30, 52, 20);
      const rows = Math.round(390 / gap);
      // Near the middle, which is all that a low and wide cover shows.
      const marked = Math.floor(rows * (0.35 + random() * 0.3));
      const phase = random() * 6;
      const drift = 0.25 + random() * 0.5;
      const swell = ((12 + random() * 10) * gap) / 30;
      return times(rows, (row) => {
        const y = 20 + row * gap;
        const height = swell * (0.4 + Math.abs(Math.sin(row * 0.5 + phase)));
        const at = (x) => y + Math.sin(x * 0.018 + phase + row * drift) * height;
        const slope = (x) => Math.cos(x * 0.018 + phase + row * drift) * height * 0.018;
        // Each control point follows the wave's own slope, so the joins are smooth.
        const step = 60;
        // From beyond one side to beyond the other, to keep the slanted ends of thick lines out of sight.
        let d = `M${-step} ${fine(at(-step))}`;
        for (let x = 0; x <= W + step; x += step) {
          const near = x - step;
          d += `C${near + 20} ${fine(at(near) + slope(near) * 20)} ${x - 20} ${fine(at(x) - slope(x) * 20)} ${x} ${fine(at(x))}`;
        }
        // Neighbours go almost equally far, or they would run into each other. The ends stay out of sight.
        const stroke = row === marked ? "var(--mark)" : "currentColor";
        return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${row === marked ? pick(12, 24, 8) : pick(5, 10, 3)}" class="wave" style="--by:${n(16 + (row / rows) * 30)}px"/>`;
      }).join("");
    },

    // Quarter circles turned at random on a grid.
    citrus(random, pick) {
      const size = pick(100, 200, 50);
      const ink = [];
      const mark = [];
      for (let y = 0; y < H; y += size) {
        for (let x = 0; x < W; x += size) {
          const quarter = [
            `M${x} ${y}h${size}a${size} ${size} 0 0 1-${size} ${size}z`,
            `M${x + size} ${y}v${size}a${size} ${size} 0 0 1-${size}-${size}z`,
            `M${x + size} ${y + size}h-${size}a${size} ${size} 0 0 1 ${size}-${size}z`,
            `M${x} ${y + size}v-${size}a${size} ${size} 0 0 1 ${size} ${size}z`,
          ][Math.floor(random() * 4)];
          const chance = random();
          if (chance < 0.2) mark.push(quarter);
          else if (chance < 0.85) ink.push(quarter);
        }
      }
      // With a few large ones it can happen that none is marked.
      if (!mark.length) mark.push(...ink.splice(ink.length >> 1, 1));
      return `<path d="${ink.join("")}" fill="currentColor"/><g fill="var(--mark)">${mark.map((d) => `<path d="${d}" class="quarter"/>`).join("")}</g>`;
    },

    // Growth rings around an off-centre heart.
    moss(random, pick) {
      const gap = pick(27, 48, 19);
      const cx = 260 + random() * 160;
      const cy = 150 + random() * 100;
      const waves = times(3, (i) => ({ turns: i + 2, size: random() * 0.13, phase: random() * 6 }));
      const ring = (radius) => {
        const points = times(28, (i) => {
          const angle = (i / 28) * Math.PI * 2;
          const bump = waves.reduce((sum, w) => sum + w.size * Math.sin(angle * w.turns + w.phase + radius / 160), 1);
          return [cx + Math.cos(angle) * radius * bump * 1.15, cy + Math.sin(angle) * radius * bump];
        });
        // Smooth closed curve through the midpoints.
        const mid = (a, b) => `${fine((a[0] + b[0]) / 2)} ${fine((a[1] + b[1]) / 2)}`;
        return `M${mid(points.at(-1), points[0])}${points
          .map((p, i) => `Q${fine(p[0])} ${fine(p[1])} ${mid(p, points[(i + 1) % points.length])}`)
          .join("")}z`;
      };
      const rings = times(Math.round(380 / gap), (i) => ring(gap * 1.7 + i * gap)).join("");
      const heart = `style="transform-origin:${n(cx)}px ${n(cy)}px"`;
      return `<path d="${rings}" fill="none" stroke="currentColor" stroke-width="${pick(6, 12, 4)}" class="rings" ${heart}/><path d="${ring(gap * 0.75)}" fill="var(--mark)" class="heart" ${heart}/>`;
    },

    // Bars hanging and standing at different heights.
    signal(random, pick) {
      const bars = pick(15, 8, 27);
      const step = W / bars;
      const marked = 3 + Math.floor(random() * (bars - 5));
      return times(bars, (i) => {
        const height = 70 + random() * 300;
        const y = i % 2 ? 0 : H - height;
        const fill = i === marked ? "var(--mark)" : "currentColor";
        return `<path d="M${n(i * step)} ${n(y)}h${n(step * 0.62)}v${n(height)}h-${n(step * 0.62)}z" fill="${fill}" class="${i % 2 ? "hanging" : "standing"}"/>`;
      }).join("");
    },

    // A field of dots swelling around two points.
    lilac(random, pick) {
      const step = pick(34, 62, 26);
      const scale = step / 34;
      const a = [120 + random() * 160, 80 + random() * 240];
      const b = [360 + random() * 180, 80 + random() * 240];
      let ink = "";
      let mark = "";
      for (let y = step / 2; y < H + step; y += step) {
        for (let x = step / 2; x < W + step; x += step) {
          const toA = Math.hypot(x - a[0], y - a[1]);
          const toB = Math.hypot(x - b[0], y - b[1]);
          const r = scale * (3 + 14 * Math.max(Math.exp(-((toA / 130) ** 2)), Math.exp(-((toB / 100) ** 2))));
          // Double the rounded radius: rounding both separately makes ovals.
          const size = r.toFixed(1);
          const across = (size * 2).toFixed(1);
          const dot = `M${(x - r).toFixed(1)} ${y}a${size} ${size} 0 1 0 ${across} 0a${size} ${size} 0 1 0-${across} 0`;
          if (toB < pick(62, 80, 62)) mark += dot;
          else ink += dot;
        }
      }
      return `<path d="${ink}" fill="currentColor" stroke="currentColor" stroke-width="0" class="dots"/><path d="${mark}" fill="var(--mark)" stroke="var(--mark)" stroke-width="0" class="dots"/>`;
    },

    // Ridges in front of a low sun.
    ice(random, pick) {
      const step = pick(60, 150, 30);
      const sun = `<circle cx="${n(150 + random() * 300)}" cy="${n(110 + random() * 40)}" r="${n(56 + random() * 26)}" fill="var(--mark)" class="sun"/>`;
      const ridges = times(5, (layer) => {
        const base = 130 + layer * 56;
        let d = `M0 ${H}`;
        for (let x = 0; x <= W; x += step) d += `L${x} ${n(base + (random() - 0.5) * pick(96, 150, 64))}`;
        return `<path d="${d}L${W} ${H}z" style="fill:color-mix(in oklab,currentColor ${26 + layer * 17}%,var(--ground));--by:${(4 - layer) * 18}px" class="ridge"/>`;
      }).join("");
      return sun + ridges;
    },

    // Ropes winding from tile to tile; the longest one is the marked one.
    rose(random, pick) {
      const size = pick(80, 134, 50);
      const columns = Math.ceil(W / size);
      const rows = Math.round(H / size);
      // Each tile joins its four sides in pairs, in one of two ways.
      const tiles = times(rows, () => times(columns, () => (random() < 0.5 ? ["left top", "right bottom"] : ["left bottom", "right top"])));
      const middle = { left: [0, 0.5], right: [1, 0.5], top: [0.5, 0], bottom: [0.5, 1] };
      const at = (x, y, side) => `${(x + middle[side][0]) * size} ${(y + middle[side][1]) * size}`;
      const curve = (x, y, from, to) => {
        const sweep = ["left bottom", "right top", "top left", "bottom right"].includes(`${from} ${to}`) ? 1 : 0;
        return `A${size / 2} ${size / 2} 0 0 ${sweep} ${at(x, y, to)}`;
      };
      const next = { left: [-1, 0, "right"], right: [1, 0, "left"], top: [0, -1, "bottom"], bottom: [0, 1, "top"] };
      // One line from end to end, so that it can be drawn like one.
      const follow = (x, y, side) => {
        const rope = { d: `M${at(x, y, side)}`, passes: new Set() };
        while (tiles[y]?.[x]) {
          const pair = tiles[y][x].find((sides) => sides.includes(side));
          const exit = pair.replace(side, "").trim();
          rope.d += curve(x, y, side, exit);
          rope.passes.add(`${x} ${y} ${pair}`);
          const [dx, dy, enter] = next[exit];
          x += dx;
          y += dy;
          side = enter;
        }
        return rope;
      };
      const ropes = [...times(rows, (y) => follow(0, y, "left")), ...times(columns, (x) => follow(x, 0, "top"))];
      const longest = ropes.reduce((a, b) => (b.passes.size > a.passes.size ? b : a));
      const rest = tiles.flatMap((row, y) =>
        row.flatMap((pairs, x) =>
          pairs
            .filter((pair) => !longest.passes.has(`${x} ${y} ${pair}`))
            .map((pair) => {
              const [from, to] = pair.split(" ");
              return `M${at(x, y, from)}${curve(x, y, from, to)}`;
            }),
        ),
      );
      const stroke = (d, colour, more = "") => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${pick(26, 44, 16)}" stroke-linecap="round"${more}/>`;
      return stroke(rest.join(""), "currentColor") + stroke(longest.d, "var(--mark)", ' pathLength="1" class="rope"');
    },

    // Overlapping scales, each with its own rings.
    cocoa(random, pick) {
      const size = pick(100, 160, 70);
      const disc = (x, y, r, paint = "") => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}"${paint}/>`;
      const rows = Math.ceil(1000 / size);
      const columns = Math.ceil(W / size / 2) + 1;
      // One near the middle is always marked, so there is an accent in sight.
      const marked = [rows >> 1, 1 + Math.floor(random() * (columns - 2))];
      const scales = times(rows, (row) => `<g class="scales" style="--by:${n(row * size * 0.14)}px">${
        times(columns, (column) => {
          const x = column * size * 2 + (row % 2 ? 0 : size);
          const y = row * (size / 2) + size * 0.4;
          const chance = random();
          const heart = chance < 0.12 || (row === marked[0] && column === marked[1]) ? "var(--mark)" : chance < 0.5 ? "currentColor" : "";
          const rings = heart ? [0.76] : [0.76, 0.54, 0.32];
          return (
            // The ground hides the scales behind.
            disc(x, y, size * 0.97, ' fill="var(--ground)"') +
            rings.map((r) => disc(x, y, size * r)).join("") +
            (heart && disc(x, y, size * 0.58, ` fill="${heart}" stroke="none"`))
          );
        }).join("")
      }</g>`).join("");
      return `<g fill="none" stroke="currentColor" stroke-width="${pick(6, 10, 4)}">${scales}</g>`;
    },
  };

  const designNames = Object.keys(draw);

  /**
   * One of several for a post. Every choice draws a number for the post and the
   * highest wins, so a choice added later only takes over the posts it wins and
   * the others stay as they are.
   */
  function choose(choices, slug) {
    const draws = choices.map((choice) => randomFrom(`${choice}:${slug}`)());
    return choices[draws.indexOf(Math.max(...draws))];
  }

  /** The design a post gets when its front matter doesn't name one. */
  const designFor = (slug) => choose(designNames, slug);

  /** The sets of colours each design has in styles.css. */
  const palettes = [1, 2, 3, 4];

  /** The colours a post gets when its front matter doesn't say. */
  const paletteFor = (slug) => choose(palettes, `palette:${slug}`);

  // How a drawing fits a space of another shape. Most are cropped evenly on all
  // sides. The ridges keep their sun, and bars can be any height and width.
  const fit = { ice: "xMidYMin slice", signal: "none" };

  /** The decorative SVG for a post. */
  function drawing(design, slug) {
    const scale = choose([0, 1, 2], `scale:${slug}`);
    const art = draw[design](randomFrom(slug), (...values) => values[scale]);
    return `<svg class="drawing" viewBox="0 0 ${W} ${H}" preserveAspectRatio="${fit[design] ?? "xMidYMid slice"}" aria-hidden="true">${art}</svg>`;
  }

  // Accents, and the signs for short vowels in Arabic and Hebrew. Marks of other
  // scripts change the letter, like the two strokes that turn "ka" into "ga" in Japanese.
  const ACCENTS = /[[\p{M}--[\u3099\u309A]]&&[\p{Script=Inherited}\p{Script=Arabic}\p{Script=Hebrew}]]/gv;
  // Chinese, Japanese, Thai and others are written without spaces between words.
  const UNSPACED = /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\p{scx=Thai}\p{scx=Lao}\p{scx=Khmer}\p{scx=Myanmar}]/v;
  const RUNS = new RegExp(`(?:(?=${UNSPACED.source})[\\p{L}\\p{N}\\p{M}])+|(?:(?!${UNSPACED.source})[\\p{L}\\p{N}]\\p{M}*)+`, "gv");

  /**
   * The words in a text, lowercase and without accents, so "caffe" finds "Caffè".
   * Where words aren't told apart by spaces, every letter is taken together with
   * the next one: "古い地図" gives "古い", "い地", "地図" and "図". A search is split
   * the same way, so it finds any part of a sentence, on every computer.
   */
  function wordsIn(text) {
    const runs = text.normalize("NFD").replace(ACCENTS, "").normalize("NFC").toLowerCase().match(RUNS) ?? [];
    return runs.flatMap((run) => (UNSPACED.test(run) ? [...run].map((letter, i, all) => letter + (all[i + 1] ?? "")) : run));
  }

  /** Whether one letter says enough to search for: one like "港" is a word, or the start of one. */
  const isUnspaced = (letter) => UNSPACED.test(letter);

  globalThis.blog = { designNames, designFor, palettes, paletteFor, drawing, isUnspaced, wordsIn };
}
