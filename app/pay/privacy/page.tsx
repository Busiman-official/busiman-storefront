import type { Metadata } from "next";
import { InfoPage } from "../InfoPage";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <InfoPage title="Privacy">
      <p>
        This page shows only what is needed to pay: the store name and the amount. Card, UPI and bank details are
        entered with Razorpay and never reach Busiman.
      </p>
      <p>
        The store you order from receives your name, phone, address and order details so it can deliver. Busiman keeps
        order and payment records to run the service, resolve disputes and meet legal requirements.
      </p>
      <p>
        To ask about your data, write to{" "}
        <a className="underline" href="mailto:team@busiman.org">
          team@busiman.org
        </a>
        .
      </p>
    </InfoPage>
  );
}
