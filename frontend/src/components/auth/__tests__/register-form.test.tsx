import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RegisterForm } from '@/components/auth/register-form';
import { ToastProvider } from '@/components/toast';

const replace = jest.fn();
const refresh = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace, refresh, push: jest.fn(), prefetch: jest.fn() }),
}));

const fetchMock = jest.fn();

beforeEach(() => {
  replace.mockReset();
  refresh.mockReset();
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

function renderRegisterForm() {
  return render(
    <ToastProvider>
      <RegisterForm />
    </ToastProvider>
  );
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Company name'), 'Acme Inc.');
  await user.type(screen.getByLabelText('Your full name'), 'Ayesha Khan');
  await user.type(screen.getByLabelText('Work email'), 'ayesha@acme.com');
  await user.type(screen.getByLabelText('Password'), 'Secret123');
  await user.type(screen.getByLabelText('Confirm password'), 'Secret123');
}

describe('RegisterForm validation', () => {
  it('reports every missing field on an empty submit', async () => {
    const user = userEvent.setup();
    renderRegisterForm();

    await user.click(screen.getByRole('button', { name: /create workspace/i }));

    expect(
      await screen.findByText('Company name must be at least 2 characters')
    ).toBeInTheDocument();
    expect(screen.getByText('Your full name must be at least 2 characters')).toBeInTheDocument();
    expect(screen.getByText('Work email is required')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(screen.getByText('Please confirm your password')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects mismatched passwords and a password without a number', async () => {
    const user = userEvent.setup();
    renderRegisterForm();

    await fillValidForm(user);
    const confirm = screen.getByLabelText('Confirm password');
    await user.clear(confirm);
    await user.type(confirm, 'Secret124');
    await user.click(screen.getByRole('button', { name: /create workspace/i }));

    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    const password = screen.getByLabelText('Password');
    await user.clear(password);
    await user.type(password, 'onlyletters');
    await user.tab();

    expect(await screen.findByText('Password must include a number')).toBeInTheDocument();
  });

  it('submits valid details without confirmPassword and routes to the dashboard', async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        success: true,
        data: { user: { name: 'Ayesha Khan', role: 'admin' }, tenant: { name: 'Acme Inc.' } },
      }),
    });
    renderRegisterForm();

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: /create workspace/i }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/dashboard'));
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/register',
      expect.objectContaining({ method: 'POST', credentials: 'same-origin' })
    );
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body).toEqual({
      companyName: 'Acme Inc.',
      adminName: 'Ayesha Khan',
      email: 'ayesha@acme.com',
      password: 'Secret123',
    });
    expect(body).not.toHaveProperty('confirmPassword');
    expect(refresh).toHaveBeenCalled();
  });
});
