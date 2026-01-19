import { useState, useEffect } from 'react';
import { Canvas } from './components/Canvas/Canvas';
import { Toolbar } from './components/Toolbar/Toolbar';
import { socket } from './services/socket';

function App() {
  const [isConnected, setIsConnected] = useState(false);
  const [showWarning, setShowWarning] = useState(false);

  useEffect(() => {
    const onConnect = () => {
      setIsConnected(true);
      setShowWarning(false);
    };
    
    const onDisconnect = () => {
      setIsConnected(false);
    };

    const onConnectError = () => {
      setIsConnected(false);
      setShowWarning(true);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);

    // Check initial connection state
    setIsConnected(socket.connected);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
    };
  }, []);

  return (
    <div className="w-screen h-screen overflow-hidden flex flex-col bg-gray-50">
      {showWarning && (
        <div className="absolute top-0 left-0 right-0 z-50 bg-yellow-100 border-b border-yellow-400 text-yellow-800 px-4 py-2 text-sm text-center">
          ⚠️ Server not connected. Make sure the server is running on port 3000. Drawing will work locally but won't sync with other users.
        </div>
      )}
      <header className="absolute top-4 left-1/2 -translate-x-1/2 z-10 bg-white/90 backdrop-blur shadow-xl rounded-xl p-3 flex items-center gap-6 border border-gray-100">
        <h1 className="text-lg font-bold px-2 text-gray-800 hidden md:block">Flam Canvas</h1>
        <div className="h-6 w-px bg-gray-200 hidden md:block" />
        <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} title={isConnected ? 'Connected' : 'Disconnected'} />
        <Toolbar />
      </header>
      <main className="flex-1 relative">
        <Canvas />
      </main>
    </div>
  );
}

export default App;
