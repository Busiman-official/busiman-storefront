import Link from "next/link";
import { ReturnIcon, RupeeIcon, ShieldIcon, TruckIcon } from "@/components/header/icons";

export type ServiceIcon = "truck" | "cash" | "shield" | "return";

export interface PdpService {
  icon: ServiceIcon;
  text: string;
  /** When set, the text is a link (for example to the returns policy). */
  href?: string;
}

const ICONS = { truck: TruckIcon, cash: RupeeIcon, shield: ShieldIcon, return: ReturnIcon };

/** The short "what you get" list under the buy buttons. Every line is built from what the store has
 * actually set (delivery charge, cash on delivery, its returns page): nothing is made up. */
export function PdpServices({ items }: { items: PdpService[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        return (
          <li className="flex items-center gap-3 text-sm text-sf-ink" key={item.text}>
            <span className="text-sf-accent-ink">
              <Icon size={22} />
            </span>
            {item.href ? (
              <Link className="underline-offset-4 hover:underline" href={item.href}>
                {item.text}
              </Link>
            ) : (
              item.text
            )}
          </li>
        );
      })}
    </ul>
  );
}
