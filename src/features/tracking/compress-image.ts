/**
 * Reduce una foto del celular (3–5 MB) a JPEG de máximo 1600 px antes de subirla: las acciones del
 * servidor aceptan hasta 4 MB y con datos móviles sube mucho más rápido. Si el navegador no puede
 * decodificarla (p. ej. HEIC fuera de Safari), devuelve el archivo original.
 */
export async function compressImage(file: File, maxSide = 1600, quality = 0.8): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    return blob ? new File([blob], "comprobante.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}
