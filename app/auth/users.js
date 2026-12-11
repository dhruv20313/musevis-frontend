// Accounts live in localStorage until we have a backend. Not secure.
import { demoUser } from './demoUser';

const USERS = 'musevis-users';
const SESSION = 'musevis-user';

function readUsers() {
  try {
    const list = JSON.parse(localStorage.getItem(USERS));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

const clean = (email) => email.trim().toLowerCase();
const find = (email) => readUsers().find((u) => u.email === email);

// Store a salted hash, not the password.
// crypto.subtle only works on localhost or HTTPS.
async function hash(password, salt) {
  const bytes = new TextEncoder().encode(salt + password);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function signUp(name, email, password) {
  email = clean(email);
  if (email === demoUser.email || find(email)) return 'An account with this email already exists.';
  const salt = String(crypto.getRandomValues(new Uint32Array(4)));
  const user = { name: name.trim() || email, email, salt, hash: await hash(password, salt) };
  localStorage.setItem(USERS, JSON.stringify([...readUsers(), user]));
  return '';
}

// Saved accounts first, then the test login.
export async function logIn(email, password) {
  email = clean(email);
  const saved = find(email);
  const ok = saved
    ? saved.hash === (await hash(password, saved.salt))
    : email === demoUser.email && password === demoUser.password;
  if (ok) sessionStorage.setItem(SESSION, email);
  return ok;
}

export function currentUser() {
  const email = sessionStorage.getItem(SESSION);
  if (!email) return null;
  const user = email === demoUser.email ? demoUser : find(email);
  return user ? { name: user.name, email: user.email } : null;
}

export function logOut() {
  sessionStorage.removeItem(SESSION);
}
