// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import ClimbCalculator from '@/app/components/ClimbCalculator';

it('keeps the manual climb defaults and all three estimates in server HTML', () => {
  document.body.innerHTML = renderToStaticMarkup(<ClimbCalculator title="Rank Climb Calculator" subtitle="Fixture" />);
  expect([...document.querySelectorAll('select')].map(el => el.value)).toEqual(['NA', 'Gold III', 'Platinum IV']);
  expect([...document.querySelectorAll<HTMLInputElement>('input[type=number]')].map(el => el.value)).toEqual(['45', '52', '20', '18', '30']);
  const results = document.getElementById('estimate')!;
  expect(results.textContent).toContain('4.8 games/day');
  expect([...results.querySelectorAll('dl:first-of-type dd')].map(el => el.textContent)).toEqual(['13 games', '145 games', '207 games']);
  expect(results.textContent).toContain('255 LP');
  expect(results.textContent).toContain('84.6 hours');
  expect([...document.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input,select')].every(el => el.labels?.length)).toBe(true);
});
