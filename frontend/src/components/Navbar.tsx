import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const linkClass = ({ isActive }: { isActive: boolean }): string =>
  [
    'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
    isActive ? 'bg-white/10 text-white' : 'text-ink-300 hover:text-white',
  ].join(' ');

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout(): void {
    logout();
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-ink-950/80 backdrop-blur-md">
      <nav className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 py-3 sm:px-6">
        <NavLink to="/" className="mr-auto flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid h-8 w-8 place-items-center rounded-lg bg-accent-600 text-base"
          >
            🎟
          </span>
          <span className="text-lg font-bold tracking-tight">Showpass</span>
        </NavLink>

        <NavLink to="/" className={linkClass} end>
          Events
        </NavLink>

        {user && (
          <NavLink to="/bookings" className={linkClass}>
            My Bookings
          </NavLink>
        )}

        {isAdmin && (
          <NavLink to="/admin" className={linkClass}>
            Admin
          </NavLink>
        )}

        {user ? (
          <div className="ml-2 flex items-center gap-3 border-l border-ink-700 pl-3">
            <span className="hidden text-sm text-ink-300 sm:inline">
              {user.name}
              {isAdmin && (
                <span className="chip ml-2 bg-accent-500/15 text-accent-300">
                  Admin
                </span>
              )}
            </span>
            <button type="button" onClick={handleLogout} className="btn-ghost">
              Sign out
            </button>
          </div>
        ) : (
          <div className="ml-2 flex items-center gap-2">
            <NavLink to="/login" className="btn-ghost">
              Sign in
            </NavLink>
            <NavLink to="/register" className="btn-primary">
              Sign up
            </NavLink>
          </div>
        )}
      </nav>
    </header>
  );
}
