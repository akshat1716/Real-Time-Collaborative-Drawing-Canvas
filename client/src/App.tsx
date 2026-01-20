import { useState, useEffect } from 'react';
import { Canvas } from './components/Canvas/Canvas';
import { Toolbar } from './components/Toolbar/Toolbar';
import { ConnectionStatus } from './components/UI/ConnectionStatus';

function App() {
  return (
    <div className="w-screen h-screen overflow-hidden flex flex-col bg-gray-50">
      <header className="absolute top-4 left-1/2 -translate-x-1/2 z-10 bg-white/90 backdrop-blur shadow-xl rounded-xl p-3 flex items-center gap-6 border border-gray-100">
        <h1 className="text-lg font-bold px-2 text-gray-800 hidden md:block">Flam Canvas</h1>
        <div className="h-6 w-px bg-gray-200 hidden md:block" />
        <Toolbar />
      </header>
      <main className="flex-1 relative">
        <Canvas width={window.innerWidth} height={window.innerHeight} />
        <ConnectionStatus />
      </main>
    </div>
  );
}

export default App;
