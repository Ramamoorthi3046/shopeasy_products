import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import { signinValidation } from '../constants/validations.js';
import PasswordField from '../components/PasswordField.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = signinValidation(form);
    if (problem) return setError(problem);

    setError('');
    setSubmitting(true);
    try {
      const user = await login(form);
      navigate(location.state?.from || (user.role === 'admin' ? '/admin' : '/'), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
    return undefined;
  };

  return (
    <form className="form-card" onSubmit={handleSubmit} noValidate>
      <h2>Login</h2>
      {error && <div className="alert" role="alert">{error}</div>}
      <label>Email
        <input type="email" name="email" value={form.email} onChange={handleChange} autoComplete="email" required />
      </label>
      <PasswordField label="Password" name="password" value={form.password} onChange={handleChange} autoComplete="current-password" />
      <button className="btn" disabled={submitting}>{submitting ? 'Logging in...' : 'Login'}</button>
      <p className="muted">No account? <Link to="/signup">Sign up</Link></p>
    </form>
  );
}
