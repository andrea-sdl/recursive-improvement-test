// Films and sound recordings in posts. They are written like pictures,
// ![What it shows](../images/boat.mp4 "Caption"), and become players.
//
// Only the parts of a file that say something about it are read, so a film of
// hundreds of megabytes takes no longer than a small one.

const FILM = /\.(mp4|m4v|mov|webm|ogv)$/i;
const SOUND = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac)$/i;
// GitHub refuses files over this many bytes.
const TOO_LARGE = 100 * 1024 * 1024;
// How much of a WebM file is read. It says how large the picture is near its start.
const WEBM_START = 256 * 1024;

/** Which player a link needs, "video" or "audio", or "" when it leads to something else. */
export function playerFor(link) {
  const path = link.replace(/[?#].*$/, "");
  return FILM.test(path) ? "video" : SOUND.test(path) ? "audio" : "";
}

/** Turns the pictures in a text that are films or recordings into players. */
export const setPlayers = (html) =>
  html.replace(/<img [^>]*>/g, (img) => {
    const value = (name) => img.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1] ?? "";
    const link = value("src");
    const player = playerFor(link);
    if (!player) return img;
    // Safari on iPhones shows an empty box unless it is told to begin at a moment of the film.
    const src = player === "video" && !link.includes("#") ? `${link}#t=0.001` : link;
    const title = value("title") && ` title="${value("title")}"`;
    const label = value("alt") && ` aria-label="${value("alt")}"`;
    return `<${player} controls preload="metadata"${player === "video" ? " playsinline" : ""} src="${src}"${label}${title}></${player}>`;
  });

/** The players in a text get a link after them, for feed readers that leave players out. */
export const linkPlayers = (html) =>
  html.replace(/<(video|audio) controls [^>]*?src="([^"#]*)[^"]*"[^>]*>(?:<track [^>]*>)?<\/\1>/g, (all, player, link) =>
    `${all} <a href="${link}">${player === "video" ? "Open the film" : "Open the recording"}</a>`);

/** The part of an MP4 or QuickTime file that describes the film. It can be at either end of the file. */
async function description(file) {
  for (let at = 0; at + 8 <= file.size; ) {
    const head = Buffer.from(await file.slice(at, at + 16).arrayBuffer());
    // The file is a row of boxes: how long it is, a name of four letters, and what is in it.
    if (!/^[\x20-\x7e]{4}$/.test(head.toString("latin1", 4, 8))) return null;
    let size = head.readUInt32BE(0);
    if (size === 1 && head.length === 16) size = Number(head.readBigUInt64BE(8));
    else if (size === 0) size = file.size - at;
    if (size < 8) return null;
    if (head.toString("latin1", 4, 8) === "moov") return Buffer.from(await file.slice(at + 8, at + size).arrayBuffer());
    at += size;
  }
  return null;
}

/** The size at which an MP4 or QuickTime film is shown. */
function sizeOf(about) {
  for (let at = about.indexOf("tkhd"); at >= 0; at = about.indexOf("tkhd", at + 4)) {
    const end = at - 4 + (at >= 4 ? about.readUInt32BE(at - 4) : 0);
    if (end < at + 48 || end > about.length) continue;
    const width = about.readUInt32BE(end - 8) / 65536;
    const height = about.readUInt32BE(end - 4) / 65536;
    // The track of the sound has no size.
    if (width < 1 || height < 1) continue;
    // Phones film on their side, and note that it has to be turned.
    const turned = about.readInt32BE(end - 44) === 0 && about.readInt32BE(end - 40) !== 0;
    const [across, down] = turned ? [height, width] : [width, height];
    return { width: Math.round(across), height: Math.round(down) };
  }
  return {};
}

/** The size of a WebM film. Its parts are inside each other, each with a number for a name. */
function webmSize(bytes) {
  const inside = new Set([0x18538067, 0x1654ae6b, 0xae, 0xe0]);
  const found = {};
  /** A number whose first byte says how many bytes it has. */
  const read = (at, keepLength) => {
    const length = Math.clz32(bytes[at]) - 23;
    if (length > 8 || at + length > bytes.length) return null;
    let value = keepLength ? bytes[at] : bytes[at] & (0xff >> length);
    for (let i = 1; i < length; i++) value = value * 256 + bytes[at + i];
    return { value, next: at + length };
  };
  for (let at = 0; at < bytes.length && !(found.width && found.height); ) {
    const name = read(at, true);
    const size = name && read(name.next, false);
    if (!size) break;
    // Go on with what is in it, or with what comes after it.
    at = inside.has(name.value) ? size.next : size.next + size.value;
    if ((name.value === 0xb0 || name.value === 0xba) && at <= bytes.length && size.value > 0 && size.value <= 4) {
      found[name.value === 0xb0 ? "width" : "height"] = bytes.readUIntBE(size.next, size.value);
    }
  }
  return found.width && found.height ? found : {};
}

/** Whether a film says where it was taken. iPhones, Android phones and other programs each have their own way. */
function tellsPlace(about) {
  if (about.includes("com.apple.quicktime.location.ISO6709") || about.includes("\xa9xyz", 0, "latin1")) return true;
  const at = about.indexOf("loci");
  // These four letters can also be there by chance, so what comes before has to be a likely length.
  return at >= 4 && about.readUInt32BE(at - 4) > 20 && about.readUInt32BE(at - 4) < 1000;
}

/**
 * What a film or recording says about itself: { width, height, place, hevc }.
 * "place" is whether it says where it was taken, and "hevc" whether it is in the
 * format that iPhones use and not every browser plays.
 * @param file a file or a blob
 */
export async function aboutFilm(file) {
  const start = Buffer.from(await file.slice(0, 4).arrayBuffer());
  if (start.toString("hex") === "1a45dfa3") {
    return { ...webmSize(Buffer.from(await file.slice(0, WEBM_START).arrayBuffer())), place: false, hevc: false };
  }
  const about = await description(file);
  if (!about) return { place: false, hevc: false };
  return {
    ...sizeOf(about),
    place: tellsPlace(about),
    hevc: about.includes("hvc1") || about.includes("hev1"),
  };
}

/**
 * What may go wrong with a film or recording, as readable messages.
 * @param about what aboutFilm gives, with the size of the file in bytes, and the
 *   first line of its captions if there are any. "srt" says that there are some in that format.
 */
export function filmDoubts(path, { hevc, bytes, captions, srt }) {
  const found = [];
  const own = path.replace(/\.\w+$/, "");
  if (hevc || /\.mov$/i.test(path)) found.push(`${path}: some browsers can't play this kind of film. Save it as an MP4 with H.264, which all of them can`);
  if (bytes > TOO_LARGE) found.push(`${path}: is ${Math.round(bytes / 1024 / 1024)} MB, and GitHub refuses files over 100 MB. Make it shorter or smaller, or put it on a site for films`);
  if (captions !== undefined && !/^\uFEFF?WEBVTT(\s|$)/.test(captions)) found.push(`${own}.vtt: browsers leave these captions out, because the first line isn't WEBVTT`);
  if (captions === undefined && srt) found.push(`${own}.srt: browsers can't read captions in this format. Save them as ${own.split("/").at(-1)}.vtt`);
  return found;
}
