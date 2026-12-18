import sharp from "sharp";

export async function convertImageToAvif(input: Buffer): Promise<{
  buffer: Buffer;
  contentType: string;
  ext: string;
}> {
  const buffer = await sharp(input)
    .rotate()
    .avif({ quality: 75, effort: 4 })
    .toBuffer();

  return {
    buffer,
    contentType: "image/avif",
    ext: "avif",
  };
}
