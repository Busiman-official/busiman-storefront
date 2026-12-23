import type { Metadata } from "next";
import { InfoPage } from "../InfoPage";

export const metadata: Metadata = { title: "Contact" };

export default function Contact() {
  return (
    <InfoPage title="Contact us">
      <p>
        Questions about an order, delivery or a refund? Contact the store you ordered from first. They have your order
        details.
      </p>
      <p>
        Problem with the payment itself, or a store is not responding? Email us at{" "}
        <a className="underline" href="mailto:team@busiman.org">
          team@busiman.org
        </a>{" "}
        with your order number and the payment time. We reply within 2 working days.
      </p>
    </InfoPage>
  );
}
