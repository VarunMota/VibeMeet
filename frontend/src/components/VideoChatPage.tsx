import React, { useEffect, useRef } from 'react';



interface VideoChatPageProps {
    localStream: MediaStream | null;
    remoteStream: MediaStream | null;
    onNext: () => void;
    onEnd: () => void;
    onReport: () => void;
    isSearching?: boolean;
}

export const VideoChatPage: React.FC<VideoChatPageProps> = ({ localStream, remoteStream, onNext, onEnd, onReport, isSearching = false }) => {
    const localVideoRef = useRef<HTMLVideoElement>(null);
    const remoteVideoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        if (localVideoRef.current && localStream) {
            localVideoRef.current.srcObject = localStream;
        }
    }, [localStream]);

    useEffect(() => {
        if (remoteVideoRef.current && remoteStream) {
            remoteVideoRef.current.srcObject = remoteStream;
        }
    }, [remoteStream]);

    return (
        <div className="video-chat-container">
            <div className="video-area">
                <div className="remote-video-wrapper">
                    <video ref={remoteVideoRef} autoPlay playsInline className="remote-video" />
                    {!remoteStream && !isSearching && <div className="placeholder">Waiting for video...</div>}
                    {isSearching && (
                        <div className="searching-overlay">
                            <h2>Searching for partner...</h2>
                            <div className="loader"></div>
                        </div>
                    )}
                </div>
                <div className="local-video-wrapper">
                    <video ref={localVideoRef} autoPlay playsInline muted className="local-video" />
                </div>
            </div>

            <div className="controls">
                <button onClick={onNext} className="next-btn" disabled={isSearching}>Next</button>
                <button onClick={onEnd} className="end-btn">End</button>
                <button onClick={onReport} className="report-btn" disabled={isSearching}>Report</button>
            </div>
        </div>
    );
};
