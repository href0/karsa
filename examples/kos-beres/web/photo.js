// BR-01: satu foto JPEG, paling besar 1.000.000 byte. Menggambar ulang juga membuang data lokasi dari foto HP.
const MAX = 1_000_000;

/** Mengembalikan { media_type, data } sesuai kontrak, atau melempar "unreadable" atau "big". */
export async function shrink(file) {
  let image;
  try { image = await createImageBitmap(file); } catch { throw new Error("unreadable"); }
  try {
    for (const edge of [1600, 1200, 800]) {
      const scale = Math.min(1, edge / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const pen = canvas.getContext("2d");
      if (!pen) throw new Error("unreadable");
      pen.fillStyle = "#fff"; // PNG tembus pandang tidak menjadi hitam
      pen.fillRect(0, 0, canvas.width, canvas.height);
      pen.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.85, 0.65]) {
        const blob = await new Promise((done) => canvas.toBlob(done, "image/jpeg", quality));
        if (blob && blob.type === "image/jpeg" && blob.size <= MAX) return { media_type: "image/jpeg", data: await base64(blob) };
      }
    }
    throw new Error("big");
  } finally { image.close(); }
}

const base64 = (blob) => new Promise((done, fail) => {
  const reader = new FileReader();
  reader.onload = () => done(String(reader.result).split(",")[1]);
  reader.onerror = () => fail(new Error("unreadable"));
  reader.readAsDataURL(blob);
});
