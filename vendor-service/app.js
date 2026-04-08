const express = require('express');
const dotenv = require('dotenv');

dotenv.config({ path: '../.env' });

const app = express();
const port = process.env.VENDOR_SERVICE_PORT || 4002;

const vendors = [
  { id: 'V-1001', name: 'Northwind Metals', owner: 'Mira Patel', category: 'Manufacturing', status: 'Active', risk: 'Low', contractEnd: '2026-12-15' },
  { id: 'V-1002', name: 'Helio Data Labs', owner: 'Arun Shah', category: 'Analytics', status: 'Review', risk: 'Medium', contractEnd: '2026-09-30' },
  { id: 'V-1003', name: 'Crestline Freight', owner: 'Dana White', category: 'Logistics', status: 'Pending', risk: 'High', contractEnd: '2026-08-20' }
];

app.get('/vendors', (req, res) => {
  res.json(vendors);
});

app.get('/vendors/:id', (req, res) => {
  const vendor = vendors.find((v) => v.id === req.params.id);
  if (!vendor) {
    return res.status(404).json({ message: 'Vendor not found' });
  }
  return res.json(vendor);
});

app.get('/health', (req, res) => {
  res.json({ service: 'vendor-service', status: 'ok' });
});

app.listen(port, () => {
  console.log(`vendor-service running on ${port}`);
});
