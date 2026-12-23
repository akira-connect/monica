'use client';

import { useEffect, useRef } from 'react';

/**
 * Minecraft-style pixel block building animation.
 * Renders a grid of blocks that randomly "place" with a pop-in effect,
 * creating a satisfying building pattern while images generate.
 */
export function PixelLoader() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const blockSize = 12;
    const cols = Math.ceil(w / blockSize);
    const rows = Math.ceil(h / blockSize);
    const totalBlocks = cols * rows;

    // Block palette - Monica brand colors (muted variants for dark bg)
    const palette = [
      '#ff9ce9', // brand pink
      '#d990ce', // brand dark
      '#bf7af0', // purple
      '#52a9ff', // blue
      '#0ac5b3', // teal
      '#63c174', // green
      '#f1a10d', // amber
      '#2e2e2e', // dark surface
      '#3a3a3a', // border light
      '#1a1a1a', // surface raised
    ];

    interface Block {
      col: number;
      row: number;
      color: string;
      placedAt: number;
      opacity: number;
      scale: number;
    }

    const placed: Block[] = [];
    const occupied = new Set<string>();
    let lastPlaced = 0;
    const placeInterval = 25; // ms between new blocks
    const maxVisible = Math.floor(totalBlocks * 0.7);
    const startTime = performance.now();

    // Shuffle order: build from bottom-up with randomness
    const order: [number, number][] = [];
    for (let r = rows - 1; r >= 0; r--) {
      const rowCols: [number, number][] = [];
      for (let c = 0; c < cols; c++) {
        rowCols.push([c, r]);
      }
      // Shuffle within each row
      for (let i = rowCols.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [rowCols[i], rowCols[j]] = [rowCols[j], rowCols[i]];
      }
      order.push(...rowCols);
    }

    let orderIndex = 0;

    // Capture ctx in a local const for the closure
    const c = ctx;

    function animate(now: number) {
      const elapsed = now - startTime;

      // Place new blocks
      while (now - lastPlaced >= placeInterval && placed.length < maxVisible) {
        if (orderIndex >= order.length) {
          // Reset cycle - fade out old blocks and rebuild
          orderIndex = 0;
          // Remove oldest blocks to make room
          const removeCount = Math.floor(placed.length * 0.4);
          for (let i = 0; i < removeCount; i++) {
            const block = placed.shift();
            if (block) occupied.delete(`${block.col},${block.row}`);
          }
        }

        const [col, row] = order[orderIndex];
        const key = `${col},${row}`;
        if (!occupied.has(key)) {
          placed.push({
            col,
            row,
            color: palette[Math.floor(Math.random() * palette.length)],
            placedAt: now,
            opacity: 0,
            scale: 0,
          });
          occupied.add(key);
        }
        orderIndex++;
        lastPlaced = now;
      }

      // Clear
      c.clearRect(0, 0, w, h);

      // Draw blocks
      for (let i = placed.length - 1; i >= 0; i--) {
        const block = placed[i];
        const age = now - block.placedAt;

        // Pop-in animation (150ms)
        if (age < 150) {
          const t = age / 150;
          // Elastic ease-out
          const elastic =
            t === 0
              ? 0
              : t === 1
                ? 1
                : Math.pow(2, -10 * t) *
                    Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) +
                  1;
          block.scale = elastic;
          block.opacity = Math.min(1, t * 2);
        } else {
          block.scale = 1;
          // Gentle breathing
          block.opacity =
            0.6 +
            0.4 * Math.sin(elapsed * 0.002 + block.col * 0.3 + block.row * 0.3);
        }

        const x = block.col * blockSize;
        const y = block.row * blockSize;
        const size = blockSize * block.scale;
        const offset = (blockSize - size) / 2;

        c.globalAlpha = block.opacity;
        c.fillStyle = block.color;
        c.fillRect(x + offset, y + offset, size - 1, size - 1);

        // Highlight edge (3D block look)
        if (block.scale > 0.8) {
          c.globalAlpha = block.opacity * 0.3;
          c.fillStyle = '#ffffff';
          c.fillRect(x + offset, y + offset, size - 1, 1.5);
          c.fillRect(x + offset, y + offset, 1.5, size - 1);
        }
      }

      c.globalAlpha = 1;
      rafRef.current = requestAnimationFrame(animate);
    }

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div className="relative flex h-full min-h-[280px] w-full items-center justify-center overflow-hidden">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
        style={{ imageRendering: 'pixelated' }}
      />
      <div className="relative z-10 flex flex-col items-center gap-2">
        <span className="bg-black/60 px-2.5 py-1 text-[10px] font-medium tracking-wide text-white backdrop-blur-sm">
          Building your image…
        </span>
      </div>
    </div>
  );
}
