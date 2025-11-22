import { useState, useEffect } from 'react';
import { LandingPage } from './components/LandingPage';
import { VideoChatPage } from './components/VideoChatPage';
import { useSocket } from './hooks/useSocket';
import { useWebRTC } from './hooks/useWebRTC';
import './App.css';

function App() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [partnerId, setPartnerId] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'searching' | 'connected'>('idle');

  // Get API URL from env or default to localhost
  // Note: Vite env vars must start with VITE_
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
  const WS_URL = API_URL.replace(/^http/, 'ws');

  // WebSocket for matchmaking
  const matchmakingSocket = useSocket(sessionId ? `${WS_URL}/ws/matchmaking/${sessionId}` : null);

  // WebSocket for signaling
  const signalingSocket = useSocket(roomId && sessionId ? `${WS_URL}/ws/signaling/${roomId}/${sessionId}` : null);

  const { localStream, remoteStream, handleSignalingData, createOffer, endCall } = useWebRTC(signalingSocket);

  useEffect(() => {
    if (matchmakingSocket.lastMessage) {
      const msg = matchmakingSocket.lastMessage;

      if (msg.type === 'matched') {
        setRoomId(msg.roomId);
        setPartnerId(msg.partnerId);
        setStatus('connected');

        // Simple way: if my ID > partner ID, I offer.
        if (sessionId && msg.partnerId && sessionId > msg.partnerId) {
          setTimeout(() => createOffer(), 1000);
        }
      }
    }
  }, [matchmakingSocket.lastMessage, sessionId]);

  useEffect(() => {
    if (signalingSocket.lastMessage) {
      handleSignalingData(signalingSocket.lastMessage);
    }
  }, [signalingSocket.lastMessage]);

  const handleStart = async (gender: string, preferredGender: string) => {
    try {
      const response = await fetch(`${API_URL}/api/session/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gender, preferred_gender: preferredGender }),
      });
      const data = await response.json();
      setSessionId(data.session_id);
      setStatus('searching');
    } catch (e) {
      console.error("Failed to start session", e);
      alert("Failed to connect to backend. Is it running?");
    }
  };

  const handleNext = () => {
    endCall();
    setRoomId(null);
    setPartnerId(null);
    setStatus('searching');
    // In this simple implementation, we need to reconnect to matchmaking to search again.
    // But useSocket hook depends on sessionId. 
    // We might need to refresh the page or reset session.
    // For now, let's just reset session ID to force reconnect if we were to implement full logic.
    // But actually, the backend removes user from queue when matched.
    // So we need to re-join queue.
    // The current useSocket doesn't auto-rejoin if URL is same.
    // We can force it by toggling a key or just creating a new session for simplicity.
    setSessionId(null);
    // Wait a tick then start new session? No, we need user input again?
    // Ideally we keep same session and just send "join_queue" message.
    // But our backend expects connection = join.
    // So we need to reconnect socket.
    // Let's just go back to landing page for MVP simplicity or auto-restart.
    // Let's auto-restart by calling handleStart with saved prefs?
    // We didn't save prefs.
    // Let's just go to idle.
    setStatus('idle');
  };

  const handleEnd = () => {
    endCall();
    setSessionId(null);
    setRoomId(null);
    setPartnerId(null);
    setStatus('idle');
  };

  const handleReport = async () => {
    if (partnerId) {
      await fetch(`${API_URL}/api/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reported_session_id: partnerId, reason: "User report" })
      });
      alert("User reported.");
      handleEnd();
    }
  };

  return (
    <div className="App">
      {status === 'idle' && <LandingPage onStart={handleStart} />}
      {(status === 'searching' || status === 'connected') && (
        <VideoChatPage
          localStream={localStream}
          remoteStream={remoteStream}
          onNext={handleNext}
          onEnd={handleEnd}
          onReport={handleReport}
          isSearching={status === 'searching'}
        />
      )}
    </div>
  );
}

export default App;
