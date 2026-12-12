/**
 * Tests of the session guards: home redirection and the role-based shell navigation.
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
          <Route path={PATHS.metrics} element={<p>metrics page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => vi.resetAllMocks());

it('lets an administrator use the wallet pages with the user menu plus the Métricas section', () => {
  mockSession(true);
  renderShell(PATHS.transactions);
  expect(screen.getByText('transactions page')).toBeInTheDocument();
  const nav = screen.getByRole('navigation', { name: 'Menú principal' });
  expect(nav).toHaveTextContent('Dashboard');
  expect(nav).toHaveTextContent('Movimientos');
  expect(nav).toHaveTextContent('Administración');
  expect(screen.getByRole('link', { name: /Métricas/ })).toHaveAttribute('href', PATHS.metrics);
  expect(nav).toHaveTextContent('Ana Torres');
  expect(nav).toHaveTextContent('ana@correo.pe');
  expect(nav).not.toHaveTextContent('Equipo GQWallet');
});

it('still lets an administrator open the metrics page', () => {
  mockSession(true);
  renderShell(PATHS.metrics);
  expect(screen.getByText('metrics page')).toBeInTheDocument();
});

it('keeps the Métricas section hidden from a registered user', () => {
  mockSession(false);
  renderShell(PATHS.dashboard);
  expect(screen.getByText('dashboard page')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Métricas/ })).not.toBeInTheDocument();
  expect(screen.getByRole('navigation', { name: 'Menú principal' })).not.toHaveTextContent('Administración');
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
        <Route path={PATHS.metrics} element={<p>metrics page</p>} />
      </Routes>
    </MemoryRouter>,
  );
  expect(screen.getByText('dashboard page')).toBeInTheDocument();
});
