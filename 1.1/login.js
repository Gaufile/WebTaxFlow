document.getElementById('loginForm').addEventListener('submit', async function(e) {
  e.preventDefault();

  const loginInput = document.getElementById('user').value.trim();
  const password = document.getElementById('pass').value;
  const btn = document.getElementById('btnLogin');

  btn.innerText = "Verifying...";
  btn.disabled = true;

  try {
    let email = loginInput;

    // If the user typed a username (no "@"), look up their email first
    if (!loginInput.includes('@')) {
      const { data: foundEmail, error: lookupError } = await supabaseClient
        .rpc('get_email_by_username', { p_username: loginInput });

      if (lookupError || !foundEmail) {
        alert("Invalid login credentials.");
        return;
      }
      email = foundEmail;
    }

    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: email,
      password: password
    });

    if (error) {
      alert(error.message || "Login failed.");
      return;
    }

    // Fetch the user's username from the profiles table
    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('username')
      .eq('id', data.user.id)
      .single();

    sessionStorage.setItem("taxflow_user", JSON.stringify({
      userId: data.user.id,
      username: profile ? profile.username : email
    }));

    window.location.href = 'main.html';
  } catch (err) {
    alert("Connection error: " + err.message);
  } finally {
    btn.innerText = "Login";
    btn.disabled = false;
  }
});