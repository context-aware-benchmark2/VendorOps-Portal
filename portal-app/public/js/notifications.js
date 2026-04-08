(async function () {
  const target = document.getElementById('notification-session-check');
  try {
    const response = await fetch(`${window.APP_CONFIG.publicBaseUrl}/api/session/check`, {
      headers: {
        Authorization: `Bearer ${window.SESSION_TOKEN}`,
      },
    });
    const data = await response.json();
    target.textContent = data.active ? `Verified session for ${data.username}` : 'Verification required';
  } catch (error) {
    target.textContent = 'Verification service unavailable';
  }
})();
