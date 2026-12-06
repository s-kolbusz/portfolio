export type ReceiptLine = { k: string; v: string }
export type BundleStep = { title: string; text: string }
export type CashbookRow = { from: string; to: string }
export type TeamRow = { years: string; title: string; text: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function assertNonEmptyArray(raw: unknown, label: string): unknown[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error(`Invalid ready2orderPage.${label}: expected a non-empty array`)
  }
  return raw
}

function readString(record: Record<string, unknown>, field: string, context: string): string {
  const value = record[field]
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`Invalid ${context}.${field}: expected a non-empty string`)
  }
  return value
}

/** Validates receipt summary rows read from next-intl messages at the page boundary. */
export function parseReceiptLines(raw: unknown): ReceiptLine[] {
  return assertNonEmptyArray(raw, 'receipt.lines').map((item, idx) => {
    const ctx = `ready2orderPage.receipt.lines[${idx}]`
    if (!isRecord(item)) throw new Error(`Invalid ${ctx}: expected an object`)
    return {
      k: readString(item, 'k', ctx),
      v: readString(item, 'v', ctx),
    }
  })
}

/** Validates bundle reduction step entries read from next-intl messages at the page boundary. */
export function parseBundleSteps(raw: unknown): BundleStep[] {
  return assertNonEmptyArray(raw, 'bundle.steps').map((item, idx) => {
    const ctx = `ready2orderPage.bundle.steps[${idx}]`
    if (!isRecord(item)) throw new Error(`Invalid ${ctx}: expected an object`)
    return {
      title: readString(item, 'title', ctx),
      text: readString(item, 'text', ctx),
    }
  })
}

/** Validates CashBook POS-to-ledger rows read from next-intl messages at the page boundary. */
export function parseCashbookRows(raw: unknown): CashbookRow[] {
  return assertNonEmptyArray(raw, 'cashbook.rows').map((item, idx) => {
    const ctx = `ready2orderPage.cashbook.rows[${idx}]`
    if (!isRecord(item)) throw new Error(`Invalid ${ctx}: expected an object`)
    return {
      from: readString(item, 'from', ctx),
      to: readString(item, 'to', ctx),
    }
  })
}

/** Validates team scope rows read from next-intl messages at the page boundary. */
export function parseTeamRows(raw: unknown): TeamRow[] {
  return assertNonEmptyArray(raw, 'team.rows').map((item, idx) => {
    const ctx = `ready2orderPage.team.rows[${idx}]`
    if (!isRecord(item)) throw new Error(`Invalid ${ctx}: expected an object`)
    return {
      years: readString(item, 'years', ctx),
      title: readString(item, 'title', ctx),
      text: readString(item, 'text', ctx),
    }
  })
}
