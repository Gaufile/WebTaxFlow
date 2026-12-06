document.getElementById('loginForm').addEventListener('submit', function(e) {
  e.preventDefault();

  const user = document.getElementById('user').value.trim();
  const pass = document.getElementById('pass').value;
  const btn = document.getElementById('btnLogin');

  btn.innerText = "Verifying...";
  btn.disabled = true;

  fetch('api.php?action=login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user, password: pass })
  })
  .then(res => res.json())
  .then(data => {
    if (data.status === 'success') {
      sessionStorage.setItem("taxflow_user", JSON.stringify({
        userId: data.userId,
        username: data.username
      }));
      window.location.href = 'main.html';
    } else {
      alert(data.error || "Login failed.");
    }
  })
  .catch(err => alert("Connection error: " + err))
  .finally(() => {
    btn.innerText = "Login";
    btn.disabled = false;
  });
});