import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * The active link is marked with a rule under the label rather than a filled
 * pill. At this size a pill is a heavy object for a piece of navigation, and
 * the rule reads as "you are here" without competing with the page below.
 */
const linkClass = ({ isActive }: { isActive: boolean }): string =>
  [
    'relative py-1 text-sm whitespace-nowrap transition-colors',
    'after:absolute after:-bottom-px after:left-0 after:h-px after:w-full',
    'after:origin-left after:scale-x-0 after:bg-ink-900 after:transition-transform',
    isActive
      ? 'font-medium text-ink-900 after:scale-x-100'
      : 'text-ink-600 hover:text-ink-900',
  ].join(' ');

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout(): void {
    logout();
    navigate('/');
  }

  /*
   * One definition, rendered in two places: inline on a wide screen, and on
   * its own row below the brand on a narrow one. Three labels plus an
   * account block do not fit across 375px, and letting them wrap pushed the
   * sign-out control off the screen entirely.
   */
  const links = (
    <>
      <NavLink to="/" className={linkClass} end>
        Events
      </NavLink>

      {user && (
        <NavLink to="/bookings" className={linkClass}>
          My bookings
        </NavLink>
      )}

      {isAdmin && (
        <NavLink to="/admin" className={linkClass}>
          Admin
        </NavLink>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur-sm">
      <nav className="mx-auto flex w-full max-w-6xl items-center gap-6 px-4 py-4 sm:px-6">
        <NavLink to="/" className="mr-auto flex items-center gap-2.5">
          {/* A letterform rather than a drawn icon: a 16px ticket with
              perforations turns to mush, where a serif S stays crisp. */}
          <span
            aria-hidden="true"
            className="display grid h-7 w-7 place-items-center rounded-md bg-brand-700 pt-px text-base text-white"
          >
            S
          </span>
          <span className="display text-xl text-ink-900">Showpass</span>
        </NavLink>

        <div className="hidden items-center gap-5 sm:flex">{links}</div>

        {user ? (
          <div className="flex items-center gap-3 sm:border-l sm:border-line sm:pl-5">
            <span className="hidden items-center gap-2 text-sm text-ink-600 sm:flex">
              {user.name}
              {isAdmin && (
                <span className="chip bg-brand-50 text-brand-800">Admin</span>
              )}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="text-sm whitespace-nowrap text-ink-600 transition-colors hover:text-ink-900"
            >
              Sign out
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 sm:border-l sm:border-line sm:pl-5">
            <NavLink
              to="/login"
              className="px-2 text-sm whitespace-nowrap text-ink-600 transition-colors hover:text-ink-900"
            >
              Sign in
            </NavLink>
            <NavLink to="/register" className="btn-primary px-3.5 py-2">
              Sign up
            </NavLink>
          </div>
        )}
      </nav>

      <div className="border-t border-line sm:hidden">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-5 px-4 py-2.5">
          {links}
        </div>
      </div>
    </header>
  );
}
