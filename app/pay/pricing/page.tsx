import type { Metadata } from "next";
import { InfoPage } from "../InfoPage";

export const metadata: Metadata = { title: "Pricing" };

export default function Pricing() {
  return (
    <InfoPage title="Pricing">
      <p>Paying through this page costs shoppers nothing extra. You pay the price shown on the store at checkout.</p>
      <p>
        Busiman does not charge a commission on store sales. The payment processor&apos;s fee is taken from the
        store&apos;s settlement, not added to your bill.
      </p>
    </InfoPage>
  );
}
