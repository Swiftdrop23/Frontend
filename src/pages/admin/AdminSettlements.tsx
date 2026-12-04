import { useEffect, useState } from "react";
import { settlementsApi, money, dateTime, payoutLabel, type AdminSettlements as Data, type MerchantSettlementRow } from "../../api/payments";
import "../../styles/payments.css";

/** Admin "Settlements": pay each merchant the cash on delivery collected for them, minus delivery fees. */
export default function AdminSettlements() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<MerchantSettlementRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function load() {
    try {
      setData(await settlementsApi.overview());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load settlements.");
    }
  }

  useEffect(() => { void load(); }, []);

  async function confirm() {
    if (!selected) return;
    setBusy(true); setNotice(null);
    try {
      // The payout the admin reviewed goes with the request: if more orders became ready meanwhile,
      // the backend refuses and nothing is recorded.
      const s = await settlementsApi.settle(selected.merchantId, selected.payout);
      setNotice(`Settled ${s.orders === 1 ? "1 order" : `${s.orders} orders`} with ${selected.businessName}: ${payoutLabel(s.payout)}.`);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not record the settlement.");
    } finally {
      setSelected(null);
      setBusy(false);
      await load();
    }
  }

  if (error) return <p className="notice error" role="alert">{error} <button type="button" className="pay-btn ghost" onClick={() => void load()}>Try again</button></p>;
  if (!data) return <p className="pay-empty" role="status">Loading settlements…</p>;

  const ready = data.merchants.filter((m) => m.orders > 0).length;

  return (
    <div className="pay-page">
      <div>
        <h2>Settlements</h2>
        <p className="pay-sub">Delivered orders whose cash on delivery has reached the office. Pay the merchant the cash collected minus delivery fees, then record it here.</p>
      </div>

      <div className="pay-stats">
        <section className="pay-stat">
          <small>Net to merchants</small>
          <b>{money(data.payoutTotal)}</b>
          <span>{ready === 1 ? "1 merchant ready to settle" : `${ready} merchants ready to settle`}</span>
        </section>
      </div>

      {notice && <p className="notice" role="status">{notice}</p>}

      {selected && (
        <section className="pay-card pay-receive" aria-label="Confirm settlement">
          <h3>Settle with {selected.businessName}</h3>
          <p className="pay-sub">
            {selected.orders === 1 ? "1 order" : `${selected.orders} orders`}: cash on delivery {money(selected.codTotal)} − delivery fees {money(selected.feeTotal)}.
            Make the bank transfer first, then confirm. This can't be undone.
          </p>
          <p className="amount">{payoutLabel(selected.payout)}</p>
          <div className="pay-actions">
            <button type="button" className="pay-btn" disabled={busy} onClick={() => void confirm()}>{busy ? "Saving…" : "Confirm settlement"}</button>
            <button type="button" className="pay-btn ghost" disabled={busy} onClick={() => setSelected(null)}>Cancel</button>
          </div>
        </section>
      )}

      <section className="pay-card">
        <div className="pay-table-wrap">
          <table className="pay-table">
            <thead>
              <tr><th scope="col">Merchant</th><th scope="col">Orders</th><th scope="col" className="num">Cash on delivery</th><th scope="col" className="num">Delivery fees</th><th scope="col" className="num">Net</th><th scope="col">Last settled</th><th scope="col" className="num">Action</th></tr>
            </thead>
            <tbody>
              {data.merchants.map((m) => (
                <tr key={m.merchantId}>
                  <td><strong>{m.businessName}</strong></td>
                  <td>{m.orders}</td>
                  <td className="num">{money(m.codTotal)}</td>
                  <td className="num">− {money(m.feeTotal)}</td>
                  <td className="num">{m.orders > 0 ? payoutLabel(m.payout) : "—"}</td>
                  <td>{dateTime(m.lastSettledAt)}</td>
                  <td className="num">
                    <button type="button" className="pay-btn small" disabled={m.orders === 0 || busy}
                      onClick={() => { setSelected(m); setNotice(null); }}>
                      {m.orders === 0 ? "Nothing to settle" : "Settle"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
