/**
 * Brand mark geometry and existing lockup accessibility.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen } from '@testing-library/react';
import { Brand } from '@/components/layout/Brand';
import { Logomark } from '@/components/ui/Logomark';

describe('Logomark', () => {
  it('renders a silent, token-colored mark at the requested size', () => {
    const { container } = render(<Logomark size={44} />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('viewBox', '0 0 200 200');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('width', '44');
    expect(svg).toHaveAttribute('height', '44');
    expect(svg?.querySelector('circle')).toHaveAttribute('r', '60.83');
    expect(svg?.querySelector('circle')).toHaveAttribute('stroke-width', '45');
    expect(svg?.querySelector('circle')).toHaveClass('stroke-primary');
    const bars = svg?.querySelectorAll('rect');
    expect(bars).toHaveLength(4);
    [20, 32, 46].forEach((height, index) => {
      expect(bars?.[index]).toHaveAttribute('x', String(79 + 16 * index));
      expect(bars?.[index]).toHaveAttribute('y', String(124 - height));
      expect(bars?.[index]).toHaveAttribute('height', String(height));
      expect(bars?.[index]).toHaveAttribute('width', '12');
      expect(bars?.[index]).toHaveAttribute('rx', '6');
      expect(bars?.[index]).toHaveClass(index === 2 ? 'fill-content-primary' : 'fill-brand-key');
    });
    expect(bars?.[3]).toHaveAttribute('x', '130');
    expect(bars?.[3]).toHaveAttribute('width', '56.67');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it.each(['default', 'large'] as const)('preserves the %s lockup text, accessible name and box', (size) => {
    const { container, rerender } = render(<a href="/"><Brand size={size} /></a>);
    expect(screen.getByRole('link', { name: 'GQWallet' })).toHaveTextContent(/^GQWallet$/);
    expect(container.querySelector('svg')?.parentElement).toHaveClass(size === 'large' ? 'h-11 w-14' : 'h-9 w-11');
    expect(screen.getByText('GQ')).toHaveClass('font-bold');
    expect(screen.getByText('Wallet')).toHaveClass('font-normal');
    rerender(<Brand size={size} isInverse isMarkOnly className="test-lockup" />);
    expect(container.textContent).toBe('');
    expect(container.firstElementChild).toHaveClass('test-lockup');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws the inverse lockup mark in white so it stays visible on primary backgrounds', () => {
    const { container } = render(<Brand isInverse />);
    const svg = container.querySelector('svg');
    expect(svg?.querySelector('circle')).toHaveClass('stroke-white');
    expect(svg?.querySelectorAll('rect')[2]).toHaveClass('fill-white');
    expect(svg?.querySelector('circle')).not.toHaveClass('stroke-primary');
  });
});
