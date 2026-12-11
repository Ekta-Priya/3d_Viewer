import { useCallback, useEffect, useRef, useState } from 'react';
import Viewer3D from './components/Viewer3D.jsx';
import ControlsPanel from './components/ControlsPanel.jsx';
import AnnotationList from './components/AnnotationList.jsx';
import SavedSettings from './components/SavedSettings.jsx';
import { deleteSettings, fetchSettings, saveSettings, uploadModel } from './api/client.js';
import { DEFAULT_MODEL, MAX_UPLOAD_MB } from './config.js';

const isModelFile = (f) => /\.(glb|gltf)$/i.test(f.name);
let nextId = 1;
const newId = () => `a${nextId++}`;

export default function App() {
  const viewerRef = useRef(null);
  const uploadSeq = useRef(0);

  // `src` is what the viewer renders; `remoteUrl` is the server URL we persist.
  const [model, setModel] = useState({ src: DEFAULT_MODEL.url, name: DEFAULT_MODEL.name, remoteUrl: null, isDefault: true });
  const [backgroundColor, setBackgroundColor] = useState('#1b1f2a');
  const [wireframe, setWireframe] = useState(false);
  const [environment, setEnvironment] = useState(true);
  const [tintEnabled, setTintEnabled] = useState(false);
  const [tintColor, setTintColor] = useState('#ff6b6b');
  const [annotations, setAnnotations] = useState([]);
  const [load, setLoad] = useState({ status: 'loading' });
  const [toast, setToast] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState({ items: [], loading: true });

  const notify = useCallback((text, kind = 'info') => {
    setToast({ text, kind, id: Date.now() });
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const refreshSaved = useCallback(async () => {
    setSaved((s) => ({ ...s, loading: true }));
    try {
      setSaved({ items: await fetchSettings(), loading: false });
    } catch (err) {
      setSaved({ items: [], loading: false });
      notify(err.message, 'error');
    }
  }, [notify]);
  useEffect(() => { refreshSaved(); }, [refreshSaved]);

  async function handleFile(file) {
    if (!isModelFile(file)) return notify('Please choose a .glb or .gltf file', 'error');
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return notify(`File exceeds ${MAX_UPLOAD_MB} MB`, 'error');

    // 1) Show it immediately from the local file (no network wait).
    const seq = ++uploadSeq.current;
    const localUrl = URL.createObjectURL(file);
    setModel({ src: localUrl, name: file.name, remoteUrl: null, isDefault: false });
    setAnnotations([]);

    // 2) Upload in the background so the model has a shareable URL.
    try {
      const { url } = await uploadModel(file);
      if (seq === uploadSeq.current) {
        setModel((m) => ({ ...m, remoteUrl: url }));
        notify('Model uploaded to server', 'success');
      }
    } catch (err) {
      if (seq === uploadSeq.current) notify(`Showing locally, but upload failed: ${err.message}`, 'error');
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      await saveSettings({
        backgroundColor,
        wireframe,
        environment,
        tintColor: tintEnabled ? tintColor : null,
        modelUrl: model.remoteUrl ?? (model.isDefault ? DEFAULT_MODEL.url : null),
        modelName: model.name,
        annotations: annotations.map(({ label, position }) => ({ label, position })),
      });
      notify('Settings saved', 'success');
      refreshSaved();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function applySaved(s) {
    setBackgroundColor(s.backgroundColor);
    setWireframe(s.wireframe);
    setEnvironment(Boolean(s.environment));
    setTintEnabled(Boolean(s.tintColor));
    if (s.tintColor) setTintColor(s.tintColor);
    if (s.modelUrl && s.modelUrl !== model.src) {
      setModel({ src: s.modelUrl, name: s.modelName || 'saved model', remoteUrl: s.modelUrl, isDefault: s.modelUrl === DEFAULT_MODEL.url });
    }
    setAnnotations((s.annotations || []).map((a) => ({ ...a, id: newId() })));
    notify('Configuration applied', 'success');
  }

  async function handleDelete(id) {
    try {
      await deleteSettings(id);
      setSaved((s) => ({ ...s, items: s.items.filter((i) => i._id !== id) }));
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  const handlePick = useCallback((position) => {
    setAnnotations((list) => [...list, { id: newId(), label: `Hotspot ${list.length + 1}`, position }]);
  }, []);

  return (
    <div className="app">
      <header className="topbar">
        <h1>3D Product Viewer</h1>
        <span className={`status ${load.status}`}>
          {load.status === 'loading' && 'Loading model…'}
          {load.status === 'ready' && 'Ready'}
          {load.status === 'error' && 'Model failed to load'}
        </span>
      </header>

      <main className="layout">
        <aside className="sidebar">
          <ControlsPanel
            modelName={model.name}
            onFile={handleFile}
            backgroundColor={backgroundColor}
            onBackground={setBackgroundColor}
            wireframe={wireframe}
            onWireframe={setWireframe}
            environment={environment}
            onEnvironment={setEnvironment}
            tintEnabled={tintEnabled}
            tintColor={tintColor}
            onTintEnabled={setTintEnabled}
            onTint={setTintColor}
            onResetView={() => viewerRef.current?.resetView()}
            onSave={handleSave}
            saving={saving}
          />
          <AnnotationList
            annotations={annotations}
            onRename={(id, label) => setAnnotations((l) => l.map((a) => (a.id === id ? { ...a, label } : a)))}
            onRemove={(id) => setAnnotations((l) => l.filter((a) => a.id !== id))}
          />
          <SavedSettings items={saved.items} loading={saved.loading} onApply={applySaved} onDelete={handleDelete} onRefresh={refreshSaved} />
        </aside>

        <section className="stage">
          <Viewer3D
            ref={viewerRef}
            modelUrl={model.src}
            backgroundColor={backgroundColor}
            wireframe={wireframe}
            environment={environment}
            tintColor={tintEnabled ? tintColor : null}
            annotations={annotations}
            onPick={handlePick}
            onLoadState={(s) => { setLoad(s); if (s.status === 'error') notify(`Could not load model: ${s.message}`, 'error'); }}
          />
          <p className="hint">Drag: rotate · Right-drag / two fingers: pan · Scroll / pinch: zoom · Double-click: add hotspot</p>
        </section>
      </main>

      {toast && <div className={`toast ${toast.kind}`} role="status">{toast.text}</div>}
    </div>
  );
}
