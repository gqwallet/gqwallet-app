# navigation

Route table (`AppRoutes.tsx`), route paths (`paths.ts`), mobile header titles and guards (`PublicOnly`, `RequireAuth`, `ShellLayout`). Guards read the session from `context/`; authorization is still enforced by the backend. Every signed-in user lands on the dashboard; administrators keep the full user navigation (their own data only) plus the Administración section with Métricas.
