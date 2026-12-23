// RFC 5545 recommends at most 75 UTF-8 bytes per line, including the space
// that starts each continuation. encodeInto stops before a partial character.
function eventSummary(title, encoder, buffer) {
  const text = 'SUMMARY:' + title.replace(/[\x00-\x08\x0a-\x1f\x7f]/g, ' ')
    .replace(/[\\,;]/g, '\\$&');
  const lines = [];
  let start = 0;
  let capacity = buffer;
  while (start < text.length) {
    const { read } = encoder.encodeInto(text.slice(start, start + capacity.length), capacity);
    lines.push(text.slice(start, start + read));
    start += read;
    if (capacity === buffer) capacity = buffer.subarray(1);
  }
  return lines.join('\r\n ');
}

function calendarFile(events) {
  const encoder = new TextEncoder();
  const buffer = new Uint8Array(75);
  const exportId = crypto.getRandomValues(new Uint32Array(4)).join('-');
  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Andrea Blog//Task deadlines//EN'
  ];
  for (const [index, event] of events.entries()) {
    // A date-only start without an end represents one full calendar day.
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + exportId + '-' + index,
      'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + event.due.replaceAll('-', ''),
      'TRANSP:TRANSPARENT',
      eventSummary(event.title, encoder, buffer),
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR', '');
  return lines.join('\r\n');
}
