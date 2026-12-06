document.getElementById('signupForm').addEventListener('submit', async function(e) {
  e.preventDefault();

  const username = document.getElementById('username').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const btn = document.getElementById('btnSignup');

  btn.innerText = "Creating Account...";
  btn.disabled = true;

  try {
    // 1. Create the user in Supabase Auth
    const { data, error } = await supabaseClient.auth.signUp({
      email: email,
      password: password
    });

    if (error) {
      alert(error.message || "Sign up failed.");
      return;
    }

    // 2. Save the username in the profiles table
    const { error: profileError } = await supabaseClient
      .from('profiles')
      .insert([{ id: data.user.id, username: username }]);

    if (profileError) {
      alert("Account created, but username error: " + profileError.message);
      return;
    }

    // 3. Save session and redirect
    sessionStorage.setItem("taxflow_user", JSON.stringify({
      userId: data.user.id,
      username: username
    }));

    window.location.href = 'main.html';
  } catch (err) {
    alert("Connection error: " + err.message);
  } finally {
    btn.innerText = "Sign Up";
    btn.disabled = false;
  }
});