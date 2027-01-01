// Sends the form in content/contact.html to /api/contact and shows the answer under the form.
const UNREACHABLE = 'Sorry, your message could not be sent. Please call 704-312-2444 or email stay@jjwinn.com.';

export function connectContactForm(root) {
  const form = root?.querySelector('#cform');
  if (!form) return undefined;
  const error = form.querySelector('#cerr');
  const success = form.querySelector('#cok');
  const button = form.querySelector('button[type="submit"]');

  const fail = (text, field) => {
    error.textContent = text;
    error.style.display = 'block';
    field?.focus();
  };

  const submit = async event => {
    event.preventDefault();
    if (button.disabled) return;
    error.style.display = 'none';
    success.classList.remove('show');
    const data = Object.fromEntries([...new FormData(form)].map(([name, value]) => [name, String(value).trim()]));
    if (!data.first) return fail('Please add your first name.', form.elements.first);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) return fail('Please add a valid email address so we can reply.', form.elements.email);
    if (!data.message) return fail('Please add a short message.', form.elements.message);
    if (data.arrival && data.departure && data.departure <= data.arrival) return fail('Departure must be after arrival.', form.elements.departure);

    button.disabled = true;
    try {
      const response = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) return fail(result.message || UNREACHABLE);
      success.textContent = `Thanks, ${data.first}. Your message has been sent, and we will reply by email.`;
      success.classList.add('show');
      form.reset();
    } catch {
      fail(UNREACHABLE);
    } finally {
      button.disabled = false;
    }
  };

  form.addEventListener('submit', submit);
  return () => form.removeEventListener('submit', submit);
}
