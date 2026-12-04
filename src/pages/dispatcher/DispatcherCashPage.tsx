import { useEffect, useState } from "react";
import { paymentsApi, money, dateTime, type CourierCashRow, type DispatcherCash } from "../../api/payments";
import "../../styles/payments.css";

/** Dispatcher "Courier Cash": the cash each courier holds, and receiving it at the office. */
export default function DispatcherCashPage() {
  const [data, setData] = useState<DispatcherCash | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<CourierCashRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function load() {
    try {
      setData(await paymentsApi.dispatcherCash());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load courier cash.");
    }
  }

  useEffect(() => { void load(); }, []);

  async function confirm() {
    if (!selected) return;
    setBusy(true); setNotice(null);
    try {
      // The amount the dispatcher counted goes with the request: if the courier collected more
      // meanwhile, the backend refuses and nothing is recorded.
      const receipt = await paymentsApi.receive(selected.courierId, selected.cashInHand);
      setNotice(`Received ${money(receipt.amount)} from ${selected.name}. Their cash in hand is now ${money(0)}.`);
      setSelected(null);
      await load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not record the cash.");
      setSelected(null);
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (error) return <p className="notice error" role="alert">{error} <button type="button" className="pay-btn ghost" onClick={() => void load()}>Try again</button></p>;
  if (!data) return <p className="pay-empty" role="status">Loading courier cash…</p>;

  const holding = data.couriers.filter((c) => c.cashInHand > 0).length;

  return (
    <div className="pay-page">
      <div>
        <h2>Courier Cash</h2>
        <p className="pay-sub">Count the cash each courier hands over, then mark it received.</p>
      </div>

      <div className="pay-stats">
        <section className="pay-stat">
          <small>Cash with couriers</small>
          <b>{money(data.cashWithCouriers)}</b>
          <span>{holding === 1 ? "1 courier still holding cash" : `${holding} couriers still holding cash`}</span>
        </section>
        <section className="pay-stat">
          <small>Received today</small>
          <b>{money(data.receivedToday)}</b>
          <span>From all couriers</span>
        </section>
      </div>

      {notice && <p className="notice" role="status">{notice}</p>}

      {selected && (
        <section className="pay-card pay-receive" aria-label="Confirm handover">
          <h3>Receive cash from {selected.name}</h3>
          <p className="pay-sub">Count the cash first. Only confirm when it matches the amount below. This can't be undone.</p>
          <p className="amount">{money(selected.cashInHand)}</p>
          <p className="pay-sub">{selected.collections === 1 ? "1 collection" : `${selected.collections} collections`}</p>
          <div className="pay-actions">
            <button type="button" className="pay-btn" disabled={busy} onClick={() => void confirm()}>
              {busy ? "Saving…" : `Confirm, I received ${money(selected.cashInHand)}`}
            </button>
            <button type="button" className="pay-btn ghost" disabled={busy} onClick={() => setSelected(null)}>Cancel</button>
          </div>
        </section>
      )}

      <section className="pay-card">
        <div className="pay-table-wrap">
          <table className="pay-table">
            <thead>
              <tr><th scope="col">Courier</th><th scope="col">Collections</th><th scope="col" className="num">Cash in hand</th><th scope="col">Last handover</th><th scope="col" className="num">Action</th></tr>
            </thead>
            <tbody>
              {data.couriers.map((c) => (
                <tr key={c.courierId}>
                  <td><strong>{c.name}</strong></td>
                  <td>{c.collections}</td>
                  <td className="num">{money(c.cashInHand)}</td>
                  <td>{dateTime(c.lastHandoverAt)}</td>
                  <td className="num">
                    <button type="button" className="pay-btn" disabled={c.cashInHand <= 0 || busy}
                      onClick={() => { setSelected(c); setNotice(null); }}>
                      {c.cashInHand <= 0 ? "Nothing to receive" : "Mark received"}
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
