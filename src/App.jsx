import { lazy, Suspense, useState } from "react";
import { assets } from "./assets-data";
import "./App.css";

const Scene3D = lazy(() => import("./components/Scene3D"));

function SceneLoadingFallback() {
  return <div className="scene-loading" />;
}

function App() {
  const [selectedAsset, setSelectedAsset] = useState(null);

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
