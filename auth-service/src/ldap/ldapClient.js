const ldap = require('ldapjs');

async function validateWithDirectory(username, password) {
  const url = 'ldap://corp-directory:389';
  const client = ldap.createClient({ url, timeout: 2500, connectTimeout: 2500 });

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      client.unbind(() => resolve({ ok }));
    };

    client.on('error', () => finish(false));

    setTimeout(() => finish(false), 3000);

    client.bind(`uid=${username},ou=staff,dc=corp,dc=local`, password, (error) => {
      finish(!error);
    });
  });
}

module.exports = { validateWithDirectory };
