/**
 * Tests of the session guards: home redirection and the shell navigation.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import { useAuth } from '@/context/AuthContext';
import { PublicOnly, ShellLayout } from '@/navigation/guards';
import { PATHS } from '@/navigation/paths';

vi.mock('@/context/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('@/context/ToastContext', () => ({ useToast: () => ({ notify: vi.fn() }) }));

const profile = { id: 'p1', firstName: 'Ana', lastName: 'Torres', roles: ['REGISTERED_USER', 'ADMINISTRATOR'] };
const user = { id: 'p1', email: 'ana@correo.pe', roles: ['REGISTERED_USER', 'ADMINISTRATOR'] };

function mockSession(isAdmin: boolean) {
  vi.mocked(useAuth).mockReturnValue({
    status: 'authenticated',
    isAdmin,
    isNewUser: false,
    profile: isAdmin ? profile : { ...profile, roles: ['REGISTERED_USER'] },
    user: isAdmin ? user : { ...user, roles: ['REGISTERED_USER'] },
    signOut: vi.fn(),
  } as unknown as ReturnType<typeof useAuth>);
}

function renderShell(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<ShellLayout />}>
          <Route path={PATHS.dashboard} element={<p>dashboard page</p>} />
          <Route path={PATHS.transactions} element={<p>transactions page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => vi.resetAllMocks());

it('gives an administrator the same wallet navigation as any user, without an admin section', () => {
  mockSession(true);
  renderShell(PATHS.transactions);
  expect(screen.getByText('transactions page')).toBeInTheDocument();
  const nav = screen.getByRole('navigation', { name: 'Menú principal' });
  expect(nav).toHaveTextContent('Dashboard');
  expect(nav).toHaveTextContent('Movimientos');
  expect(nav).not.toHaveTextContent('Administración');
  expect(screen.queryByRole('link', { name: /Métricas/ })).not.toBeInTheDocument();
  expect(nav).toHaveTextContent('Ana Torres');
  expect(nav).toHaveTextContent('ana@correo.pe');
});

it('shows a registered user the wallet navigation', () => {
  mockSession(false);
  renderShell(PATHS.dashboard);
  expect(screen.getByText('dashboard page')).toBeInTheDocument();
  expect(screen.getByRole('navigation', { name: 'Menú principal' })).toHaveTextContent('Movimientos');
});

it.each([true, false])('sends a signed-in user (admin: %s) from public pages to the dashboard', (isAdmin) => {
  mockSession(isAdmin);
  render(
    <MemoryRouter initialEntries={[PATHS.signIn]}>
      <Routes>
        <Route element={<PublicOnly />}>
          <Route path={PATHS.signIn} element={<p>sign-in page</p>} />
        </Route>
        <Route path={PATHS.dashboard} element={<p>dashboard page</p>} />
      </Routes>
    </MemoryRouter>,
  );
  expect(screen.getByText('dashboard page')).toBeInTheDocument();
});
