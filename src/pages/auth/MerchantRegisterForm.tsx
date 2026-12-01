import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../../components/AuthLayout";
import Field from "../../components/Field";
import type { FieldChange } from "../../components/Field";
import { ApiError, registerMerchant } from "../../api/auth";
import { registerMerchantMock } from "../../api/merchant";
import { isEmail, isPhone, isStrong, PASSWORD_RULE } from "../../utils/validate";
import { errMessage } from "../../utils/errors";

export default function MerchantRegisterForm() {
  const nav = useNavigate();
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const REQUIRED: Record<string, string> = {
    businessName: "Business name",
    registrationNo: "Business registration number",
    fullName: "Contact person",
    email: "Business email",
    phone: "Business phone",
    address: "Business address",
  };

  function check(name: string, vals: Record<string, string>): string {
    const value = (vals[name] || "").trim();
    if (REQUIRED[name] && !value) return `${REQUIRED[name]} is required.`;
    if (name === "email" && !isEmail(value)) return "Enter a valid email address.";
    if (name === "phone" && !isPhone(value)) return "Enter a 10-digit number like 0771234567.";
    if (name === "password" && !isStrong(vals.password || "")) return PASSWORD_RULE;
    if (name === "confirm" && (!vals.confirm || vals.confirm !== vals.password)) return "Passwords do not match.";
    return "";
  }
  const isValid = (name: string) => !!(values[name] || "").trim() && !check(name, values);

  const set = (event: FieldChange) => {
    const next = { ...values, [event.target.name]: event.target.value };
    setValues(next);
    setErrors((current) => {
      const updated = { ...current };
      for (const name of Object.keys(current)) {
        const message = check(name, next);
        if (message) updated[name] = message; else delete updated[name];
      }
      return updated;
    });
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    [...Object.keys(REQUIRED), "password", "confirm"].forEach((name) => {
      const message = check(name, values);
      if (message) nextErrors[name] = message;
    });

    setErrors(nextErrors);
    setMessage("");
    if (Object.keys(nextErrors).length) return;

    const payload: Record<string, string> = {
      businessName: values.businessName || "",
      registrationNo: values.registrationNo || "",
      contactName: values.fullName || "",
      email: values.email || "",
      phone: values.phone || "",
      address: values.address || "",
      password: values.password || "",
    };
    setBusy(true);
    try {
      await registerMerchant(payload);
      await registerMerchantMock({
        businessName: payload.businessName,
        ownerName: payload.contactName,
        email: payload.email,
        phone: payload.phone,
        registrationNo: payload.registrationNo,
        address: payload.address,
      });
      setDone(true);
    } catch (error) {
      if (error instanceof ApiError) {
        if (Object.keys(error.fieldErrors).length) {
          const fieldErrors = Object.fromEntries(
            Object.entries(error.fieldErrors).map(([field, value]) => [
              field === "contactName" ? "fullName" : field,
              value,
            ]),
          );
          setErrors(fieldErrors);
        }
        if (error.status === 409) {
          const lowerMessage = error.message.toLowerCase();
          if (lowerMessage.includes("email")) setErrors((current) => ({ ...current, email: error.message }));
          if (lowerMessage.includes("registration")) setErrors((current) => ({ ...current, registrationNo: error.message }));
          setMessage(error.message);
        } else if (Object.keys(error.fieldErrors).length === 0) {
          setMessage(error.message);
        }
      } else {
        setMessage(errMessage(error));
      }
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <AuthLayout title="Application submitted">
        <div className="notice ok" role="status">
          Your application has been submitted. You can log in once an admin approves it.
        </div>
        <button
          type="button"
          className="btn primary"
          onClick={() => nav("/login", { replace: true })}
          style={{ lineHeight: "46px" }}
        >
          Go to login
        </button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Merchant registration">
      {message && <div className="notice error" role="alert">{message}</div>}
      <form onSubmit={submit} noValidate>
        <Field label="Business name" name="businessName" value={values.businessName || ""} onChange={set} error={errors.businessName} valid={isValid("businessName")}/>
        <Field label="Business registration number" name="registrationNo" value={values.registrationNo || ""} onChange={set} error={errors.registrationNo} valid={isValid("registrationNo")}/>
        <Field label="Contact person" name="fullName" value={values.fullName || ""} onChange={set} error={errors.fullName} valid={isValid("fullName")}/>
        <Field label="Business email" name="email" type="email" value={values.email || ""} onChange={set} error={errors.email} valid={isValid("email")}/>
        <Field label="Business phone" name="phone" type="tel" value={values.phone || ""} onChange={set} error={errors.phone} valid={isValid("phone")}/>
        <Field label="Business address" name="address" value={values.address || ""} onChange={set} error={errors.address} valid={isValid("address")}/>
        <Field label="Password" name="password" type="password" placeholder="Letters, numbers and a symbol" autoComplete="new-password" value={values.password || ""} onChange={set} error={errors.password} valid={isValid("password")}/>
        <Field label="Confirm password" name="confirm" type="password" placeholder="Re-enter your password" autoComplete="new-password" value={values.confirm || ""} onChange={set} error={errors.confirm} valid={isValid("confirm")}/>
        <button className="btn primary" disabled={busy}>{busy ? "Please wait..." : "Submit application"}</button>
      </form>
      <div className="links"><Link to="/login">Already have an account? Login</Link></div>
    </AuthLayout>
  );
}
