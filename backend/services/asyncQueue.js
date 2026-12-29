const crypto = require("crypto");

// Simple in-memory job queue for development
// In production, this should be replaced with BullMQ + Redis
const jobs = new Map();

/**
 * Enqueue a task to be processed asynchronously.
 * @param {Function} taskFn - The async function to execute.
 * @returns {string} jobId - The generated job ID.
 */
function enqueueJob(taskFn) {
  const jobId = crypto.randomUUID();
  
  jobs.set(jobId, {
    id: jobId,
    status: "processing",
    progress: 0,
    result: null,
    error: null,
    createdAt: new Date(),
  });

  // Execute asynchronously without blocking the event loop
  Promise.resolve()
    .then(async () => {
      // Small simulated delay for realistic feel
      await new Promise(r => setTimeout(r, 1000));
      updateJobProgress(jobId, 25);
      
      const result = await taskFn();
      
      updateJobProgress(jobId, 100);
      jobs.set(jobId, { ...jobs.get(jobId), status: "completed", result });
    })
    .catch((error) => {
      console.error(`Job ${jobId} failed:`, error);
      jobs.set(jobId, {
        ...jobs.get(jobId),
        status: "failed",
        error: error.message || "An unknown error occurred",
      });
    });

  return jobId;
}

function updateJobProgress(jobId, progress) {
  if (jobs.has(jobId)) {
    jobs.set(jobId, { ...jobs.get(jobId), progress });
  }
}

function getJobStatus(jobId) {
  return jobs.get(jobId) || null;
}

module.exports = {
  enqueueJob,
  updateJobProgress,
  getJobStatus,
};
