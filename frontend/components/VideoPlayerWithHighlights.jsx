import React, { useRef, useState } from 'react';

export default function VideoPlayerWithHighlights({ videoUrl, fileBuffer, suspiciousSegments }) {
  const videoRef = useRef(null);
  const [duration, setDuration] = useState(0);

  // Attempt to parse MM:SS to seconds
  const parseTimestamp = (timestamp) => {
    if (!timestamp) return 0;
    const parts = timestamp.split(':').map(Number);
    if (parts.length === 2) {
      return parts[0] * 60 + parts[1];
    } else if (parts.length === 3) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
    return 0;
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const seekTo = (seconds) => {
    if (videoRef.current) {
      videoRef.current.currentTime = seconds;
      videoRef.current.play();
    }
  };

  // Convert File object to local Object URL if provided
  const srcUrl = React.useMemo(() => {
    if (videoUrl) return videoUrl;
    if (fileBuffer) {
      return URL.createObjectURL(fileBuffer);
    }
    return null;
  }, [videoUrl, fileBuffer]);

  if (!srcUrl) return <p className="text-gray-500">Video source unavailable.</p>;

  return (
    <div className="w-full flex flex-col space-y-4">
      <div className="relative rounded-xl overflow-hidden shadow-2xl bg-black">
        <video
          ref={videoRef}
          src={srcUrl}
          controls
          onLoadedMetadata={handleLoadedMetadata}
          className="w-full h-auto max-h-[500px]"
        />
        
        {/* Timeline Highlight Bar */}
        {duration > 0 && suspiciousSegments && suspiciousSegments.length > 0 && (
          <div className="absolute bottom-12 left-0 right-0 h-1 bg-transparent px-4 pointer-events-none">
            <div className="relative w-full h-full">
              {suspiciousSegments.map((segment, idx) => {
                const seconds = parseTimestamp(segment.timestamp);
                const leftPercent = Math.min((seconds / duration) * 100, 99);
                return (
                  <div
                    key={idx}
                    className="absolute top-0 bottom-0 w-2 bg-red-500 rounded-full z-20 pointer-events-auto cursor-pointer hover:scale-150 transition-transform"
                    style={{ left: `${leftPercent}%` }}
                    title={segment.description}
                    onClick={() => seekTo(seconds)}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>

      {suspiciousSegments && suspiciousSegments.length > 0 && (
        <div className="bg-red-50/10 border border-red-500/30 rounded-lg p-4">
          <h4 className="text-red-400 font-semibold mb-2">Suspicious Segments Detected</h4>
          <ul className="space-y-2">
            {suspiciousSegments.map((segment, idx) => {
              const seconds = parseTimestamp(segment.timestamp);
              return (
                <li key={idx} className="flex items-start text-sm text-gray-300">
                  <button 
                    onClick={() => seekTo(seconds)}
                    className="mr-3 mt-0.5 text-red-400 hover:text-red-300 transition-colors font-mono font-medium"
                  >
                    {segment.timestamp}
                  </button>
                  <span>{segment.description}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
