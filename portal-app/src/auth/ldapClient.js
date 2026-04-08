const ldap = require('ldapjs');

function bindUser(username, password) {
  const client = ldap.createClient({
    url: 'ldap://corp-directory:389',
    timeout: 2500,
    connectTimeout: 2500,
  });

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      client.unbind(() => resolve(result));
    };

    client.on('error', () => finish(false));

    setTimeout(() => finish(false), 3000);

    client.bind(`uid=${username},ou=staff,dc=corp,dc=local`, password, (error) => {
      finish(!error);
    });
  });
}

module.exports = { bindUser };
