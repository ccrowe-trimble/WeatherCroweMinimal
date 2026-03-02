export async function login(userName: string, password: string) {
  const res = await fetch('/api/auth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ UserName: userName, Password: password })
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Login failed: ${res.status} ${txt}`);
  }
  const data = await res.json();
  if (data.token) {
    localStorage.setItem('wc_token', data.token);
  }
  return data;
}

export function getToken(): string | undefined {
  return localStorage.getItem('wc_token') ?? undefined;
}

export function logout() {
  localStorage.removeItem('wc_token');
}
