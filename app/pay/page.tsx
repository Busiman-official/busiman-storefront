import { InfoPage } from "./InfoPage";

export default function PayHome() {
  return (
    <InfoPage title="Busiman Pay">
      <p>
        Busiman Pay is the secure page where shoppers pay for orders placed on online stores built with Busiman. After
        paying, you are sent straight back to the store you ordered from.
      </p>
      <p>
        Payments are processed by Razorpay. We never see or store your card, UPI or bank details.
      </p>
      <p>Reached this page without an order? Go back to the store you were shopping on and check out again.</p>
    </InfoPage>
  );
}
