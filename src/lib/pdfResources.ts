const cmaps = import.meta.glob<string>("/node_modules/pdfjs-dist/cmaps/*.bcmap", {
  eager: true,
  query: "?url&no-inline",
  import: "default",
});
const fonts = import.meta.glob<string>("/node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}", {
  eager: true,
  query: "?url&no-inline",
  import: "default",
});

async function loadResource(resources: Record<string, string>, directory: string, name: string) {
  const url = resources[`/node_modules/pdfjs-dist/${directory}/${name}`];
  if (!url) throw new Error(`Unknown PDF resource: ${name}`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load PDF resource: ${name} (${response.status})`);
  return new Uint8Array(await response.arrayBuffer());
}

export class PdfCMapReader {
  async fetch({ name }: { name: string }) {
    return { cMapData: await loadResource(cmaps, "cmaps", `${name}.bcmap`), isCompressed: true };
  }
}

export class PdfStandardFontReader {
  fetch({ filename }: { filename: string }) {
    return loadResource(fonts, "standard_fonts", filename);
  }
}
