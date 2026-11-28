
import React, { useId, useState } from 'react';

export async function api(path, method = 'GET', body) {
  const response = await fetch('/api' + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.error || 'Unable to reach the shelter. Try again.');
  }
  return response.json();
}
export function Field({ label, name, value, options, area, required = true, type = 'text', ...props }) {
  const id = useId();
  const common = { id, name, defaultValue: value ?? '', required, ...props };
  return <div className="field"><label htmlFor={id}>{label}</label>
    {options ? <select {...common}>{options.map(option => typeof option === 'string' ?
      <option key={option}>{option}</option> : <option key={option.value} value={option.value}>{option.label}</option>)}</select> :
      area ? <textarea {...common} rows="4" /> : <input {...common} type={type} />}
  </div>;
}
export function Form({ children, submit, onSave, success }) {
  const [result, setResult] = useState({});
  const [busy, setBusy] = useState(false);
  async function handle(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setResult({});
    try {
      await onSave(Object.fromEntries(new FormData(form)));
      setResult({ success });
    } catch (error) { setResult({ error: error.message }); }
    finally { setBusy(false); }
  }
  return <form onSubmit={handle} className="form">
    {children}
    <button className="button" disabled={busy}>{busy ? 'Saving…' : submit}</button>
    {result.error && <p className="error" role="alert">{result.error}</p>}
    {result.success && <p className="success" role="status">{result.success}</p>}
  </form>;
}
export function Badge({ children }) {
  return <span className={'badge ' + children.toLowerCase().replaceAll(' ', '-')}>{children}</span>;
}
export function AnimalCard({ animal, saved, onFavorite }) {
  return <article className="animal-card">
    <div className="animal-image">
      <a href={'#/animal/' + animal._id} aria-label={'Meet ' + animal.name}><img src={animal.photo} alt={animal.name + ', ' + animal.breed} /></a>
      <button type="button" className="favorite" aria-label={(saved ? 'Unsave ' : 'Save ') + animal.name} aria-pressed={saved} onClick={() => onFavorite(animal._id)}>{saved ? '♥' : '♡'}</button>
    </div>
    <div className="animal-info"><div className="row"><h3><a href={'#/animal/' + animal._id}>{animal.name}</a></h3><Badge>{animal.status}</Badge></div>
      <p>{animal.breed} · {animal.age} {animal.age === 1 ? 'year' : 'years'} · {animal.gender}</p>
      <a className="text-link" href={'#/animal/' + animal._id}>Meet {animal.name} <span aria-hidden="true">↗</span></a>
    </div>
  </article>;
}
