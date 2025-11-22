import { useEffect, useRef, useState } from 'react';

const ICE_SERVERS = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
    ],
};

export const useWebRTC = (signalingSocket: any) => {
    const [localStream, setLocalStream] = useState<MediaStream | null>(null);
    const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
    const peerConnection = useRef<RTCPeerConnection | null>(null);

    useEffect(() => {
        const init = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
                setLocalStream(stream);

                peerConnection.current = new RTCPeerConnection(ICE_SERVERS);

                stream.getTracks().forEach(track => {
                    peerConnection.current?.addTrack(track, stream);
                });

                peerConnection.current.ontrack = (event) => {
                    setRemoteStream(event.streams[0]);
                };

                peerConnection.current.onicecandidate = (event) => {
                    if (event.candidate) {
                        signalingSocket.sendMessage({ type: 'candidate', candidate: event.candidate });
                    }
                };
            } catch (err) {
                console.error("Error accessing media devices:", err);
            }
        };

        init();

        return () => {
            localStream?.getTracks().forEach(track => track.stop());
            peerConnection.current?.close();
        };
    }, []);

    const handleSignalingData = async (data: any) => {
        if (!peerConnection.current) return;

        try {
            if (data.type === 'offer') {
                await peerConnection.current.setRemoteDescription(new RTCSessionDescription(data.offer));
                const answer = await peerConnection.current.createAnswer();
                await peerConnection.current.setLocalDescription(answer);
                signalingSocket.sendMessage({ type: 'answer', answer });
            } else if (data.type === 'answer') {
                await peerConnection.current.setRemoteDescription(new RTCSessionDescription(data.answer));
            } else if (data.type === 'candidate') {
                await peerConnection.current.addIceCandidate(new RTCIceCandidate(data.candidate));
            }
        } catch (err) {
            console.error("Error handling signaling data:", err);
        }
    };

    const createOffer = async () => {
        if (!peerConnection.current) return;
        const offer = await peerConnection.current.createOffer();
        await peerConnection.current.setLocalDescription(offer);
        signalingSocket.sendMessage({ type: 'offer', offer });
    };

    const endCall = () => {
        localStream?.getTracks().forEach(track => track.stop());
        peerConnection.current?.close();
        setLocalStream(null);
        setRemoteStream(null);
    }

    return { localStream, remoteStream, handleSignalingData, createOffer, endCall };
};
