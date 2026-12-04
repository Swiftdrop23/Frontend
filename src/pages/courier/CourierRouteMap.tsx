import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { liveMapApi, navigationUrl, telUrl, VEHICLE_TYPES } from "../../api/liveMap";
import type { CourierProfile, CourierStop } from "../../api/liveMap";
import { updateStatus } from "../../features/courier/courierApi";
import { paymentsApi, money } from "../../api/payments";
import type { DuePayment } from "../../api/payments";
import "../../styles/payments.css";
import "../../components/map/map.css";

const SEND_EVERY_MS = 15000;

const STATUS_LABEL: Record<string, string> = {
  PENDING: "To pick up",
  PICKED_UP: "Picked up",
  IN_TRANSIT: "In transit",
  OUT_FOR_DELIVERY: "Out for delivery",
};

export default function CourierRouteMap() {
  const [stops, setStops] = useState<CourierStop[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [fees, setFees] = useState<Record<string, DuePayment>>({});
  const [cashTicked, setCashTicked] = useState<Record<string, boolean>>({});
  const [cods, setCods] = useState<Record<string, DuePayment>>({});
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [lastSent, setLastSent] = useState<Date | null>(null);
  const watchId = useRef<number | null>(null);
  const lastSentAt = useRef(0);

  const load = useCallback(async () => {
    try {
      setStops(await liveMapApi.stops());
      setError(null);
      const due = await paymentsApi.due().catch(() => [] as DuePayment[]);
      setFees(Object.fromEntries(due.filter((p) => p.kind === "DELIVERY_FEE").map((p) => [p.trackingNumber, p])));
      setCods(Object.fromEntries(due.filter((p) => p.kind === "COD").map((p) => [p.trackingNumber, p])));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your pickups and drops.");
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const tripRunning = Boolean(stops?.some((s) => s.tripActive && s.status === "PENDING"));

  // Share GPS only while at least one pickup trip is running.
  useEffect(() => {
    if (!tripRunning) {
      if (watchId.current != null) {
        navigator.geolocation?.clearWatch(watchId.current);
        watchId.current = null;
        void liveMapApi.stopSharing().catch(() => undefined);
      }
      return undefined;
    }
    if (watchId.current != null || typeof navigator === "undefined" || !navigator.geolocation) {
      if (typeof navigator !== "undefined" && !navigator.geolocation) setGpsError("This browser cannot share location.");
      return undefined;
    }
    lastSentAt.current = 0;
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        if (Date.now() - lastSentAt.current < SEND_EVERY_MS) return;
        lastSentAt.current = Date.now();
        liveMapApi.shareLocation(pos.coords.latitude, pos.coords.longitude,
          Number.isFinite(pos.coords.accuracy) ? pos.coords.accuracy : null)
          .then(() => { setLastSent(new Date()); setGpsError(null); })
          .catch((e: unknown) => setGpsError(e instanceof Error ? e.message : "Could not send your location."));
      },
      (err) => setGpsError(err.code === err.PERMISSION_DENIED
        ? "Location permission was denied. Allow location for this site so the customer can see you coming."
        : "Your location is not available right now."),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 },
    );
    return undefined;
  }, [tripRunning]);

  useEffect(() => () => {
    if (watchId.current != null) navigator.geolocation?.clearWatch(watchId.current);
  }, []);

  async function startPickup(stop: CourierStop) {
    setBusy(stop.deliveryId); setNotice(null);
    try {
      await liveMapApi.startTrip(stop.deliveryId);
      setNotice(`The customer was notified that you are on the way to pick up ${stop.trackingNumber}.`);
      await load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not start the pickup.");
    } finally {
      setBusy(null);
    }
  }

  async function markPickedUp(stop: CourierStop) {
    setBusy(stop.deliveryId); setNotice(null);
    try {
      const fee = fees[stop.trackingNumber];
      if (fee && fee.method === "CASH" && fee.status === "PENDING") {
        await paymentsApi.collect(fee.paymentId);
      }
      await updateStatus(stop.deliveryId, { status: "PICKED_UP", version: stop.version, recipientName: "", failureReason: "", note: "" });
      await liveMapApi.endTrip(stop.deliveryId).catch(() => undefined);
      setNotice(`${stop.trackingNumber} marked as picked up. Live tracking for the customer has ended.`);
      await load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not update the parcel.");
    } finally {
      setBusy(null);
    }
  }

    async function collectCod(stop: CourierStop, cod: DuePayment) {
    setBusy(stop.deliveryId); setNotice(null);
    try {
      await paymentsApi.collect(cod.paymentId);
      setNotice(`${money(cod.amount, cod.currency)} collected for ${stop.trackingNumber}. You can now mark it delivered in My Deliveries.`);
      await load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not record the cash.");
    } finally {
      setBusy(null);
    }
  }

  if (error) {
    return <div className="sd-route-empty" role="alert">{error} <button type="button" onClick={() => void load()}>Try again</button></div>;
  }
  if (!stops) return <div className="sd-route-empty">Loading your pickups and drops…</div>;

  const pickups = stops.filter((s) => s.status === "PENDING");
  const drops = stops.filter((s) => s.status !== "PENDING");

  return (
    <div className="sd-trips">
      <VehicleForm />
      {tripRunning && (
        <p className="sd-trip-gps" role="status">
          ● Sharing your live location with the customer{lastSent ? ` · last sent ${lastSent.toLocaleTimeString()}` : ""}. Keep this page open.
        </p>
      )}
      {gpsError && <p className="notice error" role="alert">{gpsError}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}

      <h2 className="sd-trips-heading">Pickups ({pickups.length})</h2>
      {pickups.length === 0 && <p className="sd-route-empty">No parcels waiting to be picked up.</p>}
      {pickups.map((stop) => (
        <article key={stop.deliveryId} className="sd-trip-card" aria-label={`Pickup ${stop.trackingNumber}`}>
          <header>
            <strong>{stop.trackingNumber}</strong>
            <span className={`sd-trip-status${stop.tripActive ? " live" : ""}`}>{stop.tripActive ? "● On the way" : STATUS_LABEL[stop.status]}</span>
          </header>
          <p className="sd-trip-place"><small>Pick up from</small>{stop.senderName ?? "Customer"} · {stop.pickupAddress ?? "Address not recorded"}</p>
          <p className="sd-trip-pin">{stop.pickup ? "📍 Exact location pinned by the customer" : "No map pin: navigation goes to the town; call the customer for directions."}</p>
          <PickupFee fee={fees[stop.trackingNumber]} ticked={Boolean(cashTicked[stop.trackingNumber])}
            onTick={(on) => setCashTicked((t) => ({ ...t, [stop.trackingNumber]: on }))} />
          <div className="sd-route-actions">
            {!stop.tripActive ? (
              <button type="button" className="start" disabled={busy === stop.deliveryId} onClick={() => void startPickup(stop)}>Start pickup</button>
            ) : (
              <button type="button" className="done" disabled={busy === stop.deliveryId || mustCollect(fees[stop.trackingNumber], cashTicked[stop.trackingNumber])} onClick={() => void markPickedUp(stop)}>Mark picked up</button>
          )}
            
            <a className="pickup" href={navigationUrl(stop.pickupAddress, stop.pickup)} target="_blank" rel="noreferrer">Navigate to pickup</a>
            {stop.senderPhone && <a className="call" href={telUrl(stop.senderPhone)}>Call customer</a>}
          </div>
        </article>
      ))}

      <h2 className="sd-trips-heading">Drop-offs ({drops.length})</h2>
      {drops.length === 0 && <p className="sd-route-empty">No parcels to drop off yet.</p>}
      {drops.map((stop) => (
        <article key={stop.deliveryId} className="sd-trip-card" aria-label={`Drop-off ${stop.trackingNumber}`}>
          <header>
            <strong>{stop.trackingNumber}</strong>
            <span className="sd-trip-status">{STATUS_LABEL[stop.status] ?? stop.status}</span>
          </header>
          <p className="sd-trip-place"><small>Deliver to</small>{stop.recipientName ?? "Recipient"} · {stop.dropoffAddress ?? "Address not recorded"}</p>
          <p className="sd-trip-pin">{stop.dropoff ? "📍 Exact location pinned by the customer" : "No map pin: navigation goes to the town; call the recipient for directions."}</p>
          <DropOffCod cod={cods[stop.trackingNumber]} outForDelivery={stop.status === "OUT_FOR_DELIVERY"}
            busy={busy === stop.deliveryId} ticked={Boolean(cashTicked[stop.trackingNumber])}
            onTick={(on) => setCashTicked((t) => ({ ...t, [stop.trackingNumber]: on }))}
            onCollect={(cod) => void collectCod(stop, cod)} />
          <div className="sd-route-actions">
            <a className="dropoff" href={navigationUrl(stop.dropoffAddress, stop.dropoff)} target="_blank" rel="noreferrer">Navigate to drop-off</a>
            {stop.recipientPhone && <a className="call" href={telUrl(stop.recipientPhone)}>Call recipient</a>}
          </div>
          <p className="sd-map-note">Update the delivery status in My Deliveries.</p>
        </article>
      ))}
    </div>
  );
}

function mustCollect(fee: DuePayment | undefined, ticked: boolean | undefined): boolean {
  return Boolean(fee && fee.method === "CASH" && fee.status === "PENDING" && !ticked);
}


function PickupFee({ fee, ticked, onTick }: { fee?: DuePayment; ticked: boolean; onTick: (on: boolean) => void }) {
  if (!fee) return null;
  const amount = money(fee.amount, fee.currency);
  if (fee.status !== "PENDING") {
    return (
      <div className="pay-collect paid">
        <small>{fee.method === "ONLINE" ? "Paid online" : "Cash collected"}</small>
        <b>{amount}</b>
      </div>
    );
  }
  if (fee.method === "ONLINE") {
    return <div className="pay-collect"><small>Online payment not complete yet. Don't pick up.</small><b>{amount}</b></div>;
  }
  return (
    <>
      <div className="pay-collect">
        <small>Collect the delivery fee from the sender (cash on pickup)</small>
        <b>{amount}</b>
      </div>
      <label className="pay-confirm">
        <input type="checkbox" checked={ticked} onChange={(e) => onTick(e.target.checked)} />
        <span>I received <strong>{amount}</strong> in cash from the sender.</span>
      </label>
    </>
  );
}

/** Cash on delivery on a drop-off card: the amount, and confirming it once the parcel is out for delivery. */
function DropOffCod({ cod, outForDelivery, busy, ticked, onTick, onCollect }: {
  cod?: DuePayment; outForDelivery: boolean; busy: boolean; ticked: boolean;
  onTick: (on: boolean) => void; onCollect: (cod: DuePayment) => void;
}) {
  if (!cod) return null;
  const amount = money(cod.amount, cod.currency);
  if (cod.status !== "PENDING") {
    return <div className="pay-collect paid"><small>Cash on delivery collected</small><b>{amount}</b></div>;
  }
  return (
    <>
      <div className="pay-collect cod">
        <small>Collect from the shopper (cash on delivery)</small>
        <b>{amount}</b>
      </div>
      {outForDelivery ? (
        <>
          <label className="pay-confirm">
            <input type="checkbox" checked={ticked} onChange={(e) => onTick(e.target.checked)} />
            <span>I received <strong>{amount}</strong> in cash from the shopper.</span>
          </label>
          <button type="button" className="pay-btn" disabled={!ticked || busy} onClick={() => onCollect(cod)}>
            {busy ? "Saving…" : "Confirm cash received"}
          </button>
        </>
      ) : (
        <p className="sd-map-note">Collect this when the parcel is out for delivery.</p>
      )}
    </>
  );
}

/** The courier's phone and vehicle, shown to customers during a pickup trip. */
function VehicleForm() {
  const [profile, setProfile] = useState<CourierProfile | null>(null);
  const [form, setForm] = useState({ phone: "", vehicleType: "", vehicleNumber: "" });
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    liveMapApi.profile().then((p) => {
      setProfile(p);
      setForm({ phone: p.phone ?? "", vehicleType: p.vehicleType ?? "", vehicleNumber: p.vehicleNumber ?? "" });
      if (!p.vehicleType || !p.vehicleNumber) setOpen(true);
    }).catch(() => undefined);
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    try {
      const saved = await liveMapApi.saveProfile(form);
      setProfile(saved); setOpen(false); setMessage("Saved. Customers will see these details when you are on the way.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not save.");
    }
  }

  return (
    <section className="sd-vehicle" aria-label="My vehicle">
      <div className="sd-vehicle-row">
        <span>
          <strong>{profile?.name ?? "Courier"}</strong>
          {profile?.vehicleType ? ` · ${profile.vehicleType} ${profile.vehicleNumber ?? ""}` : " · Add your vehicle so customers know who is coming"}
        </span>
        <button type="button" onClick={() => setOpen((v) => !v)}>{open ? "Close" : "Edit vehicle"}</button>
      </div>
      {open && (
        <form className="sd-vehicle-form" onSubmit={(e) => void save(e)}>
          <label>Vehicle type
            <select value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })} required>
              <option value="">Choose…</option>
              {VEHICLE_TYPES.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </label>
          <label>Vehicle number
            <input value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} placeholder="e.g. BAB-1234" required maxLength={20} />
          </label>
          <label>Phone
            <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0771234567" maxLength={20} />
          </label>
          <button type="submit">Save</button>
        </form>
      )}
      {message && <p className="sd-map-note" role="status">{message}</p>}
    </section>
  );
}
