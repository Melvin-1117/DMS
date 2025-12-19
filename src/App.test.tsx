import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the main application component', () => {
  render(<App />);
  const linkElement = screen.getByText(/CI\/CD Monitor/i);
  expect(linkElement).toBeInTheDocument();
});
