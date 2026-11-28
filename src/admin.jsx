
import React, { useEffect, useState } from 'react';
import { api, Field, Form, Badge } from './ui.jsx';
import { types, sizes, genders, adoptionStatuses, reviewStatuses } from '../server/data.js';

const sections = { animals: 'Animals', applications: 'Adoption applications', volunteers: 'Volunteers', messages: 'Messages' };
const careFields = { vaccinations: 'Vaccinations', spayNeuter: 'Spay or neuter', diet: 'Diet', behavior: 'Behavior', specialCare: 'Special care' };

export default function Admin({ animals, refresh }) {
  const [tab, setTab] = useState('animals');
  const [editing, setEditing] = useState(null);
  const [records, setRecords] = useState([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (tab === 'animals') return;
    let active = true;
    setLoading(true);
    api('/admin/' + tab).then(rows => { if (active) setRecords(rows); })
      .catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [tab]);

  async function remove(animal) {
    if (!window.confirm('Remove ' + animal.name + ' from the shelter directory?')) return;
    setError('');
    try {
      await api('/admin/animals/' + animal._id, 'DELETE');
      await refresh();
      setEditing(null);
      setNotice(animal.name + ' was removed.');
    } catch (err) { setError(err.message); }
  }

  return <section className="page">
    <h1>Admin dashboard</h1>
    <nav className="tabs" aria-label="Admin sections">{Object.entries(sections).map(([key, label]) =>
      <button key={key} type="button" aria-pressed={tab === key} onClick={() => {
        setTab(key); setNotice(''); setError(''); setEditing(null); setRecords([]);
      }}>{label}</button>)}</nav>
    {notice && <p role="status" className="success">{notice}</p>}
    {error && <p role="alert" className="error">{error}</p>}
    {tab === 'animals' ? <>
      <button type="button" className="button" onClick={() => setEditing({})}>Add animal</button>
      {editing && <div className="panel">
        <div className="row"><h2>{editing._id ? 'Edit ' + editing.name : 'New animal'}</h2><button className="outline" onClick={() => setEditing(null)}>Cancel</button></div>
        <Form key={editing._id || 'new'} submit="Save animal" onSave={async data => {
          await api('/admin/animals' + (editing._id ? '/' + editing._id : ''), editing._id ? 'PUT' : 'POST', data);
          await refresh();
          setEditing(null);
          setNotice('Animal profile saved.');
        }}>
          <Field label="Name" name="name" value={editing.name} maxLength={120} />
          <Field label="Type" name="type" value={editing.type || types[0]} options={types} />
          <Field label="Breed" name="breed" value={editing.breed} maxLength={120} />
          <Field label="Age in years" name="age" value={editing.age} type="number" min="0" max="100" step="0.01" />
          <Field label="Gender" name="gender" value={editing.gender || genders[0]} options={genders} />
          <Field label="Size" name="size" value={editing.size || sizes[0]} options={sizes} />
          <Field label="Adoption status" name="status" value={editing.status || adoptionStatuses[0]} options={adoptionStatuses} />
          <Field label="Photo URL or bundled photo path" name="photo" value={editing.photo} maxLength={500} />
          <Field label="Description" name="description" value={editing.description} maxLength={3000} area />
          {Object.entries(careFields).map(([key, label]) => <Field key={key} label={label} name={key} value={editing[key]} maxLength={['vaccinations', 'spayNeuter'].includes(key) ? 500 : 1000} required={false} />)}
        </Form>
      </div>}
      <div className="record-list">{animals.map(animal => <article className="record row" key={animal._id}>
        <div><h3>{animal.name}</h3><Badge>{animal.status}</Badge></div>
        <div className="actions"><button className="outline" onClick={() => setEditing(animal)}>Edit</button><button className="outline danger" onClick={() => remove(animal)}>Remove</button></div>
      </article>)}</div>
    </> : loading ? <p role="status">Loading records…</p> : !records.length ? <p>No records to review.</p> :
      <div className="record-list">{records.map(row => <article className="record" key={row._id}>
        <div className="row"><h3>{row.animalName || row.opportunityTitle || row.name}</h3><Badge>{row.status}</Badge></div>
        <p>{row.name} · <a href={'mailto:' + row.email}>{row.email}</a>{row.phone && ' · ' + row.phone}</p>
        {row.livingSituation && <p><strong>Living situation</strong><br />{row.livingSituation}</p>}
        {row.availability && <p><strong>Availability</strong><br />{row.availability}</p>}
        {row.experience && <p><strong>Experience</strong><br />{row.experience}</p>}
        {row.message && <p>{row.message}</p>}
        <Form key={row.status} submit="Update status" onSave={async data => {
          const update = await api('/admin/' + tab + '/' + row._id, 'PATCH', data);
          setRecords(current => current.map(item => item._id === update._id ? update : item));
          setNotice('Status updated.');
        }}>
          <Field label="Review status" name="status" value={row.status} options={tab === 'messages' ? ['Unread', 'Read', 'Resolved'] : reviewStatuses} />
        </Form>
      </article>)}</div>}
  </section>;
}
