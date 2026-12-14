/**
 * Brand art poses preserve the decorative mascot contract and stage bounds.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen } from '@testing-library/react';
import { BrandArt } from '@/components/ui/BrandArt';
import { Bonny } from '@/components/ui/Bonny';

describe('BrandArt', () => {
  it.each([
    ['regia', '0 0 97 136'],
    ['celebra', '0 0 80 136'],
    ['descansa', '0 0 200 114'],
  ] as const)('renders the %s pose with its Figma viewBox', (pose, viewBox) => {
    const { container } = render(<BrandArt pose={pose} />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.firstElementChild).toHaveClass('pointer-events-none', 'h-[124px]', 'w-[150px]');
    expect(container.querySelector('svg')).toHaveAttribute('viewBox', viewBox);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('img')).not.toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(container.textContent).toBe('');
  });

  it.each([
    ['hero', 'h-[124px]', 'w-[150px]'],
    ['access', 'h-[148px]', 'w-44'],
    ['empty', 'h-[108px]', 'w-[200px]'],
  ] as const)('preserves the %s stage through the Bonny compatibility export', (stage, height, width) => {
    const { container } = render(<Bonny stage={stage} position="absolute" className="test-stage" />);
    expect(container.firstElementChild).toHaveAttribute('data-bonny-stage');
    expect(container.firstElementChild).toHaveClass(height, width, 'absolute', 'test-stage', 'overflow-hidden');
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('svg')).toHaveAttribute('viewBox', '0 0 97 136');
  });
});
