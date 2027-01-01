import { useEffect, useRef, useState, type PointerEvent } from 'react';

type Point = [number, number];

const SHORT = 240;
const TALL = 420;

/**
 * Scrap paper for tracing code: draw with a finger, mouse, or pen.
 * Nothing reads or saves it, and it starts empty on every question.
 */
export function ScratchPad() {
  const [open, setOpen] = useState(false);
  const [tall, setTall] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Point[][]>([]);
  const drawing = useRef<number | null>(null);

  function paint() {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const scale = window.devicePixelRatio || 1;
    el.width = el.clientWidth * scale;
    el.height = el.clientHeight * scale;
    ctx.scale(scale, scale);
    ctx.strokeStyle = getComputedStyle(el).color;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [first, ...rest] of strokes.current) {
      ctx.beginPath();
      ctx.moveTo(...first);
      // A tap with no movement still leaves a dot.
      for (const point of rest.length ? rest : [first]) ctx.lineTo(...point);
      ctx.stroke();
    }
  }

  useEffect(paint, [open, tall]);

  const at = (e: PointerEvent): Point => {
    const box = canvas.current!.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };
  const stop = (e: PointerEvent) => {
    if (drawing.current === e.pointerId) drawing.current = null;
  };

  return (
    <div className="scratch">
      <button type="button" className="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Hide scratch pad' : 'Scratch pad'}
      </button>
      {open && (
        <>
          <canvas
            ref={canvas}
            style={{ height: tall ? TALL : SHORT }}
            aria-label="Scratch pad: draw your working here"
            onPointerDown={(e) => {
              if (drawing.current !== null) return;
              drawing.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              strokes.current.push([at(e)]);
              paint();
            }}
            onPointerMove={(e) => {
              if (drawing.current !== e.pointerId) return;
              strokes.current.at(-1)!.push(at(e));
              paint();
            }}
            onPointerUp={stop}
            onPointerCancel={stop}
          />
          <div className="button-row">
            <button type="button" className="secondary" onClick={() => { strokes.current.pop(); paint(); }}>Undo</button>
            <button type="button" className="secondary" onClick={() => { strokes.current = []; paint(); }}>Clear</button>
            <button type="button" className="secondary" onClick={() => setTall(!tall)}>{tall ? 'Smaller' : 'Bigger'}</button>
          </div>
        </>
      )}
    </div>
  );
}
