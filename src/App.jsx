import { lazy, Suspense, useState, useEffect } from "react";
import { assets as staticAssets } from "./assets-data";
import "./App.css";

const Scene3D = lazy(() => import("./components/Scene3D"));

function SceneLoadingFallback() {
  return <div className="scene-loading" />;
}

function App() {
  const [assets, setAssets] = useState([]);
  const [selectedAsset, setSelectedAsset] = useState(null);

  useEffect(() => {
    // Try the live API first; fall back to static data if the server isn't running.
    fetch("/api/assets")
      .then((r) => {
        if (!r.ok) throw new Error("API unavailable");
        return r.json();
      })
      .then((data) => setAssets(data))
      .catch(() => {
        console.info("[App] Backend offline — using static asset data.");
        setAssets(staticAssets);
      });
  }, []);

  if (!assets.length) return <SceneLoadingFallback />;

  return (
    <div
      className={`app${selectedAsset ? " app--asset-focus" : ""}`}
      style={{ "--accent": selectedAsset?.color ?? "#ff9e66" }}
    >
      <div className="scene-container">
        <Suspense fallback={<SceneLoadingFallback />}>
          <Scene3D
            assets={assets}
            selectedAsset={selectedAsset}
            onSelectAsset={setSelectedAsset}
            onClose={() => setSelectedAsset(null)}
          />
        </Suspense>
      </div>
    </div>
  );
}

export default App;
