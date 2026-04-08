const amqp = require('amqplib');

async function publishApprovalEvent(payload) {
  const connectionUrl = 'amqp://rabbitmq:5672';
  try {
    const connection = await amqp.connect(connectionUrl);
    const channel = await connection.createChannel();
    await channel.assertQueue('approval.events', { durable: false });
    channel.sendToQueue('approval.events', Buffer.from(JSON.stringify(payload)));
    setTimeout(() => connection.close(), 200);
  } catch (error) {
    return null;
  }
  return true;
}

module.exports = { publishApprovalEvent };
