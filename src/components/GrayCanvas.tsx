import { useEffect, useRef } from 'react';
import { matchImage } from '../domain/pmalign-practice';
import '../styles/practice-image.css';

export function GrayCanvas({ pixels }: { pixels: Uint8Array }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { width, height } = matchImage;

  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    const image = context.createImageData(width, height);
    for (let i = 0; i < pixels.length; i++) {
      const channel = i * 4;
      image.data[channel] = pixels[i];
      image.data[channel + 1] = pixels[i];
      image.data[channel + 2] = pixels[i];
      image.data[channel + 3] = 255;
    }
    context.putImageData(image, 0, 0);
  }, [height, pixels, width]);

  return <canvas ref={canvas} width={width} height={height} aria-hidden="true" className="gray-canvas" />;
}
