import localFont from "next/font/local";

export const proximaNova = localFont({
  src: [
    { path: "../public/fonts/proximanova-medium-28bad025fa49.woff", weight: "500", style: "normal" },
    { path: "../public/fonts/proximanova-bold-53db27f349ca.woff", weight: "700", style: "normal" },
    { path: "../public/fonts/proximanova-black-4e93f7ae3ce4.woff", weight: "900", style: "normal" },
  ],
  variable: "--font-proxima-nova",
  display: "swap",
});

export const torukScript = localFont({
  src: [{ path: "../public/fonts/TorukSC-Regular-d5e9cfb0477f.woff", weight: "400", style: "normal" }],
  variable: "--font-toruk",
  display: "swap",
});
