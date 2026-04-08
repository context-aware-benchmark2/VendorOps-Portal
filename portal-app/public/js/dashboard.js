(async function () {
  const statusElement = document.getElementById('session-check');
  try {
    const response = await fetch(`${window.APP_CONFIG.publicBaseUrl}/api/session/check`, {
      headers: {
        Authorization: `Bearer ${window.SESSION_TOKEN}`,
      },
    });
    const data = await response.json();
    statusElement.textContent = data.active ? `Session active for ${data.username}` : 'Session inactive';
  } catch (error) {
    statusElement.textContent = 'Session check unavailable';
  }
})();
