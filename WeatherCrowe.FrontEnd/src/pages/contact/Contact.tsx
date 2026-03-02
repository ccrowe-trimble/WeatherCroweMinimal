import React, { useEffect, useState } from 'react';
import './Contact.css';

export default function Contact() {
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    email: '',
    message: '',
    hp_field: '' // The honeypot trap
  });

  // Fetch the session token on mount
  useEffect(() => {
    fetch('/api/contact/init')
      .then(res => res.json())
      .then(data => {
        if (data && data.formToken) {
          setToken(data.formToken);
        }
      })
      .catch(err => {
        console.error("Failed to initialize contact form", err);
      });
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('submitting');
    setErrorMessage('');

    if (!token) {
      setStatus('error');
      setErrorMessage('Form not fully loaded. Please refresh and try again.');
      return;
    }

    try {
      const payload = {
        formToken: token,
        email: formData.email,
        message: formData.message,
        hp_field: formData.hp_field
      };

      const response = await fetch('/api/contact/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        setStatus('success');
        setFormData({ email: '', message: '', hp_field: '' });
      } else {
        const errorData = await response.json();
        setStatus('error');
        setErrorMessage(errorData.error || 'Failed to send message. Please try again.');
      }
    } catch (err) {
      console.error(err);
      setStatus('error');
      setErrorMessage('An unexpected error occurred. Please try again later.');
    }
  };

  if (status === 'success') {
    return (
      <div className="contact-container">
        <h2>Contact Us</h2>
        <div className="success-message">
          <p>Thank you! Your message has been sent successfully.</p>
          <button onClick={() => setStatus('idle')} className="submit-btn secondary">Send another message</button>
        </div>
      </div>
    );
  }

  return (
    <div className="contact-container">
      <h2>Contact Us</h2>
      <p>Send a message to Chris below.</p>
      
      <form onSubmit={handleSubmit} className="contact-form">
        <div className="form-group">
          <label htmlFor="email">Email Address</label>
          <input
            id="email"
            type="email"
            name="email"
            required
            value={formData.email}
            onChange={handleChange}
            placeholder="you@example.com"
          />
        </div>

        <div className="form-group">
          <label htmlFor="message">Message</label>
          <textarea
            id="message"
            name="message"
            required
            rows={5}
            value={formData.message}
            onChange={handleChange}
            placeholder="What's on your mind?"
          />
        </div>

        {/* The Honeypot: Hidden from humans, visible to bots */}
        <div style={{ opacity: 0, position: 'absolute', top: 0, left: 0, height: 0, width: 0, zIndex: -1 }}>
          <label htmlFor="hp_field">Leave this field blank if you are human</label>
          <input
            id="hp_field"
            type="text"
            name="hp_field"
            tabIndex={-1}
            autoComplete="off"
            value={formData.hp_field}
            onChange={handleChange}
          />
        </div>

        {status === 'error' && (
          <div className="error-message">
            {errorMessage}
          </div>
        )}

        <button 
          type="submit" 
          disabled={status === 'submitting' || !token}
          className="submit-btn"
        >
          {status === 'submitting' ? 'Sending...' : 'Send Message'}
        </button>
      </form>
    </div>
  );
}
