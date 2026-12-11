"use client";

import { useId, useMemo, useState } from "react";

interface Row {
  id: string;
  item: string;
  rate: number;
  qty: string;
}

const GST_RATE = 0.18;

const initialRows: Row[] = [
  { id: "chair", item: "Ergonomic office chair", rate: 8500, qty: "4" },
  { id: "toner", item: "Laser printer toner", rate: 2350, qty: "6" },
  { id: "licence", item: "Annual software licence", rate: 12000, qty: "2" },
];

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function parseQty(value: string): number | null {
  return /^\d{1,4}$/.test(value.trim()) ? Number(value) : null;
}

/**
 * A small working version of the invoice line-item editor pattern:
 * edit a quantity, amounts and totals recalculate, invalid input is flagged.
 */
export function LineItemsDemo() {
  const [rows, setRows] = useState(initialRows);
  const [edited, setEdited] = useState(false);
  const baseId = useId();

  const totals = useMemo(() => {
    let subtotal = 0;
    let invalid = 0;
    for (const row of rows) {
      const q = parseQty(row.qty);
      if (q === null) invalid += 1;
      else subtotal += q * row.rate;
    }
    const gst = Math.round(subtotal * GST_RATE * 100) / 100;
    return { subtotal, gst, total: subtotal + gst, invalid };
  }, [rows]);

  function update(id: string, qty: string) {
    setEdited(true);
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, qty } : r)));
  }

  function reset() {
    setRows(initialRows);
    setEdited(false);
  }

  return (
    <figure className="glass w-full rounded-inset border">
      <div className="flex items-baseline justify-between gap-3 border-b border-rule px-4 py-3 sm:px-5">
        <p className="font-display text-base font-semibold text-ink">Invoice line items</p>
        <button
          type="button"
          onClick={reset}
          disabled={!edited}
          className="min-h-10 rounded-control px-2 text-sm text-accent underline-offset-4 hover:underline disabled:cursor-default disabled:text-muted disabled:no-underline"
        >
          Reset
        </button>
      </div>

      <div className="overflow-x-auto">
        <div role="table" aria-label="Invoice line items" className="tnum min-w-68 text-sm">
          <div role="rowgroup">
            <div
              role="row"
              className="grid grid-cols-[1fr_3.75rem_6rem] gap-2 border-b border-rule px-4 py-2 text-muted sm:grid-cols-[1fr_4.75rem_7.5rem] sm:gap-3 sm:px-5"
            >
              <span role="columnheader">Item</span>
              <span role="columnheader" className="text-center">Qty</span>
              <span role="columnheader" className="text-right">Amount</span>
            </div>
          </div>
          <div role="rowgroup">
            {rows.map((row) => {
              const q = parseQty(row.qty);
              const inputId = `${baseId}-${row.id}`;
              const errorId = `${inputId}-error`;
              return (
                <div
                  role="row"
                  key={row.id}
                  className="grid grid-cols-[1fr_3.75rem_6rem] items-start gap-2 border-b border-rule px-4 py-3 sm:grid-cols-[1fr_4.75rem_7.5rem] sm:gap-3 sm:px-5"
                >
                  <div role="cell" className="min-w-0">
                    <label htmlFor={inputId} className="block leading-snug text-ink">
                      {row.item}
                    </label>
                    <span className="text-xs text-muted">{inr.format(row.rate)} each</span>
                    {q === null ? (
                      <p id={errorId} className="mt-1 text-xs text-danger">
                        Enter a whole number, 0 to 9999.
                      </p>
                    ) : null}
                  </div>
                  <div role="cell">
                    <input
                      id={inputId}
                      inputMode="numeric"
                      autoComplete="off"
                      value={row.qty}
                      onChange={(e) => update(row.id, e.target.value)}
                      aria-invalid={q === null}
                      aria-describedby={q === null ? errorId : undefined}
                      className="h-10 w-full rounded-control border border-rule bg-paper text-center text-base text-ink transition-[border-color,box-shadow] focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 aria-[invalid=true]:border-danger"
                    />
                  </div>
                  <div role="cell" className="pt-2 text-right text-ink">
                    {q === null ? <span className="text-muted">—</span> : inr.format(q * row.rate)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <dl className="tnum space-y-1.5 px-4 py-4 text-sm sm:px-5">
        <div className="flex justify-between gap-4 text-muted">
          <dt>Subtotal</dt>
          <dd>{inr.format(totals.subtotal)}</dd>
        </div>
        <div className="flex justify-between gap-4 text-muted">
          <dt>GST (18%)</dt>
          <dd>{inr.format(totals.gst)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 pt-1.5 text-ink">
          <dt className="font-medium">Total</dt>
          <dd aria-live="polite" aria-atomic="true">
            <span
              key={edited ? totals.total : "initial"}
              className={`${edited ? "marked" : ""} rounded-control px-1 font-display text-lg font-semibold`}
            >
              {inr.format(totals.total)}
            </span>
          </dd>
        </div>
        {totals.invalid > 0 ? (
          <p className="pt-1 text-xs text-danger">
            Total leaves out {totals.invalid} {totals.invalid === 1 ? "row" : "rows"} until the quantity is fixed.
          </p>
        ) : null}
      </dl>

      <figcaption className="border-t border-rule px-4 py-3 text-xs leading-relaxed text-muted sm:px-5">
        A small working version of the editable line-item tables I built for invoice review. Change a
        quantity to see it recalculate.
      </figcaption>
    </figure>
  );
}
