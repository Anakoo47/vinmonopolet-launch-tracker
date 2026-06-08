function normalizeHeader(header: string): string {
  return header
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

export function getCell(
  row: Record<string, unknown>,
  possibleHeaders: string[]
): unknown {
  const rowKeys = Object.keys(row);

  for (const possibleHeader of possibleHeaders) {
    const matchingKey = rowKeys.find(
      (key) => normalizeHeader(key) === normalizeHeader(possibleHeader)
    );

    if (!matchingKey) {
      continue;
    }

    const value = row[matchingKey];

    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }

  return "";
}

export function cleanRequiredString(value: unknown): string {
  return String(value ?? "").trim();
}

export function cleanOptionalString(value: unknown): string | undefined {
  const text = String(value ?? "").trim();

  if (text.length === 0) {
    return undefined;
  }

  return text;
}

export function parsePrice(value: unknown): number | undefined {
  if (typeof value === "number") {
    return value;
  }

  const cleanedValue = String(value ?? "")
    .trim()
    .replace(/\s/g, "")
    .replace(",", ".");

  const numberValue = Number(cleanedValue);

  if (!Number.isFinite(numberValue) || numberValue <= 0) {
    return undefined;
  }

  return numberValue;
}

export function parseVintage(value: unknown): string | undefined {
  const text = String(value ?? "").trim();

  if (text.length === 0) {
    return undefined;
  }

  return text;
}

export function hasValue(value: unknown): boolean {
  return String(value ?? "").trim().length > 0;
}