'use client';

import { useEffect, useRef, useState } from 'react';

const imageExtensions = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

async function renderPng(node: HTMLElement) {
  await document.fonts.ready;
  const { toPng } = await import('html-to-image');
  return toPng(node, {
    pixelRatio: 3,
    cacheBust: false,
    filter: child => !(child instanceof HTMLElement && child.dataset.export === 'exclude'),
  });
}

export async function download(node: HTMLElement | null, filename: string) {
  if (!node) return;
  const link = document.createElement('a');
  link.href = await renderPng(node);
  link.download = filename + '.png';
  link.click();
}

type ExportSource =
  | { getNode: (button: HTMLButtonElement) => HTMLElement | null; onPrepare?: () => void }
  | { imageUrl: string; alt: string };

type ExportImageProps = {
  source: ExportSource;
  filename: string;
  label: string;
  buttonClass: string;
};

export default function ExportImage({ source, filename, label, buttonClass }: ExportImageProps) {
  const [preview, setPreview] = useState<{ file: File; url: string; canShare: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const pending = useRef(false);
  const objectUrl = useRef<string | null>(null);

  useEffect(() => () => {
    pending.current = false;
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
  }, []);

  async function prepare(button: HTMLButtonElement) {
    if (pending.current) return;
    pending.current = true;
    setLoading(true);
    setMessage('');
    try {
      let url: string;
      if ('imageUrl' in source) {
        url = source.imageUrl;
      } else {
        const node = source.getNode(button);
        if (!node) throw new Error('Image source missing');
        source.onPrepare?.();
        url = await renderPng(node);
      }

      const response = await fetch(url);
      if (!response.ok) throw new Error('Image unavailable');
      const blob = await response.blob();
      const extension = imageExtensions[blob.type as keyof typeof imageExtensions];
      if (!blob.size || !extension) throw new Error('Invalid image');
      if (!pending.current) return;

      const file = new File([blob], `${filename}.${extension}`, { type: blob.type });
      let canShare = false;
      try {
        canShare = Boolean(navigator.share && navigator.canShare?.({ files: [file] }));
      } catch {
        // Keep the preview and download available when sharing is unsupported.
      }

      const previewUrl = URL.createObjectURL(file);
      objectUrl.current = previewUrl;
      setPreview({ file, url: previewUrl, canShare });
    } catch {
      if (pending.current) setMessage('Non sono riuscito a preparare l’immagine. Riprova.');
    } finally {
      if (pending.current) {
        pending.current = false;
        setLoading(false);
      }
    }
  }

  async function shareImage() {
    if (!preview) return;
    setMessage('');
    try {
      // The file is ready so the share call can use the second tap directly.
      await navigator.share({ files: [preview.file] });
    } catch (error) {
      if (!(error instanceof Error) || error.name !== 'AbortError') {
        setMessage('Condivisione non disponibile. Tieni premuta l’immagine per salvarla.');
      }
    }
  }

  function closePreview() {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
    setPreview(null);
    setMessage('');
  }

  const imageUrl = preview?.url ?? ('imageUrl' in source ? source.imageUrl : null);
  const imageAlt = 'alt' in source ? source.alt : 'Anteprima dell’immagine da salvare';

  return (
    <div data-export="exclude">
      {imageUrl && <img src={imageUrl} alt={imageAlt} style={{ display: 'block', maxWidth: '100%', height: 'auto', marginTop: 8 }} />}
      {preview ? (
        <>
          {preview.canShare && <button type="button" className={buttonClass} onClick={shareImage}>Condividi o salva</button>}
          <a className="av-link" href={preview.url} download={preview.file.name}>
            {preview.file.type === 'image/png' ? 'Scarica PNG' : 'Scarica immagine'}
          </a>
          <button type="button" className="av-link" onClick={closePreview}>Chiudi anteprima</button>
          <p className="av-small">Su iPhone puoi anche tenere premuta l’immagine per salvarla in Foto.</p>
        </>
      ) : (
        <button type="button" className={buttonClass} disabled={loading} onClick={event => void prepare(event.currentTarget)}>
          {loading ? 'Preparazione…' : label}
        </button>
      )}
      {message && <p role="status" className="av-small">{message}</p>}
    </div>
  );
}
