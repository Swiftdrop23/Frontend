import type { PaymentMethod } from "../../api/payments";
import "../../styles/payments.css";

interface Props {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  disabled?: boolean;
}

/** How the customer pays the delivery fee. Online payment comes in a later part (PayHere). */
export default function PaymentChoice({ value, onChange, disabled }: Props) {
  return (
    <fieldset className="pay-fieldset" style={{ border: 0, padding: 0, margin: 0 }}>
      <legend className="delivery-section-heading">How would you like to pay?</legend>
      <div className="pay-choice" role="radiogroup" aria-label="Payment method">
        <button type="button" role="radio" aria-checked={value === "CASH"} className="pay-option"
          disabled={disabled} onClick={() => onChange("CASH")}>
          <span className="pay-option-top">
            <span className="pay-option-icon" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 12h.01M18 12h.01" /></svg>
            </span>
            <span className="pay-dot" aria-hidden="true" />
          </span>
          <strong>Cash on pickup</strong>
          <span className="pay-desc">Pay the courier when they come to collect your parcel.</span>
          <span className="pay-tag">No card needed</span>
        </button>
        <button type="button" role="radio" aria-checked={value === "ONLINE"} className="pay-option"
          disabled aria-describedby="pay-online-soon">
          <span className="pay-option-top">
            <span className="pay-option-icon online" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20M6 15h4" /></svg>
            </span>
            <span className="pay-dot" aria-hidden="true" />
          </span>
          <strong>Pay online</strong>
          <span className="pay-desc">Pay by card on PayHere's secure page.</span>
          <span className="pay-tag" id="pay-online-soon">Coming soon</span>
        </button>
      </div>
      {value === "CASH" && (
        <p className="pay-note">
          Keep the delivery fee ready in cash. The courier confirms the payment in the SwiftDrop app before
          taking your parcel.
        </p>
      )}
    </fieldset>
  );
}
