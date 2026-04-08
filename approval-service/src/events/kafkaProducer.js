const { Kafka } = require('kafkajs');

const brokers = (process.env.KAFKA_BROKERS || 'kafka:9092').split(',');
const securityProtocol = process.env.KAFKA_SECURITY_PROTOCOL || 'PLAINTEXT';

const kafka = new Kafka({
  clientId: 'vendorops-approval-service',
  brokers,
  ssl: securityProtocol !== 'PLAINTEXT',
});

const producer = kafka.producer();
let connected = false;

async function ensureConnected() {
  if (!connected) {
    await producer.connect();
    connected = true;
  }
}

async function sendApprovalToKafka(eventPayload) {
  try {
    await ensureConnected();
    await producer.send({
      topic: 'approval-events',
      messages: [{ value: JSON.stringify(eventPayload) }],
    });
  } catch (error) {
    return null;
  }
  return true;
}

module.exports = { sendApprovalToKafka };
