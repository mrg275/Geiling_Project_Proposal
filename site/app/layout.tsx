import type { Metadata, Viewport } from "next";
import { DM_Mono, EB_Garamond } from "next/font/google";
import Link from "next/link";
import Nav from "@/components/Nav";
import SectionGate from "@/components/SectionGate";
import TopBar from "@/components/TopBar";
import { book } from "@/lib/data";
import "./globals.css";

/* Specimen is set in a letterpress serif. EB Garamond carries everything a
   person reads — prose, headings, filing titles and the figures themselves.
   Mono is reserved for accession numbers; see docs/design-direction.md. */
const serif = EB_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-eb-garamond",
  display: "swap",
});

const mono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Conviction — personal investing interface",
    template: "%s · Conviction",
  },
  description:
    "A portfolio read against the convictions behind it: exposure per idea, correlation inside a sleeve, and the arguments still moving each holding.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/** Runs before first paint so the page never flashes the wrong theme.
 *
 *  Paper unless the viewer has chosen night here before — the inverse of the
 *  terminal system this replaces. Specimen's character is printed stock, so
 *  the sheet is what opens; night is a real second palette, not an inversion,
 *  and it is one word here to flip which one is the default. */
const themeInit = `try{var t=localStorage.getItem("conviction-theme");
document.documentElement.setAttribute("data-theme",t==="dark"?"dark":"light");
if(localStorage.getItem("conviction-hide")==="1")document.documentElement.setAttribute("data-hide","1")}
catch(e){document.documentElement.setAttribute("data-theme","light")}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" className={`${serif.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <div className="app">
          <aside className="rail">
            <Link className="brand" href="/">
              <i className="mark" aria-hidden="true">C</i>
              <b>Conviction</b>
              <span>Personal investing</span>
            </Link>
            <Nav />
          </aside>
          <div className="main">
            <TopBar />
            <div id="main">
              <SectionGate>{children}</SectionGate>
            </div>
            {/* The conventions note: the grammar stated once, at the foot of
                the sheet, the way a collection states it on its labels. */}
            <p className="foot conventions">
              <b>Conventions.</b> <b>Det.</b> names the source that fixes a figure.{" "}
              <b>Det. uncertain</b> means the figure is invented for this build; it is hatched,
              tagged <i>sample</i>, and says so in words — never colour alone. A dagger (†) marks
              a whole section as not yet determined. No brokerage is connected, so every figure
              about the book itself, including the sample dated {book.asOf}, is invented. Article
              and research links point at publication home pages, not at the invented stories.
            </p>
          </div>
        </div>
      </body>
    </html>
  );
}
