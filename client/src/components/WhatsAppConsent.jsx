import React from "react";

export default function WhatsAppConsent({ checked, onChange, children = "I agree to receive this confirmation and updates on WhatsApp (optional)." }) {
  return (
    <label className="whatsappConsent">
      <input type="checkbox" checked={Boolean(checked)} onChange={event => onChange(event.target.checked)} />
      <span>{children}</span>
    </label>
  );
}
