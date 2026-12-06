document.getElementById('signupForm').addEventListener('submit', function(e) {
  e.preventDefault();

  const username = document.getElementById('username').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const btn = document.getElementById('btnSignup');

  btn.innerText = "Creating Account...";
  btn.disabled = true;

  fetch('api.php?action=signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, email, password })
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
      alert(data.error || "Sign up failed.");
    }
  })
  .catch(err => alert("Connection error: " + err))
  .finally(() => {
    btn.innerText = "Sign Up";
    btn.disabled = false;
  });
});