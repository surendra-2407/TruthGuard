const { getJobStatus } = require("../services/asyncQueue");

const getJob = (req, res) => {
  const { jobId } = req.params;
  const status = getJobStatus(jobId);

  if (!status) {
    return res.status(404).json({ message: "Job not found" });
  }

  res.json(status);
};

module.exports = { getJob };
