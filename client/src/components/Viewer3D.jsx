import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { ViewerEngine } from '../three/ViewerEngine.js';

/**
 * Thin React shell around ViewerEngine. Props are mirrored into the engine via
 * effects; `onLoadState` reports loading / ready / error back to the page.
 */
const Viewer3D = forwardRef(function Viewer3D(
  { modelUrl, backgroundColor, wireframe, environment, tintColor, annotations, onPick, onLoadState },
  ref,
) {
  const containerRef = useRef(null);
  const engineRef = useRef(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  useImperativeHandle(ref, () => ({ resetView: () => engineRef.current?.resetView() }), []);

  useEffect(() => {
    const engine = new ViewerEngine(containerRef.current, { onPick: (p) => onPickRef.current?.(p) });
    engineRef.current = engine;
    return () => engine.dispose();
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!modelUrl) return;
    let cancelled = false;
    onLoadState?.({ status: 'loading' });
    engine
      .loadModel(modelUrl)
      .then(() => !cancelled && onLoadState?.({ status: 'ready' }))
      .catch((err) => {
        if (cancelled) return;
        if (!engine.model) engine.loadFallback();
        onLoadState?.({ status: 'error', message: err.message });
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelUrl]);

  useEffect(() => engineRef.current?.setBackground(backgroundColor), [backgroundColor]);
  useEffect(() => engineRef.current?.setWireframe(wireframe), [wireframe]);
  useEffect(() => engineRef.current?.setEnvironment(environment), [environment]);
  useEffect(() => engineRef.current?.setTint(tintColor), [tintColor]);
  useEffect(() => engineRef.current?.setAnnotations(annotations), [annotations]);

  return <div className="viewer-canvas" ref={containerRef} />;
});

export default Viewer3D;
