import { useEffect, useState } from "react";
import { paymentsApi, money, dateTime, type CourierCash as Cash } from "../../api/payments";
import "../../styles/payments.css";

/** Courier "My Cash": cash collected and not yet handed to a dispatcher, and past handovers. */
export default function CourierCash() {
  const [cash, setCash] = useState<Cash | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      setCash(await paymentsApi.courierCash());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your cash.");
    }
  }

  useEffect(() => { void load(); }, []);

  if (error) return <p className="notice error" role="alert">{error} <button type="button" className="pay-btn ghost" onClick={() => void load()}>Try again</button></p>;
  if (!cash) return <p className="pay-empty" role="status">Loading your cash…</p>;

  return (
    <div className="pay-page">
      <div>
        <h2>My Cash</h2>
        <p className="pay-sub">Cash you collected that still has to go to the office.</p>
      </div>

      <div className="pay-stats">
        <section className="pay-stat dark">
          <small>Cash in hand</small>
          <b>{money(cash.cashInHand)}</b>
          <span>{cash.cashInHand > 0 ? "Hand this over at the office." : "Nothing to hand over."}</span>
        </section>
        <section className="pay-stat">
          <small>Collected today</small>
          <b>{money(cash.collectedToday)}</b>
        </section>
        <section className="pay-stat">
          <small>Handed over today</small>
          <b>{money(cash.handedOverToday)}</b>
        </section>
      </div>

      <section className="pay-card">
        <h3>Not handed over yet</h3>
        {cash.inHand.length === 0 ? <p className="pay-empty">No cash in hand.</p> : (
          <div className="pay-table-wrap">
            <table className="pay-table">
              <thead>
                <tr><th scope="col">Collected</th><th scope="col">Tracking no.</th><th scope="col">Type</th><th scope="col">Paid by</th><th scope="col" className="num">Amount</th></tr>
              </thead>
              <tbody>
                {cash.inHand.map((c) => (
                  <tr key={c.paymentId}>
                    <td>{dateTime(c.collectedAt)}</td>
                    <td><strong>{c.trackingNumber}</strong></td>
                    <td><span className={c.kind === "COD" ? "pay-kind cod" : "pay-kind"}>{c.kind === "COD" ? "Cash on delivery" : "Delivery fee"}</span></td>
                    <td>{c.payer ?? "—"}</td>
                    <td className="num">{money(c.amount)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr><td colSpan={4}>Total to hand over</td><td className="num">{money(cash.cashInHand)}</td></tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      <section className="pay-card">
        <h3>Handover history</h3>
        {cash.handovers.length === 0 ? <p className="pay-empty">No handovers yet.</p> : cash.handovers.map((h) => (
          <div className="pay-row" key={h.id}>
            <span>{dateTime(h.receivedAt)} · received by {h.receivedBy}</span>
            <strong>{money(h.amount)}</strong>
          </div>
        ))}
        <p className="pay-sub">Only a dispatcher can mark cash as received. Show this page at the office when you hand it over.</p>
      </section>
    </div>
  );
}
