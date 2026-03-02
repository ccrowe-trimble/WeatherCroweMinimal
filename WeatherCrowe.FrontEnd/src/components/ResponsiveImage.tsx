import { useEffect, useState } from 'react';

type ResponsiveImageProps = {
  src?: string;
  alt?: string;
  srcSet?: string;
  'data-blurhash'?: string;
  className?: string;
};

function parseSrcSet(srcSet: string): Record<number, string> {
  const entries: Record<number, string> = {};
  const parts = srcSet.split(',').map(p => p.trim());
  for (const part of parts) {
    const match = part.match(/^(.+?)\s+(\d+)([wx])$/);
    if (match) {
      const url = match[1];
      const width = parseInt(match[2], 10);
      const unit = match[3];
      if (unit === 'w') {
        entries[width] = url;
      }
    }
  }
  return entries;
}

function chooseVariant(viewportWidth: number, srcMap: Record<number, string>): string {
  const widths = Object.keys(srcMap).map(Number).sort((a, b) => a - b);
  const chosen = widths.find(w => w >= viewportWidth) ?? widths[widths.length - 1];
  return srcMap[chosen];
}

export default function ResponsiveImage({ src, alt, srcSet, 'data-blurhash': blurhash, className }: ResponsiveImageProps) {
  const [imageSrc, setImageSrc] = useState<string>(blurhash ?? src ?? '');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!srcSet) {
      setImageSrc(blurhash ?? src ?? '');
      return;
    }

    const updateSrc = () => {
      const vw = window.innerWidth;
      const srcMap = parseSrcSet(srcSet);
      const best = chooseVariant(vw, srcMap);
      if (best) {
        setImageSrc(best);
      }
    };

    updateSrc();

    const debounce = (fn: () => void, delay: number) => {
      let timer: number | undefined;
      return () => {
        if (timer !== undefined) clearTimeout(timer);
        timer = window.setTimeout(fn, delay);
      };
    };

    const handleResize = debounce(() => {
      updateSrc();
    }, 150);

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, [srcSet, src, blurhash]);

  if (!imageSrc) {
    return null;
  }

  return (
    <img
      src={imageSrc}
      alt={alt ?? ''}
      className={className}
      onLoad={() => setLoaded(true)}
      style={{
        filter: loaded ? 'none' : 'blur(20px)',
        transition: 'filter 0.2s ease-out',
        width: '100%',
        height: 'auto',
      }}
    />
  );
}
