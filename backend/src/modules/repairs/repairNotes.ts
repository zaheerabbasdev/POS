// A repair for a device that isn't in the catalogue keeps the typed device name
// (and an IMEI the shop has no record of) at the front of `remarks`, followed by
// the technician's own notes. These helpers keep the two apart (BUG-017).

const SEPARATOR = " · ";
const DEVICE = "Device: ";
const IMEI = "IMEI (unregistered): ";

export interface RepairNotes {
  device: string | null;
  imei: string | null;
  notes: string | null;
}

export function splitRemarks(remarks: string | null): RepairNotes {
  const parts = remarks ? remarks.split(SEPARATOR) : [];
  let device: string | null = null;
  let imei: string | null = null;

  while (parts.length > 0) {
    const part = parts[0]!;
    if (device === null && part.startsWith(DEVICE)) device = part.slice(DEVICE.length);
    else if (imei === null && part.startsWith(IMEI)) imei = part.slice(IMEI.length);
    else break;
    parts.shift();
  }

  // Warranty claims used to write the warranty's database id into the note (BUG-018).
  const notes = parts.join(SEPARATOR).replace(/(covered under warranty) [0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/i, "$1");
  return { device, imei, notes: notes || null };
}

export function joinRemarks({ device, imei, notes }: RepairNotes): string | null {
  const parts = [device ? `${DEVICE}${device}` : null, imei ? `${IMEI}${imei}` : null, notes || null];
  return parts.filter(Boolean).join(SEPARATOR) || null;
}
