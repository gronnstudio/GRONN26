import localFont from "next/font/local"

const fraunces = localFont({
  src: [
    { path: "../../fonts/fraunces-latin-wght-normal.woff2", weight: "100 900", style: "normal" },
    { path: "../../fonts/fraunces-latin-wght-italic.woff2", weight: "100 900", style: "italic" },
  ],
  variable: "--sr-serif",
})
const inter = localFont({ src: "../../fonts/inter-latin-wght-normal.woff2", weight: "100 900", variable: "--sr-sans" })

export const LETTERS = `${fraunces.variable} ${inter.variable}`
