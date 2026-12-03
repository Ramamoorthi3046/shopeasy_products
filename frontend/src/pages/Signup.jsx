import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import { signupValidation } from '../constants/validations.js';
import PasswordField from '../components/PasswordField.jsx';

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = signupValidation(form);
    if (problem) return setError(problem);

    setError('');
    setSubmitting(true);
    try {
      await signup({ name: form.name, email: form.email, password: form.password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
    return undefined;
  };

  return (
    <form className="form-card" onSubmit={handleSubmit} noValidate>
      <h2>Create account</h2>
      {error && <div className="alert" role="alert">{error}</div>}
      <label>Name
        <input name="name" value={form.name} onChange={handleChange} autoComplete="name" required />
      </label>
      <label>Email
        <input type="email" name="email" value={form.email} onChange={handleChange} autoComplete="email" required />
      </label>
      <PasswordField label="Password" name="password" value={form.password} onChange={handleChange} autoComplete="new-password" />
      <PasswordField label="Confirm password" name="confirm" value={form.confirm} onChange={handleChange} autoComplete="new-password" />
      <button className="btn" disabled={submitting}>{submitting ? 'Creating...' : 'Sign up'}</button>
      <p className="muted">Already registered? <Link to="/login">Login</Link></p>
    </form>
  );
}
