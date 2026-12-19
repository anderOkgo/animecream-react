import { vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import NewsButton from '../NewsButton';

it('looks selected only while it is marked, and opens the page', () => {
  const onClick = vi.fn();
  const { rerender } = render(<NewsButton t={(k) => k} isMarked onClick={onClick} />);
  const button = screen.getByRole('button', { name: 'whatsNew' });
  expect(button).toHaveClass('active', 'news-marked');
  rerender(<NewsButton t={(k) => k} isMarked={false} onClick={onClick} />);
  expect(button).not.toHaveClass('active');
  fireEvent.click(button);
  expect(onClick).toHaveBeenCalledTimes(1);
});
