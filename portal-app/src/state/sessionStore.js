const sessions = new Map();

function setSession(sessionToken, data) {
  sessions.set(sessionToken, data);
}

function getSession(sessionToken) {
  return sessions.get(sessionToken);
}

function clearSession(sessionToken) {
  sessions.delete(sessionToken);
}

module.exports = {
  setSession,
  getSession,
  clearSession,
};
