"use client";

/**
 * Runs while the page is still being read, before anything is painted: marks the page with the bar
 * this link or this browser wants, so ByNav's CSS shows that one from the first frame.
 * Proposed is the default, so only the current bar needs a mark.
 */
const HTML = `try{var n=new URLSearchParams(location.search).get("nav");if(n!=="proposed"&&n!=="current")n=((JSON.parse(localStorage.getItem("home-prototype"))||{}).state||{}).navVersion;if(n==="current")document.documentElement.dataset.nav=n}catch(e){}`;

export function NavScript() {
  return (
    <script
      // React warns about scripts it renders in the browser. This one only needs to run from the server's HTML.
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: HTML }}
    />
  );
}
