import { Footprints } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

interface FooterLinkGroup {
  readonly heading: string;
  readonly links: readonly { readonly label: string; readonly href: string }[];
}

const FOOTER_COLUMNS: readonly FooterLinkGroup[] = [
  {
    heading: "Company",
    links: [
      { label: "New Drops", href: "#new-in" },
      { label: "In High Demand", href: "#in-high-demand" },
      { label: "Top Leaderboard", href: "#top-leaderboard" },
      { label: "Customer Reviews", href: "#testimonials" },
      { label: "Jejak Shorts", href: "#jejak-shorts" },
      { label: "Styles Under $120", href: "#under-120" },
    ],
  },
  {
    heading: "Information",
    links: [
      { label: "Help Center", href: "#footer" },
      { label: "Contact", href: "#footer" },
      { label: "Newsletter", href: "#footer" },
      { label: "Shipping", href: "#footer" },
      { label: "FAQ", href: "#footer" },
      { label: "Size Guide", href: "#footer" },
      { label: "See Your Order", href: "/orders" },
    ],
  },
  {
    heading: "Social",
    links: [
      { label: "Instagram", href: "#footer" },
      { label: "Discord", href: "#footer" },
      { label: "LinkedIn", href: "#footer" },
      { label: "X", href: "#footer" },
      { label: "YouTube", href: "#footer" },
      { label: "TikTok", href: "#footer" },
    ],
  },
];

const LEGAL_LINKS: readonly { readonly label: string; readonly href: string }[] =
  [
    { label: "Terms of Service", href: "#footer" },
    { label: "Privacy Policy", href: "#footer" },
    { label: "Cookie Settings", href: "#footer" },
  ];

export function Footer() {
  return (
    <footer id="footer" className="bg-surface pt-8 pb-12">
      <div className="site-container">
        {/* Monolithic Pitch-Black Framed Card ala Zellerfeld (tanpa garis pembatas tengah) */}
        <div className="flex min-h-[360px] flex-col justify-between rounded-2xl border border-neutral-800 bg-[#050505] px-7 py-7 text-white sm:px-10 sm:py-9">
          {/* Baris Atas: Kiri (Shipping worldwide) + Kanan (3 Kolom Rapat) */}
          <div className="flex flex-col justify-between gap-10 lg:flex-row lg:items-start">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                Shipping worldwide
              </h2>
              <p className="mt-1.5 text-[10px] tracking-[0.14em] uppercase text-neutral-400">
                Crafted &amp; shipped worldwide by JejakLab Footwear Inc.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-8 sm:gap-12 lg:gap-16">
              {FOOTER_COLUMNS.map((group) => (
                <div key={group.heading}>
                  <h3 className="text-[11px] font-normal text-neutral-500">
                    {group.heading}
                  </h3>
                  <ul className="mt-3 space-y-2">
                    {group.links.map((link) => (
                      <li key={link.label}>
                        {link.href.startsWith("/") ? (
                          <Link
                            href={link.href}
                            className="text-[10px] font-bold tracking-[0.12em] uppercase text-white transition-colors hover:text-accent"
                          >
                            {link.label}
                          </Link>
                        ) : (
                          <a
                            href={link.href}
                            className="text-[10px] font-bold tracking-[0.12em] uppercase text-white transition-colors hover:text-accent"
                          >
                            {link.label}
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Baris Bawah: Kiri (Mini Card Studio + Legal) + Kanan (Logo Besar) */}
          <div className="mt-16 flex flex-col justify-between gap-8 sm:flex-row sm:items-end">
            <div>
              <Link
                href="/admin"
                className="group inline-flex items-center gap-3 rounded-xl border border-neutral-800 bg-[#141416] px-3.5 py-2.5 transition-colors hover:border-neutral-600"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1e1e21] text-accent">
                  <Footprints className="h-4 w-4 transition-transform group-hover:scale-110" />
                </span>
                <div className="pr-3">
                  <p className="text-[9px] font-medium tracking-[0.16em] uppercase text-neutral-400">
                    Catalog &amp; Orders
                  </p>
                  <p className="text-xs font-semibold text-white">
                    Open Studio Admin
                  </p>
                </div>
              </Link>

              <div className="mt-6 flex flex-wrap items-center gap-5">
                {LEGAL_LINKS.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    className="text-[10px] font-bold tracking-[0.12em] uppercase text-white/90 transition-colors hover:text-accent"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            </div>

            {/* Brand Mark Besar di Pojok Kanan Bawah */}
            <div className="flex items-center gap-3">
              <Image
                src="/images/hero/Icon.png"
                alt="JejakLab mark"
                width={44}
                height={88}
                className="h-11 w-auto object-contain invert"
              />
              <span className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                JejakLab
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
