import { useEffect, useRef, useState } from 'react';

export const useSocket = (url: string | null) => {
  const socket = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<any>(null);

  useEffect(() => {
    if (!url) return;

    socket.current = new WebSocket(url);

    socket.current.onopen = () => {
      setIsConnected(true);
    };

    socket.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setLastMessage(data);
      } catch (e) {
        // Silent failure for security
      }
    };

    socket.current.onclose = () => {
      setIsConnected(false);
    };

    return () => {
      socket.current?.close();
    };
  }, [url]);

  const sendMessage = (message: any) => {
    if (socket.current?.readyState === WebSocket.OPEN) {
      socket.current.send(JSON.stringify(message));
    }
  };

  return { isConnected, lastMessage, sendMessage };
};
