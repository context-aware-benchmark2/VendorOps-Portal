const axios = require('axios');

async function fetchVendors() {
  const response = await axios.get(`${process.env.VENDOR_SERVICE_URL}/vendors`);
  return response.data;
}

async function fetchVendorById(id) {
  const response = await axios.get(`${process.env.VENDOR_SERVICE_URL}/vendors/${id}`);
  return response.data;
}

module.exports = { fetchVendors, fetchVendorById };
