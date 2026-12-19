import { vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminPanel from '../AdminPanel';
import { isRenamed } from '../seriesData';

// "Is it another series?" when an edit changes the name (SPEC §8, N7, N8, N8b, N8c)
vi.mock('../../../helpers/helpHttp', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), del: vi.fn() } }));
import helpHttp from '../../../helpers/helpHttp';
vi.mock('../../../services/auth.service', () => ({ default: { getCurrentUser: vi.fn(() => null) } }));

const baseProps = {
  t: (k) => (k === 'askReplaceText' ? '{from} > {to}' : k),
  seriesToEdit: { id: 42 },
  onEditCancel: vi.fn(),
  onEditComplete: vi.fn(),
  setProc: vi.fn(),
  proc: false,
  init: true,
  setGlobalMessage: vi.fn(),
};
const submit = () => fireEvent.submit(document.querySelector('form'));
const dialog = () => screen.queryByRole('dialog');

const renderEdit = async () => {
  const result = render(<AdminPanel {...baseProps} />);
  await waitFor(() => expect(screen.getByLabelText(/seriesName/)).toHaveValue('Pokémon'));
  return result;
};
const rename = (name) => fireEvent.change(screen.getByLabelText(/seriesName/), { target: { value: name } });

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  helpHttp.get.mockImplementation((url) => {
    if (url.includes('genres')) return Promise.resolve({ genres: [{ id: 1, name: 'Action' }] });
    if (url.includes('demographics')) return Promise.resolve({ demographics: [{ id: 1, name: 'Shounen' }] });
    return Promise.resolve({ id: 42, production_name: 'Pokémon', production_year: 1997, genres: [], titles: [] });
  });
  helpHttp.put.mockResolvedValue({});
});

describe('AdminPanel, an edit that changes the name', () => {
  it.each([['Pokémon', false], ['  POKEMON ', false], ['Poke mon', false], ['Digimon', true], [undefined, false]])(
    'isRenamed(%j) → %s',
    (name, expected) => expect(isRenamed({ name }, 'Pokémon')).toBe(expected)
  );

  it('asks before sending anything, and sends a replacement on Yes', async () => {
    await renderEdit();
    rename('Digimon');
    submit();
    expect(dialog()).toHaveFocus();
    expect(screen.getByText('Pokémon > Digimon')).toBeInTheDocument();
    expect(screen.getByText('askReplaceImage')).toBeInTheDocument();
    expect(helpHttp.put).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('askReplaceYes'));
    await waitFor(() => expect(helpHttp.put).toHaveBeenCalledTimes(1));
    expect(helpHttp.put.mock.calls[0][1].body).toMatchObject({ name: 'Digimon', is_replacement: true });
    expect(dialog()).not.toBeInTheDocument();
  });

  it('sends a plain edit on No', async () => {
    await renderEdit();
    rename('Pokemon!');
    submit();
    fireEvent.click(screen.getByText('askReplaceNo'));
    await waitFor(() => expect(helpHttp.put).toHaveBeenCalledTimes(1));
    expect(helpHttp.put.mock.calls[0][1].body).not.toHaveProperty('is_replacement');
  });

  it('saves nothing and keeps what was written when cancelled, with the button or Escape', async () => {
    await renderEdit();
    rename('Digimon');
    submit();
    fireEvent.click(screen.getAllByText('cancel').at(-1));
    expect(dialog()).not.toBeInTheDocument();
    submit();
    fireEvent.keyDown(dialog(), { key: 'a' });
    expect(dialog()).toBeInTheDocument();
    fireEvent.keyDown(dialog(), { key: 'Escape' });
    expect(dialog()).not.toBeInTheDocument();
    expect(screen.getByLabelText(/seriesName/)).toHaveValue('Digimon');
    expect(helpHttp.put).not.toHaveBeenCalled();
  });

  it('does not ask when the name is the same', async () => {
    await renderEdit();
    rename('POKEMON');
    submit();
    await waitFor(() => expect(helpHttp.put).toHaveBeenCalledTimes(1));
    expect(dialog()).not.toBeInTheDocument();
  });

  it('asks with pasted JSON too, without the image line when a new one was chosen', async () => {
    const user = userEvent.setup();
    await renderEdit();
    await user.click(screen.getByLabelText('useJSON'));
    const json = document.querySelector('textarea');
    fireEvent.change(json, { target: { value: '{ broken' } });
    submit();
    await waitFor(() =>
      expect(baseProps.setGlobalMessage).toHaveBeenCalledWith(expect.objectContaining({ prefixKey: 'invalidDataFormat' }))
    );
    expect(dialog()).not.toBeInTheDocument();
    await user.upload(document.getElementById('image'), new File(['x'], 'b.png', { type: 'image/png' }));
    fireEvent.change(json, { target: { value: JSON.stringify({ name: 'Digimon', year: 1999 }) } });
    submit();
    expect(dialog()).toBeInTheDocument();
    expect(screen.queryByText('askReplaceImage')).not.toBeInTheDocument();
  });
});
