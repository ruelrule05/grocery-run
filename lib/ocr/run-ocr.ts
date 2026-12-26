export type OcrProgress = {
  status: string;
  progress: number;
};

/** Runs receipt OCR fully in the browser via Tesseract.js. */
export async function recognizeReceiptText(
  image: Blob | string,
  onProgress?: (update: OcrProgress) => void,
): Promise<string> {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", undefined, {
    logger: (message) => {
      if (message.status === "recognizing text" && typeof message.progress === "number") {
        onProgress?.({ status: message.status, progress: message.progress });
      }
    },
  });

  try {
    const { data } = await worker.recognize(image);
    return data.text;
  } finally {
    await worker.terminate();
  }
}