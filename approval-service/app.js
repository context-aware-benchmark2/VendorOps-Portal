const express = require('express');
const dotenv = require('dotenv');
const { publishApprovalEvent } = require('./src/events/publisher');
const { sendApprovalToKafka } = require('./src/events/kafkaProducer');

dotenv.config({ path: '../.env' });

const app = express();
app.use(express.json());

const port = process.env.APPROVAL_SERVICE_PORT || 4003;

const approvals = [
  { id: 'A-9101', vendorId: 'V-1002', vendorName: 'Helio Data Labs', requestedBy: 'demoUser', status: 'Pending', approvalToken: 'sampleApprovalRef' },
  { id: 'A-9102', vendorId: 'V-1003', vendorName: 'Crestline Freight', requestedBy: 'ops.ramos', status: 'Pending', approvalToken: 'sampleApprovalRef2' }
];

app.get('/approvals', (req, res) => {
  res.json(approvals);
});

app.post('/approvals/:id/approve', async (req, res) => {
  const approval = approvals.find((a) => a.id === req.params.id);
  if (!approval) {
    return res.status(404).json({ message: 'Approval item not found' });
  }

  const { sessionToken } = req.body;
  approval.status = 'Approved';

  await publishApprovalEvent({
    approvalToken: approval.approvalToken,
    sessionToken,
    approvalId: approval.id,
  });

  await sendApprovalToKafka({
    approvalToken: approval.approvalToken,
    sessionToken,
    approvalId: approval.id,
  });

  return res.json(approval);
});

app.get('/health', (req, res) => {
  res.json({ service: 'approval-service', status: 'ok' });
});

app.listen(port, () => {
  console.log(`approval-service running on ${port}`);
});
