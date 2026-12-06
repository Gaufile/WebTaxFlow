function getCurrentUser() {
  const user = sessionStorage.getItem("taxflow_user");
  return user ? JSON.parse(user) : null;
}

function requireAuth() {
  const user = getCurrentUser();
  if (!user || !user.userId) {
    window.location.href = "login.html";
    return null;
  }
  return user;
}

async function logout() {
  if (typeof supabaseClient !== "undefined") {
    await supabaseClient.auth.signOut();
  }
  sessionStorage.removeItem("taxflow_user");
  window.location.href = "index.html";
}

function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}