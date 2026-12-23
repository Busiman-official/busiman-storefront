import type { Metadata } from "next";
import { InfoPage } from "../InfoPage";

export const metadata: Metadata = { title: "Terms" };

export default function Terms() {
  return (
    <InfoPage title="Terms of use">
      <p>
        By paying on this page you agree to buy from the store you ordered from, at the price and delivery terms that
        store showed you.
      </p>
      <p>
        The store, not Busiman, is the seller. Delivery, quality and returns are the store&apos;s responsibility.
        Busiman provides the software and the payment page.
      </p>
      <p>Payments are processed by Razorpay and are subject to its terms. You must be allowed to use the payment method you choose.</p>
      <p>If a payment fails or is cancelled, no order is placed and you can try again from the store.</p>
    </InfoPage>
  );
}
