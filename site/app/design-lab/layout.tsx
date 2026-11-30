import { notFound } from "next/navigation";

/** The design lab is the record of the ten concepts that preceded the Specimen
 *  direction. It is worth keeping in the repo and not worth serving to whoever
 *  opens the deployed site, so it sits behind one environment variable.
 *
 *  `site/.vercelignore` was the first attempt at this and does not work: that
 *  file excludes paths from a CLI *upload*, and this project deploys through
 *  the GitHub integration, where Vercel clones the repo and never reads it.
 *  The routes built and served anyway — verified on a preview deployment. A
 *  gate in the render path is the thing that actually holds.
 *
 *  One file covers the gallery and all ten concepts, because a layout wraps
 *  every route beneath it. `notFound()` thrown here runs before the response
 *  starts, which is what makes the status a real 404 rather than a 200 with
 *  apologetic content.
 *
 *  The flag is read at build time, since these pages prerender: set
 *  `DESIGN_LAB=on` in the Vercel project and redeploy to turn them back on.
 *  Locally, put it in `.env.local`. */
const enabled = () => {
  const flag = process.env.DESIGN_LAB?.trim().toLowerCase();
  return flag === "on" || flag === "true" || flag === "1";
};

export default function DesignLabLayout({ children }: { children: React.ReactNode }) {
  if (!enabled()) notFound();
  return children;
}
