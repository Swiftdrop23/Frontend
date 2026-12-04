import { useEffect, useState } from "react";
import { settlementsApi, money, dateTime, type MerchantSettlements as Data } from "../../api/payments";
import "../../styles/payments.css";

/** Merchant "Settlements": cash on delivery collected for the shop, minus SwiftDrop's delivery fees. */
export default function MerchantSettlements() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      setData(await settlementsApi.mine());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your settlements.");
    }
  }

  useEffect(() => { void load(); }, []);

  if (error) return <p className="notice error" role="alert">{error} <button type="button" className="pay-btn ghost" onClick={() => void load()}>Try again</button></p>;
  if (!data) return <p className="pay-empty" role="status">Loading your settlements…</p>;

  const owes = data.payout < 0;

  return (
    <div className="pay-page">
      <div>
        <h2>Settlements</h2>
        <p className="pay-sub">Cash on delivery SwiftDrop collected for your shop, minus our delivery fees. SwiftDrop settles with you regularly.</p>
      </div>

      <div className="pay-stats">
        <section className="pay-stat">
          <small>Cash on delivery collected</small>
          <b>{money(data.codTotal)}</b>
          <span>{data.ready.length === 1 ? "1 delivered order" : `${data.ready.length} delivered orders`}</span>
        </section>
        <section className="pay-stat">
          <small>Delivery fees</small>
          <b>− {money(data.feeTotal)}</b>
        </section>
        <section className={owes ? "pay-stat owe" : "pay-stat dark"}>
          <small>{owes ? "You owe SwiftDrop" : "You will receive"}</small>
          <b>{money(Math.abs(data.payout))}</b>
          <span>At the next settlement</span>
        </section>
      </div>

      {data.waitingForCash > 0 && (
        <p className="notice" role="status">
          {data.waitingForCash === 1 ? "1 delivered order is" : `${data.waitingForCash} delivered orders are`} waiting for the
          courier to hand the cash to our office. {data.waitingForCash === 1 ? "It joins" : "They join"} the next settlement after that.
        </p>
      )}

      <section className="pay-card">
        <h3>In the next settlement</h3>
        {data.ready.length === 0 ? <p className="pay-empty">No delivered orders waiting to be settled.</p> : (
          <div className="pay-table-wrap">
            <table className="pay-table">
              <thead>
                <tr><th scope="col">Order</th><th scope="col">Tracking no.</th><th scope="col">Shopper</th><th scope="col" className="num">Cash on delivery</th><th scope="col" className="num">Delivery fee</th></tr>
              </thead>
              <tbody>
                {data.ready.map((o) => (
                  <tr key={o.orderId}>
                    <td>{o.externalReference ?? `#${o.orderId}`}</td>
                    <td><strong>{o.trackingNumber}</strong></td>
                    <td>{o.recipientName ?? "—"}</td>
                    <td className="num">{o.codAmount ? money(o.codAmount) : "Prepaid"}</td>
                    <td className="num">− {money(o.deliveryFee)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="pay-card">
        <h3>Past settlements</h3>
        {data.history.length === 0 ? <p className="pay-empty">No settlements yet.</p> : data.history.map((s) => (
          <div className="pay-row" key={s.id}>
            <span>{dateTime(s.settledAt)} · {s.orders === 1 ? "1 order" : `${s.orders} orders`} · COD {money(s.codTotal)} − fees {money(s.feeTotal)}</span>
            <strong>{s.payout >= 0 ? `Paid to you ${money(s.payout)}` : `You paid ${money(-s.payout)}`}</strong>
          </div>
        ))}
      </section>
    </div>
  );
}
