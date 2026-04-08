const axios = require('axios');

async function fetchApprovalQueue() {
  const response = await axios.get(`${process.env.APPROVAL_SERVICE_URL}/approvals`);
  return response.data;
}

async function approveItem(id, sessionToken) {
  const response = await axios.post(`${process.env.APPROVAL_SERVICE_URL}/approvals/${id}/approve`, { sessionToken });
  return response.data;
}

module.exports = { fetchApprovalQueue, approveItem };
