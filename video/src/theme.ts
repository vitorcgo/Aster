import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// as mesmas fontes do Aster (Geist e IBM Plex Mono), servidas de public/fonts: o render não depende da rede
export const geist = "Geist";
export const mono = "IBM Plex Mono";
for (const weight of ["400", "500", "600", "700", "800"]) {
  loadFont({ family: geist, url: staticFile(`fonts/geist-latin-${weight}-normal.woff2`), weight });
}
for (const weight of ["400", "500", "600"]) {
  loadFont({ family: mono, url: staticFile(`fonts/ibm-plex-mono-latin-${weight}-normal.woff2`), weight });
}

export const C = {
  night: "#06123a",
  deep: "#0a2a8f",
  blue: "#0757bf",
  sky: "#1d6bff",
  lime: "#d6ff4a",
  mint: "#46d08f",
  white: "#f4f7ff",
  muted: "#a9bdf0",
};

export const FPS = 30;
export const s = (seconds: number) => Math.round(seconds * FPS);
