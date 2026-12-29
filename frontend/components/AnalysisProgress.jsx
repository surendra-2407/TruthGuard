import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../services/api';

export default function AnalysisProgress({ jobId, onComplete, onError }) {
  const [status, setStatus] = useState('processing');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let intervalId;

    const pollStatus = async () => {
      try {
        const { data } = await api.get(`/jobs/${jobId}`);
        setStatus(data.status);
        setProgress(data.progress);

        if (data.status === 'completed') {
          clearInterval(intervalId);
          onComplete(data.result);
        } else if (data.status === 'failed') {
          clearInterval(intervalId);
          onError(data.error || 'An unknown error occurred during analysis');
        }
      } catch (err) {
        console.error("Polling error", err);
        clearInterval(intervalId);
        onError('Failed to fetch analysis status');
      }
    };

    if (jobId && status === 'processing') {
      intervalId = setInterval(pollStatus, 2000);
    }

    return () => clearInterval(intervalId);
  }, [jobId, status, onComplete, onError]);

  const stages = [
    { label: "Extracting metadata and frames", threshold: 10 },
    { label: "Running deepfake AI models", threshold: 40 },
    { label: "Cross-referencing fact checks", threshold: 70 },
    { label: "Generating final verdict", threshold: 90 }
  ];

  const currentStageIndex = stages.findIndex((s, i) => 
    progress < s.threshold || i === stages.length - 1
  );

  return (
    <div className="w-full max-w-2xl mx-auto my-8 p-8 bg-gray-900/50 backdrop-blur-xl border border-gray-800 rounded-2xl shadow-2xl">
      <div className="flex flex-col items-center justify-center space-y-6">
        
        {/* Animated Icon */}
        <div className="relative flex items-center justify-center w-24 h-24">
          {status === 'processing' && (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
              className="absolute inset-0 rounded-full border-t-2 border-r-2 border-blue-500 border-opacity-70"
            />
          )}
          {status === 'processing' ? (
            <Loader2 className="w-10 h-10 text-blue-400 animate-spin" />
          ) : status === 'completed' ? (
            <CheckCircle2 className="w-14 h-14 text-green-500" />
          ) : (
            <AlertCircle className="w-14 h-14 text-red-500" />
          )}
        </div>

        {/* Text Status */}
        <div className="text-center space-y-2">
          <h3 className="text-xl font-bold text-white tracking-wide">
            {status === 'processing' ? "Analyzing Media..." : status === 'completed' ? "Analysis Complete" : "Analysis Failed"}
          </h3>
          <p className="text-gray-400 font-medium">
            {status === 'processing' ? stages[currentStageIndex].label : ""}
          </p>
        </div>

        {/* Progress Bar */}
        {status === 'processing' && (
          <div className="w-full space-y-2">
            <div className="flex justify-between text-xs text-gray-500 font-mono">
              <span>0%</span>
              <span>{Math.round(progress)}%</span>
              <span>100%</span>
            </div>
            <div className="h-2 w-full bg-gray-800 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-gradient-to-r from-blue-600 to-indigo-400"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ ease: "easeInOut", duration: 0.5 }}
              />
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
