import type { Metadata } from "next";
import { InfoPage } from "../InfoPage";

export const metadata: Metadata = { title: "Refunds" };

export default function Refund() {
  return (
    <InfoPage title="Refunds and cancellations">
      <p>
        Refunds and cancellations follow the policy of the store you ordered from. Ask the store first. Its contact
        details are on its website.
      </p>
      <p>
        When a store approves a refund, the money goes back to the original payment method. Banks usually take 5 to 7
        working days to show it.
      </p>
      <p>
        If your payment was deducted but no order was placed, the amount is returned automatically. If it is not back
        in 7 working days, email{" "}
        <a className="underline" href="mailto:team@busiman.org">
          team@busiman.org
        </a>
        .
      </p>
    </InfoPage>
  );
}
