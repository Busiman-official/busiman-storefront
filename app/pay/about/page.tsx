import type { Metadata } from "next";
import { InfoPage } from "../InfoPage";

export const metadata: Metadata = { title: "About" };

export default function About() {
  return (
    <InfoPage title="About Busiman">
      <p>
        Busiman helps small businesses in India run their work and sell online. Business owners build their own store
        on Busiman, and their customers pay through this page.
      </p>
      <p>
        Each order is sold by the store you ordered from. Busiman provides the software and the secure payment page.
      </p>
    </InfoPage>
  );
}
