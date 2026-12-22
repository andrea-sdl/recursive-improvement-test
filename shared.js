// Used by both the build (tools/build.js) and the All posts page (archive.js):
// the drawings that go with each design, and how text is split into words.
//
// Colours and typefaces live in styles.css under [data-design="<name>"].
// Drawings are seeded by the post's file name, so a post always gets the same
// drawing and no two posts share one.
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

  const draw = {
    // Rows of waves; one of them is the marked one.
    harbor(random) {
      const rows = 13;
      const marked = 3 + Math.floor(random() * 7);
      const phase = random() * 6;
      const drift = 0.25 + random() * 0.5;
      const swell = 12 + random() * 10;
      return times(rows, (row) => {
        const y = 20 + row * 30;
        const height = swell * (0.4 + Math.abs(Math.sin(row * 0.5 + phase)));
        const at = (x) => y + Math.sin(x * 0.018 + phase + row * drift) * height;
        const slope = (x) => Math.cos(x * 0.018 + phase + row * drift) * height * 0.018;
        // Each control point follows the wave's own slope, so the joins are smooth.
        const step = 60;
        let d = `M0 ${fine(at(0))}`;
        for (let x = step; x <= W; x += step) {
          const near = x - step;
          d += `C${near + 20} ${fine(at(near) + slope(near) * 20)} ${x - 20} ${fine(at(x) - slope(x) * 20)} ${x} ${fine(at(x))}`;
        }
        const stroke = row === marked ? "var(--mark)" : "currentColor";
        return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${row === marked ? 12 : 5}"/>`;
      }).join("");
    },

    // Quarter circles turned at random on a grid.
    citrus(random) {
      const size = 100;
      let ink = "";
      let mark = "";
      for (let y = 0; y < H; y += size) {
        for (let x = 0; x < W; x += size) {
          const quarter = [
            `M${x} ${y}h${size}a${size} ${size} 0 0 1-${size} ${size}z`,
            `M${x + size} ${y}v${size}a${size} ${size} 0 0 1-${size}-${size}z`,
            `M${x + size} ${y + size}h-${size}a${size} ${size} 0 0 1 ${size}-${size}z`,
            `M${x} ${y + size}v-${size}a${size} ${size} 0 0 1 ${size} ${size}z`,
          ][Math.floor(random() * 4)];
          const pick = random();
          if (pick < 0.2) mark += quarter;
          else if (pick < 0.85) ink += quarter;
        }
      }
      return `<path d="${ink}" fill="currentColor"/><path d="${mark}" fill="var(--mark)"/>`;
    },

    // Growth rings around an off-centre heart.
    moss(random) {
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
      const rings = times(14, (i) => ring(46 + i * 27)).join("");
      return `<path d="${rings}" fill="none" stroke="currentColor" stroke-width="6"/><path d="${ring(20)}" fill="var(--mark)"/>`;
    },

    // Bars hanging and standing at different heights.
    signal(random) {
      const bars = 15;
      const step = W / bars;
      const marked = 3 + Math.floor(random() * (bars - 5));
      return times(bars, (i) => {
        const height = 70 + random() * 300;
        const y = i % 2 ? 0 : H - height;
        const fill = i === marked ? "var(--mark)" : "currentColor";
        return `<path d="M${n(i * step)} ${n(y)}h${n(step * 0.62)}v${n(height)}h-${n(step * 0.62)}z" fill="${fill}"/>`;
      }).join("");
    },

    // A field of dots swelling around two points.
    lilac(random) {
      const step = 34;
      const a = [120 + random() * 160, 80 + random() * 240];
      const b = [360 + random() * 180, 80 + random() * 240];
      let ink = "";
      let mark = "";
      for (let y = step / 2; y < H + step; y += step) {
        for (let x = step / 2; x < W + step; x += step) {
          const toA = Math.hypot(x - a[0], y - a[1]);
          const toB = Math.hypot(x - b[0], y - b[1]);
          const r = 3 + 14 * Math.max(Math.exp(-((toA / 130) ** 2)), Math.exp(-((toB / 100) ** 2)));
          // Double the rounded radius: rounding both separately makes ovals.
          const size = r.toFixed(1);
          const across = (size * 2).toFixed(1);
          const dot = `M${(x - r).toFixed(1)} ${y}a${size} ${size} 0 1 0 ${across} 0a${size} ${size} 0 1 0-${across} 0`;
          if (toB < 62) mark += dot;
          else ink += dot;
        }
      }
      return `<path d="${ink}" fill="currentColor"/><path d="${mark}" fill="var(--mark)"/>`;
    },

    // Ridges in front of a low sun.
    ice(random) {
      const sun = `<circle cx="${n(150 + random() * 300)}" cy="${n(110 + random() * 40)}" r="${n(56 + random() * 26)}" fill="var(--mark)"/>`;
      const ridges = times(5, (layer) => {
        const base = 130 + layer * 56;
        let d = `M0 ${H}`;
        for (let x = 0; x <= W; x += 60) d += `L${x} ${n(base + (random() - 0.5) * 96)}`;
        return `<path d="${d}L${W} ${H}z" style="fill:color-mix(in oklab,currentColor ${26 + layer * 17}%,var(--ground))"/>`;
      }).join("");
      return sun + ridges;
    },

    // Ropes winding from tile to tile; the longest one is the marked one.
    rose(random) {
      const size = 80;
      const columns = Math.ceil(W / size);
      const rows = H / size;
      // Each tile joins its four sides in pairs, in one of two ways.
      const tiles = times(rows, () => times(columns, () => (random() < 0.5 ? ["left top", "right bottom"] : ["left bottom", "right top"])));
      const middle = { left: [0, 0.5], right: [1, 0.5], top: [0.5, 0], bottom: [0.5, 1] };
      const arc = (x, y, pair) => {
        const [from, to] = pair.split(" ").map((side) => middle[side]);
        const at = ([dx, dy]) => `${(x + dx) * size} ${(y + dy) * size}`;
        const sweep = pair === "left bottom" || pair === "right top" ? 1 : 0;
        return `M${at(from)}A${size / 2} ${size / 2} 0 0 ${sweep} ${at(to)}`;
      };
      const next = { left: [-1, 0, "right"], right: [1, 0, "left"], top: [0, -1, "bottom"], bottom: [0, 1, "top"] };
      const follow = (x, y, side) => {
        const rope = [];
        while (tiles[y]?.[x]) {
          const pair = tiles[y][x].find((sides) => sides.includes(side));
          rope.push(arc(x, y, pair));
          const [dx, dy, enter] = next[pair.replace(side, "").trim()];
          x += dx;
          y += dy;
          side = enter;
        }
        return rope;
      };
      const ropes = [...times(rows, (y) => follow(0, y, "left")), ...times(columns, (x) => follow(x, 0, "top"))];
      const longest = ropes.reduce((a, b) => (b.length > a.length ? b : a));
      const rest = tiles.flatMap((row, y) => row.flatMap((pairs, x) => pairs.map((pair) => arc(x, y, pair)))).filter((d) => !longest.includes(d));
      const stroke = (d, colour) => `<path d="${d.join("")}" fill="none" stroke="${colour}" stroke-width="26" stroke-linecap="round"/>`;
      return stroke(rest, "currentColor") + stroke(longest, "var(--mark)");
    },

    // Overlapping scales, each with its own rings.
    cocoa(random) {
      const size = 100;
      const disc = (x, y, r, paint = "") => `<circle cx="${x}" cy="${y}" r="${r}"${paint}/>`;
      const scales = times(10, (row) =>
        times(4, (column) => {
          const x = column * size * 2 + (row % 2 ? 0 : size);
          const y = row * (size / 2) + 40;
          const pick = random();
          const heart = pick < 0.16 ? "var(--mark)" : pick < 0.5 ? "currentColor" : "";
          const rings = heart ? [76] : [76, 54, 32];
          return (
            // The ground hides the scales behind.
            disc(x, y, size - 3, ' fill="var(--ground)"') +
            rings.map((r) => disc(x, y, r)).join("") +
            (heart && disc(x, y, 58, ` fill="${heart}" stroke="none"`))
          );
        }).join(""),
      ).join("");
      return `<g fill="none" stroke="currentColor" stroke-width="6">${scales}</g>`;
    },
  };

  const designNames = Object.keys(draw);

  /**
   * The design a post gets when its front matter doesn't name one. Every design
   * draws a number for the post and the highest wins, so a design added later
   * only takes over the posts it wins and the others stay as they are.
   */
  function designFor(slug) {
    const draws = designNames.map((name) => randomFrom(`${name}:${slug}`)());
    return designNames[draws.indexOf(Math.max(...draws))];
  }

  /** The decorative SVG for a post. */
  function drawing(design, slug) {
    return `<svg class="drawing" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${draw[design](randomFrom(slug))}</svg>`;
  }

  /** The words in a text, lowercase and without accents, so "caffe" finds "Caffè". */
  function wordsIn(text) {
    return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  }

  globalThis.blog = { designNames, designFor, drawing, wordsIn };
}
